create or replace function public.notify_team_presidency_election_opened(
  p_election_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  election_row public.team_presidency_elections%rowtype;
  team_row public.teams%rowtype;
  candidate_user_id uuid;
  creator_user_id uuid;
  candidate_display_name text;
  creator_display_name text;
  recipient_row record;
begin
  select * into election_row
  from public.team_presidency_elections
  where id = p_election_id;

  if election_row.id is null then
    raise exception 'TEAM_PRESIDENCY_ELECTION_NOT_FOUND';
  end if;

  select * into team_row
  from public.teams
  where id = election_row.team_id;

  select
    u.id,
    coalesce(nullif(btrim(coalesce(u.display_name, '')), ''), nullif(btrim(coalesce(p.full_name, '')), ''), p.nickname, 'Dirigente')
  into candidate_user_id, candidate_display_name
  from public.team_members tm
  join public.persons p on p.id = tm.person_id
  left join public.users u on u.person_id = p.id and u.deleted_at is null
  where tm.id = election_row.candidate_team_member_id;

  select
    u.id,
    coalesce(nullif(btrim(coalesce(u.display_name, '')), ''), nullif(btrim(coalesce(p.full_name, '')), ''), p.nickname, 'Dirigente')
  into creator_user_id, creator_display_name
  from public.team_members tm
  join public.persons p on p.id = tm.person_id
  left join public.users u on u.person_id = p.id and u.deleted_at is null
  where tm.id = election_row.created_by_team_member_id;

  for recipient_row in
    select distinct utr.user_id, utr.role
    from public.user_team_roles utr
    join public.users u on u.id = utr.user_id and u.deleted_at is null
    where utr.team_id = election_row.team_id
      and utr.role in ('DIRECTOR', 'PRESIDENT')
      and utr.revoked_at is null
      and utr.user_id <> creator_user_id
  loop
    if not exists (
      select 1
      from public.notifications n
      where n.recipient_user_id = recipient_row.user_id
        and n.type = 'TEAM_PRESIDENCY_ELECTION_OPENED'
        and n.payload ->> 'presidency_election_id' = election_row.id::text
    ) then
      perform public.create_notification(
        recipient_row.user_id,
        'TEAM_PRESIDENCY_ELECTION_OPENED',
        'Votação de presidência aberta',
        'Foi aberta uma votação para que ' || candidate_display_name || ' seja o novo presidente do time ' || team_row.name || '.',
        '/notifications?presidency_election_id=' || election_row.id::text,
        jsonb_build_object(
          'team_id', election_row.team_id,
          'team_name', team_row.name,
          'presidency_election_id', election_row.id,
          'candidate_team_member_id', election_row.candidate_team_member_id,
          'candidate_display_name', candidate_display_name,
          'created_by_team_member_id', election_row.created_by_team_member_id,
          'created_by_display_name', creator_display_name,
          'can_vote', recipient_row.role = 'DIRECTOR' and recipient_row.user_id <> candidate_user_id,
          'notification_context', 'TEAM_PRESIDENCY_ELECTION_OPENED'
        )
      );
    end if;
  end loop;
end;
$$;

create or replace function public.start_team_presidency_election(
  p_team_id uuid,
  p_candidate_team_member_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid;
  creator_team_member_id uuid;
  election_row public.team_presidency_elections%rowtype;
begin
  current_user_id := auth.uid();

  if current_user_id is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select tm.id into creator_team_member_id
  from public.team_members tm
  join public.users u on u.person_id = tm.person_id
  where u.id = current_user_id
    and tm.team_id = p_team_id
    and tm.membership_status = 'ACTIVE'
  limit 1;

  if creator_team_member_id is null then
    raise exception 'TEAM_MEMBER_NOT_FOUND';
  end if;

  if creator_team_member_id = p_candidate_team_member_id then
    raise exception 'TEAM_PRESIDENCY_ELECTION_SELF_VOTE_NOT_ALLOWED';
  end if;

  if not public.is_active_director_team_member(creator_team_member_id, p_team_id) then
    raise exception 'TEAM_PRESIDENCY_ELECTION_CREATOR_DIRECTOR_REQUIRED';
  end if;

  if not public.is_active_director_team_member(p_candidate_team_member_id, p_team_id) then
    raise exception 'TEAM_PRESIDENCY_ELECTION_CANDIDATE_DIRECTOR_REQUIRED';
  end if;

  if exists (
    select 1
    from public.team_presidency_elections tpe
    where tpe.team_id = p_team_id
      and tpe.status = 'PENDING'
      and tpe.expires_at > now()
  ) then
    raise exception 'TEAM_PRESIDENCY_ELECTION_ALREADY_PENDING';
  end if;

  insert into public.team_presidency_elections (
    candidate_team_member_id,
    created_by_team_member_id,
    team_id
  )
  values (
    p_candidate_team_member_id,
    creator_team_member_id,
    p_team_id
  )
  returning * into election_row;

  insert into public.team_presidency_election_votes (
    election_id,
    vote,
    voter_team_member_id
  )
  values (
    election_row.id,
    'ACCEPTED',
    creator_team_member_id
  );

  perform public.notify_team_presidency_election_opened(election_row.id);

  return jsonb_build_object(
    'presidency_election', jsonb_build_object(
      'id', election_row.id,
      'team_id', election_row.team_id,
      'candidate_team_member_id', election_row.candidate_team_member_id,
      'created_by_team_member_id', election_row.created_by_team_member_id,
      'status', election_row.status,
      'opened_at', election_row.opened_at,
      'expires_at', election_row.expires_at
    )
  );
end;
$$;

revoke execute on function public.notify_team_presidency_election_opened(uuid) from public, anon, authenticated;
revoke execute on function public.start_team_presidency_election(uuid, uuid) from public, anon;
grant execute on function public.start_team_presidency_election(uuid, uuid) to authenticated;

do $$
declare
  pending_election_id uuid;
begin
  for pending_election_id in
    select id
    from public.team_presidency_elections
    where status = 'PENDING'
      and expires_at > now()
  loop
    perform public.notify_team_presidency_election_opened(pending_election_id);
  end loop;
end;
$$;
