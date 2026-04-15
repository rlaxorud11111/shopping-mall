create table if not exists public.home_banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  image_url text not null,
  link_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_home_banners_sort_order on public.home_banners(sort_order asc, created_at asc);
create index if not exists idx_home_banners_is_active on public.home_banners(is_active);

create or replace function public.set_home_banners_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_set_home_banners_updated_at on public.home_banners;
create trigger trg_set_home_banners_updated_at
before update on public.home_banners
for each row
execute function public.set_home_banners_updated_at();

alter table public.home_banners enable row level security;

drop policy if exists "home_banners_select_all" on public.home_banners;
create policy "home_banners_select_all"
on public.home_banners
for select
using (true);
