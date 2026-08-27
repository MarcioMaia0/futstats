create or replace function public.send_scheduled_match_attendance_reminders(
  p_scheduled_match_id uuid,
  p_payload jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  scheduled_row public.scheduled_matches%rowtype;
  scope_value text := 'PENDING_AND_MAYBE';
  inserted_count integer := 0;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;

  select *
    into scheduled_row
  from public.scheduled_matches
  where id = p_scheduled_match_id
  for update;

  if not found then
    raise exception 'SCHEDULED_MATCH_NOT_FOUND' using errcode = '23503';
  end if;

  if not public.is_team_manager(scheduled_row.team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED' using errcode = '42501';
  end if;

  if scheduled_row.status = 'CANCELLED' then
    raise exception 'SCHEDULED_MATCH_CANCELLED' using errcode = '23514';
  end if;

  scope_value := coalesce(nullif(p_payload ->> 'scope', ''), scope_value);

  if scope_value not in ('PENDING_ONLY', 'PENDING_AND_MAYBE', 'ALL_NOT_CONFIRMED') then
    raise exception 'INVALID_ATTENDANCE_REMINDER_SCOPE' using errcode = '22023';
  end if;

  with eligible as (
    select distinct eligible_members.team_member_id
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
    ) eligible_members
  ),
  reminder_targets as (
    select
      u.id as recipient_user_id,
      tm.id as team_member_id,
      coalesce(mar.response_status, 'PENDING'::public.attendance_response_status) as response_status
    from eligible e
    join public.team_members tm
      on tm.id = e.team_member_id
     and tm.membership_status = 'ACTIVE'
     and tm.merge_status = 'ACTIVE'
    join public.users u
      on u.person_id = tm.person_id
    left join public.match_attendance_responses mar
      on mar.scheduled_match_id = scheduled_row.id
     and mar.team_member_id = tm.id
    where (
      scope_value = 'ALL_NOT_CONFIRMED'
      and coalesce(mar.response_status, 'PENDING'::public.attendance_response_status) <> 'GOING'
    )
    or (
      scope_value = 'PENDING_AND_MAYBE'
      and coalesce(mar.response_status, 'PENDING'::public.attendance_response_status) in ('PENDING', 'MAYBE')
    )
    or (
      scope_value = 'PENDING_ONLY'
      and coalesce(mar.response_status, 'PENDING'::public.attendance_response_status) = 'PENDING'
    )
  ),
  inserted as (
    insert into public.notifications (
      recipient_user_id,
      type,
      title,
      body,
      action_url,
      payload
    )
    select
      target.recipient_user_id,
      'MATCH_REMINDER'::public.notification_type,
      'Confirme sua presenca',
      'Responda sua presenca para ' || scheduled_row.opponent_name || ' em ' || to_char(scheduled_row.match_date, 'DD/MM/YYYY') || ' as ' || to_char(scheduled_row.match_time, 'HH24:MI') || '.',
      '/team-schedule?scheduled_match_id=' || scheduled_row.id::text,
      jsonb_build_object(
        'scheduled_match_id', scheduled_row.id,
        'team_id', scheduled_row.team_id,
        'team_member_id', target.team_member_id,
        'opponent_name', scheduled_row.opponent_name,
        'match_date', scheduled_row.match_date,
        'match_time', scheduled_row.match_time,
        'scope', scope_value,
        'response_status', target.response_status
      )
    from reminder_targets target
    returning id
  )
  select count(*)
    into inserted_count
  from inserted;

  return jsonb_build_object(
    'scheduled_match_id', scheduled_row.id,
    'scope', scope_value,
    'notifications_created', inserted_count
  );
end;
$$;

revoke execute on function public.send_scheduled_match_attendance_reminders(uuid, jsonb) from public, anon;
grant execute on function public.send_scheduled_match_attendance_reminders(uuid, jsonb) to authenticated;
