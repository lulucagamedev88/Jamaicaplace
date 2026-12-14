-- Jamaicaplace — Esquema Supabase Partilhado (Web + Android)
-- Execute este script no SQL Editor do projeto Supabase para garantir
-- sincronização em tempo real entre o App Android e o Painel ADM Web.

create table if not exists public.products (
  id text primary key,
  title text not null,
  description text not null default '',
  price numeric not null check (price >= 0),
  original_price numeric null check (original_price is null or original_price >= 0),
  category text not null default 'Geral',
  place_slug text not null,
  condition text not null default 'novo' check (condition in ('novo', 'como-novo', 'bom-estado')),
  images jsonb not null default '[]'::jsonb,
  stock integer not null default 1 check (stock >= 0),
  seller_id text not null,
  seller_name text not null,
  is_official boolean not null default false,
  location text not null default 'Luanda',
  delivery_method text not null default 'jamaicaplace' check (delivery_method in ('jamaicaplace', 'seller-managed')),
  featured boolean not null default false,
  status text not null default 'published' check (status in ('published', 'pending', 'approved', 'rejected', 'archived')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_place_slug on public.products (place_slug);
create index if not exists idx_products_seller_id on public.products (seller_id);
create index if not exists idx_products_created_at on public.products (created_at desc);

create table if not exists public.places (
  slug text primary key,
  name text not null,
  tagline text not null default '',
  sell_tagline text not null default '',
  description text not null default '',
  banner_image text not null default '',
  accent_color text not null default '#FF7900',
  category_list jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  "order" integer not null default 1,
  updated_at timestamptz not null default now()
);

-- Ativar Row Level Security
alter table public.products enable row level security;
alter table public.places enable row level security;

-- Políticas compatíveis com o catálogo partilhado Web & Android
drop policy if exists "products_select_all" on public.products;
create policy "products_select_all"
  on public.products
  for select
  to anon, authenticated
  using (true);

drop policy if exists "products_insert_all" on public.products;
create policy "products_insert_all"
  on public.products
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "products_update_all" on public.products;
create policy "products_update_all"
  on public.products
  for update
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "products_delete_all" on public.products;
create policy "products_delete_all"
  on public.products
  for delete
  to anon, authenticated
  using (true);

drop policy if exists "places_select_all" on public.places;
create policy "places_select_all"
  on public.places
  for select
  to anon, authenticated
  using (true);

drop policy if exists "places_write_all" on public.places;
create policy "places_write_all"
  on public.places
  for all
  to anon, authenticated
  using (true)
  with check (true);

-- Ativar Supabase Realtime para atualização instantânea no Painel ADM Web e Places Android
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'products'
  ) then
    alter publication supabase_realtime add table public.products;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'places'
  ) then
    alter publication supabase_realtime add table public.places;
  end if;
end
$$;
