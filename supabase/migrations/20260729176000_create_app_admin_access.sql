create table if not exists public.app_admins (
  user_id uuid primary key references public.users(id) on update cascade on delete cascade,
  granted_by_user_id uuid references public.users(id) on update cascade on delete set null,
  reason text,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

create index if not exists idx_app_admins_active
  on public.app_admins (user_id)
  where revoked_at is null;

alter table public.app_admins enable row level security;

create or replace function public.is_app_admin(p_user_id uuid default auth.uid())
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(
    exists (
      select 1
      from public.app_admins aa
      where aa.user_id = p_user_id
        and aa.revoked_at is null
    ),
    false
  );
$$;

revoke execute on function public.is_app_admin(uuid) from public, anon;
grant execute on function public.is_app_admin(uuid) to authenticated;

drop policy if exists "App admins can read app admins" on public.app_admins;
create policy "App admins can read app admins"
on public.app_admins for select
to authenticated
using (public.is_app_admin());

drop policy if exists "App admins can manage app admins" on public.app_admins;
create policy "App admins can manage app admins"
on public.app_admins for all
to authenticated
using (public.is_app_admin())
with check (public.is_app_admin());

insert into public.app_admins (user_id, reason)
select u.id, 'Administrador global inicial do app'
from public.users u
left join auth.users au on au.id = u.id
where lower(coalesce(u.username, '')) = 'marcio'
   or lower(coalesce(au.email, '')) in ('marcio@futstats.local')
   or public.normalize_search_text(coalesce(u.display_name, '')) in ('marcio maia', 'marcio')
on conflict (user_id) do update
set revoked_at = null,
    reason = coalesce(public.app_admins.reason, excluded.reason);

create or replace function public.is_team_manager(p_team_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select public.is_app_admin()
    or exists (
      select 1
      from public.user_team_roles r
      where r.team_id = p_team_id
        and r.user_id = auth.uid()
        and r.role in ('DIRECTOR', 'PRESIDENT')
        and r.revoked_at is null
    );
$$;

create or replace function public.is_team_member(p_team_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select public.is_app_admin()
    or exists (
      select 1
      from public.users u
      join public.team_members tm on tm.person_id = u.person_id
      where u.id = auth.uid()
        and tm.team_id = p_team_id
        and tm.membership_status = 'ACTIVE'
    );
$$;

drop policy if exists "Users can read themselves" on public.users;
create policy "Users can read themselves"
on public.users for select
to authenticated
using (id = auth.uid() or public.is_app_admin());

drop policy if exists "Users can update themselves" on public.users;
create policy "Users can update themselves"
on public.users for update
to authenticated
using (id = auth.uid() or public.is_app_admin())
with check (id = auth.uid() or public.is_app_admin());

drop policy if exists "Users can read their preferences" on public.user_preferences;
create policy "Users can read their preferences"
on public.user_preferences for select
to authenticated
using (user_id = auth.uid() or public.is_app_admin());

drop policy if exists "Users can update their preferences" on public.user_preferences;
create policy "Users can update their preferences"
on public.user_preferences for update
to authenticated
using (user_id = auth.uid() or public.is_app_admin())
with check (user_id = auth.uid() or public.is_app_admin());

drop policy if exists "Users can read own media assets or public team crests" on public.media_assets;
create policy "Users can read own media assets or public team crests"
on public.media_assets for select
to authenticated
using (
  public.is_app_admin()
  or owner_user_id = auth.uid()
  or (
    domain = 'TEAM'
    and purpose = 'CREST'
  )
);

drop policy if exists "Users can insert their own media assets" on public.media_assets;
create policy "Users can insert their own media assets"
on public.media_assets for insert
to authenticated
with check (owner_user_id = auth.uid() or public.is_app_admin());

drop policy if exists "Users can update their own media assets" on public.media_assets;
create policy "Users can update their own media assets"
on public.media_assets for update
to authenticated
using (owner_user_id = auth.uid() or public.is_app_admin())
with check (owner_user_id = auth.uid() or public.is_app_admin());

drop policy if exists "Users can delete their own media assets" on public.media_assets;
create policy "Users can delete their own media assets"
on public.media_assets for delete
to authenticated
using (owner_user_id = auth.uid() or public.is_app_admin());

drop policy if exists "Users can read their notifications" on public.notifications;
create policy "Users can read their notifications"
on public.notifications for select
to authenticated
using (recipient_user_id = auth.uid() or public.is_app_admin());

drop policy if exists "Users can update their notifications" on public.notifications;
create policy "Users can update their notifications"
on public.notifications for update
to authenticated
using (recipient_user_id = auth.uid() or public.is_app_admin())
with check (recipient_user_id = auth.uid() or public.is_app_admin());

drop policy if exists "Claim request requester and recipients can read" on public.person_claim_requests;
create policy "Claim request requester and recipients can read"
on public.person_claim_requests for select
to authenticated
using (
  public.is_app_admin()
  or requester_user_id = auth.uid()
  or exists (
    select 1
    from public.person_claim_request_notifications pcrn
    where pcrn.claim_request_id = person_claim_requests.id
      and pcrn.recipient_user_id = auth.uid()
  )
);

drop policy if exists "Claim request recipients can read notification links" on public.person_claim_request_notifications;
create policy "Claim request recipients can read notification links"
on public.person_claim_request_notifications for select
to authenticated
using (recipient_user_id = auth.uid() or public.is_app_admin());

drop policy if exists "Claim merge participants can read" on public.person_claim_merges;
create policy "Claim merge participants can read"
on public.person_claim_merges for select
to authenticated
using (
  public.is_app_admin()
  or requested_by_user_id = auth.uid()
  or approved_by_user_id = auth.uid()
  or exists (
    select 1
    from public.person_claim_request_notifications pcrn
    where pcrn.claim_request_id = person_claim_merges.claim_request_id
      and pcrn.recipient_user_id = auth.uid()
  )
);

drop policy if exists "Claim merge item participants can read" on public.person_claim_merge_items;
create policy "Claim merge item participants can read"
on public.person_claim_merge_items for select
to authenticated
using (
  public.is_app_admin()
  or exists (
    select 1
    from public.person_claim_merges pcm
    left join public.person_claim_request_notifications pcrn
      on pcrn.claim_request_id = pcm.claim_request_id
      and pcrn.recipient_user_id = auth.uid()
    where pcm.id = person_claim_merge_items.merge_id
      and (
        pcm.requested_by_user_id = auth.uid()
        or pcm.approved_by_user_id = auth.uid()
        or pcrn.id is not null
      )
  )
);
