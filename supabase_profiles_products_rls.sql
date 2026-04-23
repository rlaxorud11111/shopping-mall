-- profiles / products RLS 정책 설정
-- 실행 전: 테이블/컬럼 존재 여부 확인 권장

alter table if exists public.profiles enable row level security;
alter table if exists public.products enable row level security;

-- =========================
-- profiles
-- =========================
-- 읽기: 로그인 사용자(authenticated)는 프로필 조회 가능
-- (관리자 화면/리뷰 작성자 이름 조회 등 기존 기능 호환 목적)
drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
on public.profiles
for select
using (auth.role() = 'authenticated');

-- 등록: 본인 프로필만 생성 가능
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
on public.profiles
for insert
with check (auth.uid() = id);

-- 수정: 본인 프로필만 수정 가능
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
on public.profiles
for update
using (auth.uid() = id)
with check (auth.uid() = id);

-- 삭제: 본인 프로필만 삭제 가능(선택)
drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own"
on public.profiles
for delete
using (auth.uid() = id);

-- =========================
-- products
-- =========================
-- 공개 조회: 노출 상품만 조회 가능
drop policy if exists "products_select_public_visible" on public.products;
create policy "products_select_public_visible"
on public.products
for select
using (coalesce(is_visible, true) = true);

-- 관리자 전체 조회: 숨김 포함 전체 조회 가능
drop policy if exists "products_select_admin_all" on public.products;
create policy "products_select_admin_all"
on public.products
for select
using (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
  )
);

-- 관리자만 상품 생성/수정/삭제
drop policy if exists "products_insert_admin_only" on public.products;
create policy "products_insert_admin_only"
on public.products
for insert
with check (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
  )
);

drop policy if exists "products_update_admin_only" on public.products;
create policy "products_update_admin_only"
on public.products
for update
using (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
  )
)
with check (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
  )
);

drop policy if exists "products_delete_admin_only" on public.products;
create policy "products_delete_admin_only"
on public.products
for delete
using (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
  )
);
