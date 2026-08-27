drop policy if exists "Users can insert their preferences" on public.user_preferences;

create policy "Users can insert their preferences"
on public.user_preferences for insert
to authenticated
with check (user_id = auth.uid() or public.is_app_admin());
