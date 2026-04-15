alter table public.order_status_history
add column if not exists cancel_reason text;
