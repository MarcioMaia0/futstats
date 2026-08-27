create or replace function public.promote_team_member_to_president(
  p_team_id uuid,
  p_team_member_id uuid,
  p_granted_by_user_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  candidate_user_id uuid;
begin
  select u.id into candidate_user_id
  from public.team_members tm
  join public.users u on u.person_id = tm.person_id and u.deleted_at is null
  where tm.id = p_team_member_id
    and tm.team_id = p_team_id
    and tm.membership_status = 'ACTIVE'
  limit 1;

  if candidate_user_id is null then
    raise exception 'TEAM_PRESIDENCY_CANDIDATE_USER_REQUIRED';
  end if;

  update public.user_team_roles
  set revoked_at = coalesce(revoked_at, now())
  where team_id = p_team_id
    and user_id = candidate_user_id
    and role in ('DIRECTOR', 'COMMITTEE')
    and revoked_at is null;

  update public.user_team_roles
  set revoked_at = coalesce(revoked_at, now())
  where team_id = p_team_id
    and role = 'PRESIDENT'
    and user_id <> candidate_user_id
    and revoked_at is null;

  update public.user_team_roles
  set revoked_at = null
  where team_id = p_team_id
    and user_id = candidate_user_id
    and role = 'PRESIDENT';

  if not found then
    insert into public.user_team_roles (
      user_id,
      team_id,
      role,
      granted_by_user_id
    )
    values (
      candidate_user_id,
      p_team_id,
      'PRESIDENT',
      p_granted_by_user_id
    );
  end if;

  update public.team_squad_staff_assignments
  set status = 'INACTIVE',
      ended_at = coalesce(ended_at, now())
  where team_member_id = p_team_member_id
    and role = 'DIRECTOR'
    and status = 'ACTIVE';

  update public.team_squad_staff_assignments tssa
  set status = 'INACTIVE',
      ended_at = coalesce(tssa.ended_at, now())
  from public.team_squads ts
  where tssa.team_squad_id = ts.id
    and ts.team_id = p_team_id
    and tssa.role = 'PRESIDENT'
    and tssa.team_member_id <> p_team_member_id
    and tssa.status = 'ACTIVE';

  insert into public.team_squad_staff_assignments (
    team_squad_id,
    team_member_id,
    role,
    status,
    assigned_at,
    created_by_user_id
  )
  select
    ts.id,
    p_team_member_id,
    'PRESIDENT',
    'ACTIVE',
    now(),
    p_granted_by_user_id
  from public.team_squads ts
  where ts.team_id = p_team_id
    and ts.status = 'ACTIVE'
    and not exists (
      select 1
      from public.team_squad_staff_assignments existing
      where existing.team_squad_id = ts.id
        and existing.team_member_id = p_team_member_id
        and existing.role = 'PRESIDENT'
        and existing.status = 'ACTIVE'
    );
end;
$$;

create or replace function public.vote_team_presidency_election(
  p_election_id uuid,
  p_vote public.team_presidency_election_vote
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid;
  current_voter_team_member_id uuid;
  election_row public.team_presidency_elections%rowtype;
  candidate_user_id uuid;
  eligible_vote_count integer;
  accepted_vote_count integer;
  rejected_vote_count integer;
  approval_threshold integer;
  next_status public.team_presidency_election_status;
begin
  current_user_id := auth.uid();

  if current_user_id is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select * into election_row
  from public.team_presidency_elections
  where id = p_election_id;

  if election_row.id is null then
    raise exception 'TEAM_PRESIDENCY_ELECTION_NOT_FOUND';
  end if;

  if election_row.status <> 'PENDING' then
    raise exception 'TEAM_PRESIDENCY_ELECTION_NOT_PENDING';
  end if;

  if election_row.expires_at <= now() then
    update public.team_presidency_elections
    set status = 'EXPIRED',
        resolved_at = now()
    where id = election_row.id;

    raise exception 'TEAM_PRESIDENCY_ELECTION_EXPIRED';
  end if;

  select tm.id into current_voter_team_member_id
  from public.team_members tm
  join public.users u on u.person_id = tm.person_id
  where u.id = current_user_id
    and tm.team_id = election_row.team_id
    and tm.membership_status = 'ACTIVE'
  limit 1;

  if current_voter_team_member_id is null then
    raise exception 'TEAM_MEMBER_NOT_FOUND';
  end if;

  if current_voter_team_member_id = election_row.candidate_team_member_id then
    raise exception 'TEAM_PRESIDENCY_ELECTION_CANDIDATE_CANNOT_VOTE';
  end if;

  if not public.is_active_director_team_member(current_voter_team_member_id, election_row.team_id) then
    raise exception 'TEAM_PRESIDENCY_ELECTION_VOTER_DIRECTOR_REQUIRED';
  end if;

  insert into public.team_presidency_election_votes (
    election_id,
    vote,
    voter_team_member_id
  )
  values (
    election_row.id,
    p_vote,
    current_voter_team_member_id
  )
  on conflict (election_id, voter_team_member_id)
  do update set
    vote = excluded.vote,
    voted_at = now(),
    updated_at = now();

  update public.notifications
  set status = 'ARCHIVED',
      read_at = coalesce(read_at, now()),
      archived_at = coalesce(archived_at, now())
  where recipient_user_id = current_user_id
    and type = 'TEAM_PRESIDENCY_ELECTION_OPENED'
    and payload ->> 'presidency_election_id' = election_row.id::text
    and status <> 'ARCHIVED';

  select u.id into candidate_user_id
  from public.team_members tm
  join public.users u on u.person_id = tm.person_id
  where tm.id = election_row.candidate_team_member_id
  limit 1;

  select count(distinct tm.id) into eligible_vote_count
  from public.team_members tm
  join public.users u on u.person_id = tm.person_id and u.deleted_at is null
  join public.user_team_roles utr on utr.user_id = u.id
    and utr.team_id = tm.team_id
    and utr.role = 'DIRECTOR'
    and utr.revoked_at is null
  where tm.team_id = election_row.team_id
    and tm.membership_status = 'ACTIVE'
    and tm.id <> election_row.candidate_team_member_id;

  approval_threshold := floor(eligible_vote_count / 2.0)::integer + 1;

  select count(*) filter (where vote = 'ACCEPTED'),
         count(*) filter (where vote = 'REJECTED')
  into accepted_vote_count, rejected_vote_count
  from public.team_presidency_election_votes
  where election_id = election_row.id;

  next_status := 'PENDING';

  if accepted_vote_count >= approval_threshold then
    next_status := 'APPROVED';
  elsif rejected_vote_count >= approval_threshold then
    next_status := 'REJECTED';
  end if;

  if next_status in ('APPROVED', 'REJECTED') then
    update public.team_presidency_elections
    set status = next_status,
        resolved_at = now()
    where id = election_row.id;

    update public.notifications
    set status = 'ARCHIVED',
        read_at = coalesce(read_at, now()),
        archived_at = coalesce(archived_at, now())
    where type = 'TEAM_PRESIDENCY_ELECTION_OPENED'
      and payload ->> 'presidency_election_id' = election_row.id::text
      and status <> 'ARCHIVED';
  end if;

  if next_status = 'APPROVED' and candidate_user_id is not null then
    perform public.promote_team_member_to_president(
      election_row.team_id,
      election_row.candidate_team_member_id,
      current_user_id
    );

    perform public.create_notification(
      candidate_user_id,
      'TEAM_PRESIDENCY_ELECTION_APPROVED',
      'Você é o novo presidente',
      'Parabéns, você é o novo presidente do time.',
      '/notifications?presidency_election_id=' || election_row.id::text,
      jsonb_build_object(
        'team_id', election_row.team_id,
        'presidency_election_id', election_row.id,
        'notification_context', 'TEAM_PRESIDENCY_ELECTION_APPROVED'
      )
    );
  end if;

  return jsonb_build_object(
    'presidency_election', jsonb_build_object(
      'id', election_row.id,
      'status', next_status,
      'accepted_votes', accepted_vote_count,
      'rejected_votes', rejected_vote_count,
      'eligible_votes', eligible_vote_count,
      'approval_threshold', approval_threshold
    )
  );
end;
$$;

do $$
declare
  approved_election record;
begin
  for approved_election in
    select team_id, candidate_team_member_id, created_by_team_member_id
    from public.team_presidency_elections
    where status = 'APPROVED'
  loop
    perform public.promote_team_member_to_president(
      approved_election.team_id,
      approved_election.candidate_team_member_id,
      null
    );
  end loop;
end;
$$;

revoke execute on function public.promote_team_member_to_president(uuid, uuid, uuid) from public, anon, authenticated;
revoke execute on function public.vote_team_presidency_election(uuid, public.team_presidency_election_vote) from public, anon;
grant execute on function public.vote_team_presidency_election(uuid, public.team_presidency_election_vote) to authenticated;
