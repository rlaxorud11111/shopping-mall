create table if not exists public.product_stocks (
  product_id uuid primary key references public.products(id) on delete cascade,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_sold_out boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.product_option_stocks (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  option_value text not null,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_sold_out boolean not null default false,
  updated_at timestamptz not null default now(),
  unique(product_id, option_value)
);

create table if not exists public.inventory_history (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  option_name text null,
  prev_quantity integer not null default 0,
  new_quantity integer not null default 0,
  changed_by text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_option_stocks_product_id on public.product_option_stocks(product_id);
create index if not exists idx_product_option_stocks_is_sold_out on public.product_option_stocks(is_sold_out);
create index if not exists idx_inventory_history_product_id on public.inventory_history(product_id);
create index if not exists idx_inventory_history_created_at on public.inventory_history(created_at desc);

create or replace function public.set_product_stocks_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_set_product_stocks_updated_at on public.product_stocks;
create trigger trg_set_product_stocks_updated_at
before update on public.product_stocks
for each row
execute function public.set_product_stocks_updated_at();

drop trigger if exists trg_set_product_option_stocks_updated_at on public.product_option_stocks;
create trigger trg_set_product_option_stocks_updated_at
before update on public.product_option_stocks
for each row
execute function public.set_product_stocks_updated_at();

alter table public.product_stocks enable row level security;
alter table public.product_option_stocks enable row level security;
alter table public.inventory_history enable row level security;

drop policy if exists "product_stocks_select_all" on public.product_stocks;
create policy "product_stocks_select_all"
on public.product_stocks
for select
using (true);

drop policy if exists "product_option_stocks_select_all" on public.product_option_stocks;
create policy "product_option_stocks_select_all"
on public.product_option_stocks
for select
using (true);

drop policy if exists "inventory_history_select_all" on public.inventory_history;
create policy "inventory_history_select_all"
on public.inventory_history
for select
using (true);
