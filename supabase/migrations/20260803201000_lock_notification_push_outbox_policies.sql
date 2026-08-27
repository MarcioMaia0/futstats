drop policy if exists "No direct select on notification push outbox" on public.notification_push_outbox;
create policy "No direct select on notification push outbox"
on public.notification_push_outbox for select
to authenticated
using (false);

drop policy if exists "No direct insert on notification push outbox" on public.notification_push_outbox;
create policy "No direct insert on notification push outbox"
on public.notification_push_outbox for insert
to authenticated
with check (false);

drop policy if exists "No direct update on notification push outbox" on public.notification_push_outbox;
create policy "No direct update on notification push outbox"
on public.notification_push_outbox for update
to authenticated
using (false)
with check (false);

drop policy if exists "No direct delete on notification push outbox" on public.notification_push_outbox;
create policy "No direct delete on notification push outbox"
on public.notification_push_outbox for delete
to authenticated
using (false);
