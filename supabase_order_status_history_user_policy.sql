drop policy if exists "user can insert own order request history" on public.order_status_history;

drop policy if exists "user can insert own order cancel history" on public.order_status_history;

create policy "user can insert own order request history"
on public.order_status_history
for insert
to authenticated
with check (
  exists (
    select 1
    from public.orders o
    where o.id = order_id
      and o.user_id = auth.uid()
      and to_status in ('cancel_requested', 'refund_requested')
  )
);
