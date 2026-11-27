-- Udhaar book (customer khata), credit sales that post to it, and self-service account deletion.

-- ---------- phone numbers ----------
-- One canonical form per number so "0300-1234567", "+92 300 1234567" and "923001234567" are the same khata.
create or replace function public.norm_phone(p text) returns text
language sql immutable as $$
  select case
    when d = '' then null
    when d like '0092%' then substr(d, 3)
    when d like '0%' and length(d) = 11 then '92' || substr(d, 2)
    when d like '3%' and length(d) = 10 then '92' || d
    else d
  end
  from (select regexp_replace(coalesce(p, ''), '\D', '', 'g') as d) x
$$;

-- ---------- tables ----------
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null default public.my_shop_id() references public.shops(id) on delete cascade,
  name text not null,
  phone text not null,
  created_at timestamptz not null default now(),
  unique (shop_id, phone)
);

create table if not exists public.khata_entries (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null default public.my_shop_id() references public.shops(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  -- gave: shopkeeper gave goods/cash on credit (customer owes more); got: customer paid back
  type text not null check (type in ('gave', 'got')),
  amount numeric(12,2) not null check (amount > 0),
  note text,
  sale_id uuid references public.sales(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists khata_customer_idx on public.khata_entries (customer_id, created_at desc);
create index if not exists khata_sale_idx on public.khata_entries (sale_id) where sale_id is not null;

-- keep phone canonical however a row is written
create or replace function public.customers_norm() returns trigger language plpgsql as
$$ begin new.phone = public.norm_phone(new.phone); new.name = trim(new.name);
   if new.phone is null then raise exception 'Phone number is required'; end if;
   return new; end $$;
drop trigger if exists customers_norm on public.customers;
create trigger customers_norm before insert or update on public.customers
  for each row execute function public.customers_norm();

do $$
declare t text;
begin
  foreach t in array array['customers','khata_entries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "%1$s_all" on public.%1$I', t);
    execute format('create policy "%1$s_all" on public.%1$I for all using (shop_id = public.my_shop_id()) with check (shop_id = public.my_shop_id())', t);
  end loop;
end $$;

-- a khata entry may only point at a customer of the same shop
create or replace function public.khata_check() returns trigger language plpgsql as $$
begin
  if not exists (select 1 from public.customers c where c.id = new.customer_id and c.shop_id = new.shop_id) then
    raise exception 'Customer not found';
  end if;
  return new;
end $$;
drop trigger if exists khata_check on public.khata_entries;
create trigger khata_check before insert or update on public.khata_entries
  for each row execute function public.khata_check();

create or replace view public.customer_balances with (security_invoker = on) as
select c.id, c.name, c.phone, c.created_at,
       coalesce(sum(case e.type when 'gave' then e.amount else -e.amount end), 0)::numeric(12,2) as balance,
       max(e.created_at) as last_entry_at
from public.customers c
left join public.khata_entries e on e.customer_id = c.id
group by c.id;

-- ---------- credit sales ----------
-- Same as before, plus: a 'credit' sale needs a customer name + phone; the unpaid part of the bill
-- (and any extra amount the customer asked to add) goes into that customer's khata, created if new.
drop function if exists public.create_sale(jsonb, numeric, text, text, text, numeric, text);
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
     where id = (it->>'product_id')::uuid and shop_id = v_shop for update;
    if not found then raise exception 'Product not found'; end if;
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

-- voiding a sale also takes its entries back out of the khata
create or replace function public.void_sale(p_sale uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_shop uuid := public.my_shop_id(); s public.sales%rowtype; r public.sale_items%rowtype;
begin
  if v_shop is null then raise exception 'Not authenticated'; end if;
  select * into s from public.sales where id = p_sale and shop_id = v_shop for update;
  if not found then raise exception 'Sale not found'; end if;
  if s.status = 'void' then raise exception 'Already voided'; end if;
  for r in select * from public.sale_items where sale_id = p_sale loop
    if r.product_id is not null then
      update public.products set stock = stock + r.qty where id = r.product_id;
      insert into public.stock_movements (shop_id, product_id, change, type, note)
      values (v_shop, r.product_id, r.qty, 'void', 'Void invoice #' || s.invoice_no);
    end if;
  end loop;
  delete from public.khata_entries where sale_id = p_sale and shop_id = v_shop;
  update public.sales set status = 'void' where id = p_sale;
end $$;

-- ---------- account deletion ----------
-- Deletes the signed-in user. The shop cascades from auth.users, and every shop table cascades
-- from the shop. Storage files can't be removed from SQL; the app deletes them first.
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  delete from auth.users where id = v_uid;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
