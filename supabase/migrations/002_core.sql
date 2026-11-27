-- Core inventory / billing schema. Multi-tenant: every row belongs to a shop.
create extension if not exists pgcrypto;

alter table public.shops add column if not exists next_invoice int not null default 1;
alter table public.shops add column if not exists tax_percent numeric(5,2) not null default 0;
alter table public.shops add column if not exists receipt_footer text not null default 'Thank you for shopping with us!';

create or replace function public.my_shop_id() returns uuid
language sql stable security definer set search_path = public as
$$ select id from public.shops where owner_id = auth.uid() limit 1 $$;

create or replace function public.set_updated_at() returns trigger language plpgsql as
$$ begin new.updated_at = now(); return new; end $$;

drop trigger if exists shops_updated on public.shops;
create trigger shops_updated before update on public.shops
  for each row execute function public.set_updated_at();

-- ---------- tables ----------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null default public.my_shop_id() references public.shops(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (shop_id, name)
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null default public.my_shop_id() references public.shops(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  sku text,
  barcode text,
  sale_price numeric(12,2) not null check (sale_price >= 0),
  purchase_price numeric(12,2) not null default 0 check (purchase_price >= 0),
  stock numeric(12,2) not null default 0,
  low_stock_level numeric(12,2) not null default 5,
  unit text not null default 'pcs',
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists products_shop_barcode_uq
  on public.products (shop_id, barcode) where barcode is not null and barcode <> '';
create index if not exists products_shop_name_idx on public.products (shop_id, name);
drop trigger if exists products_updated on public.products;
create trigger products_updated before update on public.products
  for each row execute function public.set_updated_at();

create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null default public.my_shop_id() references public.shops(id) on delete cascade,
  invoice_no int not null,
  customer_name text,
  customer_phone text,
  subtotal numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  tax numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  paid numeric(12,2) not null default 0,
  payment_method text not null default 'cash',
  cost numeric(12,2) not null default 0,
  profit numeric(12,2) not null default 0,
  status text not null default 'completed' check (status in ('completed','void')),
  note text,
  created_at timestamptz not null default now(),
  unique (shop_id, invoice_no)
);
create index if not exists sales_shop_created_idx on public.sales (shop_id, created_at desc);

create table if not exists public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  shop_id uuid not null default public.my_shop_id() references public.shops(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  name text not null,
  qty numeric(12,2) not null,
  unit_price numeric(12,2) not null,
  purchase_price numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  line_total numeric(12,2) not null
);
create index if not exists sale_items_sale_idx on public.sale_items (sale_id);

create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null default public.my_shop_id() references public.shops(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  change numeric(12,2) not null,
  type text not null check (type in ('opening','purchase','sale','void','adjustment')),
  unit_cost numeric(12,2),
  supplier text,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists stock_mov_product_idx on public.stock_movements (product_id, created_at desc);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null default public.my_shop_id() references public.shops(id) on delete cascade,
  title text not null,
  amount numeric(12,2) not null check (amount >= 0),
  category text,
  spent_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists expenses_shop_date_idx on public.expenses (shop_id, spent_on desc);

-- ---------- row level security ----------
do $$
declare t text;
begin
  foreach t in array array['categories','products','expenses'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "%1$s_all" on public.%1$I', t);
    execute format('create policy "%1$s_all" on public.%1$I for all using (shop_id = public.my_shop_id()) with check (shop_id = public.my_shop_id())', t);
  end loop;
  -- read-only from the client; written only through security-definer functions
  foreach t in array array['sales','sale_items','stock_movements'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "%1$s_select" on public.%1$I', t);
    execute format('create policy "%1$s_select" on public.%1$I for select using (shop_id = public.my_shop_id())', t);
  end loop;
end $$;

-- ---------- functions ----------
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
  insert into public.stock_movements (shop_id, product_id, change, type, unit_cost, supplier, note)
  values (v_shop, p_product, p_change, p_type, p_unit_cost, p_supplier, p_note);
  return v_stock;
end $$;

create or replace function public.create_sale(
  p_items jsonb, p_discount numeric default 0, p_customer_name text default null,
  p_customer_phone text default null, p_payment_method text default 'cash',
  p_paid numeric default null, p_note text default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_shop uuid := public.my_shop_id();
  v_sale uuid := gen_random_uuid();
  v_inv int; v_tax_pct numeric;
  it jsonb; p public.products%rowtype;
  v_qty numeric; v_price numeric; v_disc numeric; v_line numeric;
  v_sub numeric := 0; v_cost numeric := 0; v_taxable numeric; v_tax numeric; v_total numeric;
begin
  if v_shop is null then raise exception 'Not authenticated'; end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then raise exception 'Cart is empty'; end if;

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
  update public.sales set subtotal = v_sub, discount = coalesce(p_discount,0), tax = v_tax,
         total = v_total, paid = coalesce(p_paid, v_total), cost = v_cost,
         profit = v_taxable - v_cost
   where id = v_sale;
  return v_sale;
end $$;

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
  update public.sales set status = 'void' where id = p_sale;
end $$;

create or replace function public.report_summary(
  p_from timestamptz, p_to timestamptz, p_tz text default 'Asia/Karachi'
) returns jsonb language plpgsql stable set search_path = public as $$
declare v jsonb;
begin
  select jsonb_build_object(
    'sales_count', count(*),
    'revenue', coalesce(sum(subtotal - discount), 0),
    'discount', coalesce(sum(discount), 0),
    'cost', coalesce(sum(cost), 0),
    'gross_profit', coalesce(sum(profit), 0)
  ) into v
  from public.sales where status = 'completed' and created_at >= p_from and created_at < p_to;

  v := v || jsonb_build_object(
    'expenses', coalesce((select sum(amount) from public.expenses
       where spent_on >= (p_from at time zone p_tz)::date
         and spent_on <= ((p_to at time zone p_tz) - interval '1 second')::date), 0),
    'daily', coalesce((select jsonb_agg(d order by d->>'day') from (
       select jsonb_build_object('day', (created_at at time zone p_tz)::date,
              'revenue', sum(subtotal - discount), 'profit', sum(profit)) d
       from public.sales where status = 'completed' and created_at >= p_from and created_at < p_to
       group by (created_at at time zone p_tz)::date) x), '[]'::jsonb),
    'top', coalesce((select jsonb_agg(t) from (
       select jsonb_build_object('name', si.name, 'qty', sum(si.qty),
              'profit', sum(si.line_total - si.qty * si.purchase_price)) t
       from public.sale_items si join public.sales s on s.id = si.sale_id
       where s.status = 'completed' and s.created_at >= p_from and s.created_at < p_to
       group by si.name order by sum(si.line_total - si.qty * si.purchase_price) desc limit 5) y), '[]'::jsonb)
  );
  return v;
end $$;

-- ---------- storage (logos + product photos) ----------
insert into storage.buckets (id, name, public) values ('shop-assets', 'shop-assets', true)
on conflict (id) do nothing;
drop policy if exists "shop assets read" on storage.objects;
create policy "shop assets read" on storage.objects for select using (bucket_id = 'shop-assets');
drop policy if exists "shop assets insert" on storage.objects;
create policy "shop assets insert" on storage.objects for insert
  with check (bucket_id = 'shop-assets' and (storage.foldername(name))[1] = public.my_shop_id()::text);
drop policy if exists "shop assets update" on storage.objects;
create policy "shop assets update" on storage.objects for update
  using (bucket_id = 'shop-assets' and (storage.foldername(name))[1] = public.my_shop_id()::text);
drop policy if exists "shop assets delete" on storage.objects;
create policy "shop assets delete" on storage.objects for delete
  using (bucket_id = 'shop-assets' and (storage.foldername(name))[1] = public.my_shop_id()::text);
