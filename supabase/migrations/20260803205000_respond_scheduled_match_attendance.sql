create or replace function public.respond_scheduled_match_attendance(
  p_scheduled_match_id uuid,
  p_response_status public.attendance_response_status,
  p_payload jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  scheduled_row public.scheduled_matches%rowtype;
  current_user_row public.users%rowtype;
  team_member_id_value uuid;
  notes_value text;
  attendance_row public.match_attendance_responses%rowtype;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;

  if p_response_status not in ('GOING', 'MAYBE', 'NOT_GOING', 'GOING_NOT_PLAYING') then
    raise exception 'INVALID_ATTENDANCE_RESPONSE_STATUS' using errcode = '22023';
  end if;

  select *
    into scheduled_row
  from public.scheduled_matches
  where id = p_scheduled_match_id;

  if not found then
    raise exception 'SCHEDULED_MATCH_NOT_FOUND' using errcode = '23503';
  end if;

  if scheduled_row.status = 'CANCELLED' then
    raise exception 'SCHEDULED_MATCH_CANCELLED' using errcode = '23514';
  end if;

  select *
    into current_user_row
  from public.users
  where id = auth.uid();

  if not found or current_user_row.person_id is null then
    raise exception 'USER_PERSON_REQUIRED' using errcode = '23503';
  end if;

  select tm.id
    into team_member_id_value
  from public.team_members tm
  where tm.team_id = scheduled_row.team_id
    and tm.person_id = current_user_row.person_id
    and tm.membership_status = 'ACTIVE'
    and tm.merge_status = 'ACTIVE'
  order by tm.created_at asc
  limit 1;

  if team_member_id_value is null then
    raise exception 'TEAM_MEMBER_REQUIRED' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from (
      select tp.team_member_id
      from public.team_squads ts
      join public.team_squad_players tsp
        on tsp.team_squad_id = ts.id
       and tsp.status = 'ACTIVE'
      join public.team_players tp
        on tp.id = tsp.team_player_id
       and tp.status = 'ACTIVE'
      where ts.team_id = scheduled_row.team_id
        and ts.status = 'ACTIVE'
        and ts.modality = scheduled_row.modality
        and ts.age_category = scheduled_row.age_category
        and ts.gender_category = scheduled_row.gender_category
      union
      select tssa.team_member_id
      from public.team_squads ts
      join public.team_squad_staff_assignments tssa
        on tssa.team_squad_id = ts.id
       and tssa.status = 'ACTIVE'
      where ts.team_id = scheduled_row.team_id
        and ts.status = 'ACTIVE'
        and ts.modality = scheduled_row.modality
        and ts.age_category = scheduled_row.age_category
        and ts.gender_category = scheduled_row.gender_category
    ) eligible
    where eligible.team_member_id = team_member_id_value
  ) then
    raise exception 'TEAM_MEMBER_NOT_ELIGIBLE_FOR_SCHEDULED_MATCH' using errcode = '42501';
  end if;

  notes_value := nullif(btrim(coalesce(p_payload ->> 'notes', '')), '');

  insert into public.match_attendance_responses (
    scheduled_match_id,
    team_id,
    team_member_id,
    response_status,
    notes,
    responded_by_user_id,
    responded_at,
    confirmed_no_show_by_user_id,
    confirmed_no_show_at
  ) values (
    scheduled_row.id,
    scheduled_row.team_id,
    team_member_id_value,
    p_response_status,
    notes_value,
    auth.uid(),
    now(),
    null,
    null
  )
  on conflict (scheduled_match_id, team_member_id)
  do update set
    response_status = excluded.response_status,
    notes = excluded.notes,
    responded_by_user_id = excluded.responded_by_user_id,
    responded_at = excluded.responded_at,
    confirmed_no_show_by_user_id = null,
    confirmed_no_show_at = null
  returning * into attendance_row;

  return jsonb_build_object(
    'scheduled_match_id', scheduled_row.id,
    'team_id', scheduled_row.team_id,
    'team_member_id', team_member_id_value,
    'attendance_response', to_jsonb(attendance_row)
  );
end;
$$;

revoke execute on function public.respond_scheduled_match_attendance(uuid, public.attendance_response_status, jsonb) from public, anon;
grant execute on function public.respond_scheduled_match_attendance(uuid, public.attendance_response_status, jsonb) to authenticated;
