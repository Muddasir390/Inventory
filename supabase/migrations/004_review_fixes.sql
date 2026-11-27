-- Hardening found in review:
--  * create_sale charges the product's saved price (the app could send a stale price from a cart
--    built before the price was edited) and refuses archived (deleted) products.
--  * adjust_stock never lets stock go below zero.

create or replace function public.create_sale(
  p_items jsonb, p_discount numeric default 0, p_customer_name text default null,
  p_customer_phone text default null, p_payment_method text default 'cash',
  p_paid numeric default null, p_note text default null, p_khata_extra numeric default 0
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_shop uuid := public.my_shop_id();
  v_sale uuid := gen_random_uuid();
  v_inv int; v_tax_pct numeric;
  it jsonb; p public.products%rowtype;
  v_qty numeric; v_price numeric; v_disc numeric; v_line numeric;
  v_sub numeric := 0; v_cost numeric := 0; v_taxable numeric; v_tax numeric; v_total numeric;
  v_paid numeric; v_due numeric; v_cust uuid; v_phone text;
  v_credit boolean := coalesce(p_payment_method, 'cash') = 'credit';
begin
  if v_shop is null then raise exception 'Not authenticated'; end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then raise exception 'Cart is empty'; end if;
  if coalesce(p_khata_extra, 0) < 0 then raise exception 'Invalid extra amount'; end if;
  if v_credit then
    v_phone := public.norm_phone(p_customer_phone);
    if coalesce(trim(p_customer_name), '') = '' or v_phone is null then
      raise exception 'Customer name and phone are required for credit sales';
    end if;
  end if;

  update public.shops set next_invoice = next_invoice + 1
   where id = v_shop returning next_invoice - 1, tax_percent into v_inv, v_tax_pct;

  insert into public.sales (id, shop_id, invoice_no, customer_name, customer_phone, payment_method, note)
  values (v_sale, v_shop, v_inv, p_customer_name, p_customer_phone, coalesce(p_payment_method,'cash'), p_note);

  for it in select * from jsonb_array_elements(p_items) loop
    v_qty := (it->>'qty')::numeric;
    v_price := (it->>'unit_price')::numeric;
    v_disc := coalesce((it->>'discount')::numeric, 0);
    if v_qty <= 0 then raise exception 'Invalid quantity'; end if;
    select * into p from public.products
     where id = (it->>'product_id')::uuid and shop_id = v_shop and is_active for update;
    if not found then raise exception 'Product not found'; end if;
    -- charge the product's current price; a bill built before a price change must not undercharge
    v_price := p.sale_price;
    if p.stock < v_qty then raise exception 'Insufficient stock for %', p.name; end if;
    v_line := greatest(v_qty * v_price - v_disc, 0);
    insert into public.sale_items (sale_id, shop_id, product_id, name, qty, unit_price, purchase_price, discount, line_total)
    values (v_sale, v_shop, p.id, p.name, v_qty, v_price, p.purchase_price, v_disc, v_line);
    update public.products set stock = stock - v_qty where id = p.id;
    insert into public.stock_movements (shop_id, product_id, change, type, note)
    values (v_shop, p.id, -v_qty, 'sale', 'Invoice #' || v_inv);
    v_sub := v_sub + v_line;
    v_cost := v_cost + v_qty * p.purchase_price;
  end loop;

  v_taxable := greatest(v_sub - coalesce(p_discount,0), 0);
  v_tax := round(v_taxable * v_tax_pct / 100, 2);
  v_total := v_taxable + v_tax;
  -- a credit sale with no amount given means nothing was paid now
  v_paid := least(greatest(coalesce(p_paid, case when v_credit then 0 else v_total end), 0), v_total);
  update public.sales set subtotal = v_sub, discount = coalesce(p_discount,0), tax = v_tax,
         total = v_total, paid = v_paid, cost = v_cost,
         profit = v_taxable - v_cost
   where id = v_sale;

  if v_credit then
    insert into public.customers (shop_id, name, phone)
    values (v_shop, p_customer_name, v_phone)
    on conflict (shop_id, phone) do update set phone = excluded.phone
    returning id into v_cust;
    v_due := v_total - v_paid;
    if v_due > 0 then
      insert into public.khata_entries (shop_id, customer_id, type, amount, note, sale_id)
      values (v_shop, v_cust, 'gave', v_due, 'Invoice #' || v_inv, v_sale);
    end if;
    if coalesce(p_khata_extra, 0) > 0 then
      insert into public.khata_entries (shop_id, customer_id, type, amount, note, sale_id)
      values (v_shop, v_cust, 'gave', p_khata_extra, 'Extra with invoice #' || v_inv, v_sale);
    end if;
  end if;
  return v_sale;
end $$;


create or replace function public.adjust_stock(
  p_product uuid, p_change numeric, p_type text default 'purchase',
  p_unit_cost numeric default null, p_supplier text default null, p_note text default null
) returns numeric language plpgsql security definer set search_path = public as $$
declare v_shop uuid := public.my_shop_id(); v_stock numeric;
begin
  if v_shop is null then raise exception 'Not authenticated'; end if;
  if p_type not in ('opening','purchase','adjustment') then raise exception 'Invalid type'; end if;
  update public.products
     set stock = stock + p_change,
         purchase_price = coalesce(case when p_type = 'purchase' then p_unit_cost end, purchase_price)
   where id = p_product and shop_id = v_shop
   returning stock into v_stock;
  if not found then raise exception 'Product not found'; end if;
  if v_stock < 0 then raise exception 'Stock cannot go below zero (would be %)', v_stock; end if;
  insert into public.stock_movements (shop_id, product_id, change, type, unit_cost, supplier, note)
  values (v_shop, p_product, p_change, p_type, p_unit_cost, p_supplier, p_note);
  return v_stock;
end $$;
