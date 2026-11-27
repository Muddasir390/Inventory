-- Run this once in Supabase → SQL Editor.

create table if not exists public.shops (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null unique references auth.users(id) on delete cascade,
  name        text not null,
  owner_name  text,
  tagline     text,
  logo_url    text,
  address     text,
  phone       text,
  currency    text not null default 'PKR',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.shops enable row level security;

create policy "owner reads own shop" on public.shops
  for select using (owner_id = auth.uid());
create policy "owner updates own shop" on public.shops
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- Auto-create a shop when a user signs up (name comes from signup metadata).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.shops (owner_id, name, owner_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'shop_name', 'My Shop'),
    new.raw_user_meta_data->>'owner_name'
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
