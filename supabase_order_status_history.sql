create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status text not null,
  to_status text not null,
  changed_by_email text,
  created_at timestamptz not null default now()
);

create index if not exists idx_order_status_history_order_id_created_at
  on public.order_status_history(order_id, created_at desc);
