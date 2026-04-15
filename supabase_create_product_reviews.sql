-- 상품 리뷰 테이블 생성
create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text,
  content text not null,
  rating numeric(2,1) not null check (rating >= 1 and rating <= 5),
  image_url text,
  view_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_product_reviews_product_id on public.product_reviews(product_id);
create index if not exists idx_product_reviews_user_id on public.product_reviews(user_id);
create index if not exists idx_product_reviews_created_at on public.product_reviews(created_at desc);

-- updated_at 자동 갱신
create or replace function public.set_product_reviews_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_set_product_reviews_updated_at on public.product_reviews;
create trigger trg_set_product_reviews_updated_at
before update on public.product_reviews
for each row
execute function public.set_product_reviews_updated_at();

-- RLS
alter table public.product_reviews enable row level security;

-- 조회는 모두 허용
drop policy if exists "product_reviews_select_all" on public.product_reviews;
create policy "product_reviews_select_all"
on public.product_reviews
for select
using (true);

-- 로그인 사용자 본인만 작성 가능
drop policy if exists "product_reviews_insert_own" on public.product_reviews;
create policy "product_reviews_insert_own"
on public.product_reviews
for insert
to authenticated
with check (auth.uid() = user_id);

-- 로그인 사용자 본인만 수정 가능
drop policy if exists "product_reviews_update_own" on public.product_reviews;
create policy "product_reviews_update_own"
on public.product_reviews
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- 로그인 사용자 본인만 삭제 가능
drop policy if exists "product_reviews_delete_own" on public.product_reviews;
create policy "product_reviews_delete_own"
on public.product_reviews
for delete
to authenticated
using (auth.uid() = user_id);
