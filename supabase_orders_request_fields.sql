alter table public.orders
add column if not exists request_reason text,
add column if not exists requested_from_status text;
