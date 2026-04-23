-- products 테이블에서 seller 권한도 상품 등록/수정/삭제 가능하도록 확장
-- 전제: public.profiles.role 에 'seller' 값 사용

-- 관리자+판매자 전체 조회(숨김 포함)
drop policy if exists "products_select_staff_all" on public.products;
create policy "products_select_staff_all"
on public.products
for select
using (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role in ('admin', 'seller')
  )
);

-- 관리자+판매자 상품 생성
drop policy if exists "products_insert_staff_only" on public.products;
create policy "products_insert_staff_only"
on public.products
for insert
with check (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role in ('admin', 'seller')
  )
);

-- 관리자+판매자 상품 수정
drop policy if exists "products_update_staff_only" on public.products;
create policy "products_update_staff_only"
on public.products
for update
using (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role in ('admin', 'seller')
  )
)
with check (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role in ('admin', 'seller')
  )
);

-- 관리자+판매자 상품 삭제
drop policy if exists "products_delete_staff_only" on public.products;
create policy "products_delete_staff_only"
on public.products
for delete
using (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role in ('admin', 'seller')
  )
);

-- 이전 정책 정리(있으면 삭제)
drop policy if exists "products_select_admin_all" on public.products;
drop policy if exists "products_insert_admin_only" on public.products;
drop policy if exists "products_update_admin_only" on public.products;
drop policy if exists "products_delete_admin_only" on public.products;
