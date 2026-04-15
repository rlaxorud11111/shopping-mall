create table if not exists public.product_review_reports (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.product_reviews(id) on delete cascade,
  reporter_id uuid references auth.users(id) on delete set null,
  reason text,
  status text not null default 'pending' check (status in ('pending', 'resolved', 'rejected')),
  processed_at timestamptz,
  processed_by_email text,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_review_reports_review_id on public.product_review_reports(review_id);
create index if not exists idx_product_review_reports_status on public.product_review_reports(status);
create index if not exists idx_product_review_reports_created_at on public.product_review_reports(created_at desc);

alter table public.product_review_reports enable row level security;

drop policy if exists "product_review_reports_select_all" on public.product_review_reports;
create policy "product_review_reports_select_all"
on public.product_review_reports
for select
using (true);

drop policy if exists "product_review_reports_insert_authenticated" on public.product_review_reports;
create policy "product_review_reports_insert_authenticated"
on public.product_review_reports
for insert
to authenticated
with check (auth.uid() = reporter_id);
