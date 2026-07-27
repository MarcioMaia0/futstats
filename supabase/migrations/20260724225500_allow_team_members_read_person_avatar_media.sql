drop policy if exists "Team members can read roster person avatar media" on public.media_assets;

create policy "Team members can read roster person avatar media"
on public.media_assets for select
to authenticated
using (
  exists (
    select 1
    from public.persons roster_person
    join public.team_members roster_member
      on roster_member.person_id = roster_person.id
    join public.team_members viewer_member
      on viewer_member.team_id = roster_member.team_id
     and viewer_member.membership_status = 'ACTIVE'
    join public.users viewer_user
      on viewer_user.person_id = viewer_member.person_id
     and viewer_user.id = auth.uid()
    where roster_person.avatar_media_id = media_assets.id
      and roster_member.membership_status = 'ACTIVE'
  )
);
