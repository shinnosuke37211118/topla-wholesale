-- ============================================================
-- TOPLA Wholesale — Full Schema (v2)
-- Run this in the Supabase SQL Editor for a fresh setup.
-- If upgrading an existing DB, run migrations/002_profile_extensions.sql
-- ============================================================

-- profiles: linked 1:1 to auth.users
create table if not exists public.profiles (
  id           uuid references auth.users(id) on delete cascade primary key,
  email        text,
  shop_name    text not null,
  contact_name text not null,
  phone        text,
  postal_code  text,
  address      text,
  website_url  text,
  status       text not null default 'pending'
               check (status in ('pending', 'approved')),
  created_at   timestamptz not null default now()
);

-- products: the betta fish catalog
create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  type        text not null check (type in ('select', 'assort')),
  stock       integer not null default 0 check (stock >= 0),
  base_price  integer not null check (base_price > 0),
  image_url   text,
  created_at  timestamptz not null default now()
);

-- orders: B2B purchase requests
create table if not exists public.orders (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references auth.users(id) on delete set null,
  items_json    jsonb not null,
  total_amount  integer not null check (total_amount > 0),
  status        text not null default 'pending'
                check (status in ('pending', 'stock_confirmed', 'paid', 'shipped')),
  created_at    timestamptz not null default now()
);

-- ============================================================
-- Row Level Security
-- ============================================================

alter table public.profiles enable row level security;
alter table public.products  enable row level security;
alter table public.orders    enable row level security;

-- profiles policies
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- products: only approved users can view
create policy "Approved users can view products"
  on public.products for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and status = 'approved'
    )
  );

-- orders policies
create policy "Users can view own orders"
  on public.orders for select
  using (auth.uid() = user_id);

create policy "Users can insert own orders"
  on public.orders for insert
  with check (auth.uid() = user_id);

-- ============================================================
-- Sample products (delete if not needed)
-- ============================================================

insert into public.products (name, type, stock, base_price) values
  ('プラカット ブルー クォリティ', 'select', 45, 3500),
  ('ハーフムーン レッド ドラゴン',  'select', 28, 5800),
  ('クラウンテール ベタ セレクト',  'select', 18, 4200),
  ('プラカット ダブルテール 国内',  'select', 12, 7500),
  ('アソートベタ Aグレード',        'assort', 120, 2200),
  ('アソートベタ Bグレード（小型）', 'assort',  90, 1800)
on conflict do nothing;
