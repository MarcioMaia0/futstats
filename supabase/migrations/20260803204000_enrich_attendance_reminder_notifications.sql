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
  enforce_rate_limit boolean := true;
  last_reminder_at timestamptz;
  retry_after_seconds integer := 0;
  inserted_count integer := 0;
  team_name_value text;
  team_crest_url_value text;
  opponent_name_value text;
  opponent_crest_url_value text;
  target record;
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

  select t.name, ma.public_url
    into team_name_value, team_crest_url_value
  from public.teams t
  left join public.media_assets ma
    on ma.id = t.crest_media_id
  where t.id = scheduled_row.team_id;

  select t.name, ma.public_url
    into opponent_name_value, opponent_crest_url_value
  from public.teams t
  left join public.media_assets ma
    on ma.id = t.crest_media_id
  where t.id = scheduled_row.opponent_team_id;

  opponent_name_value := coalesce(opponent_name_value, scheduled_row.opponent_name);
  scope_value := coalesce(nullif(p_payload ->> 'scope', ''), scope_value);
  enforce_rate_limit := coalesce((p_payload ->> 'enforce_rate_limit')::boolean, true);

  if scope_value not in ('PENDING_ONLY', 'PENDING_AND_MAYBE', 'ALL_NOT_CONFIRMED') then
    raise exception 'INVALID_ATTENDANCE_REMINDER_SCOPE' using errcode = '22023';
  end if;

  if enforce_rate_limit and scheduled_row.status = 'RELEASED_TO_TEAM' then
    select max(n.created_at)
      into last_reminder_at
    from public.notifications n
    where n.type = 'MATCH_REMINDER'
      and n.payload ->> 'scheduled_match_id' = scheduled_row.id::text
      and n.created_at >= now() - interval '5 minutes';

    if last_reminder_at is not null then
      retry_after_seconds := greatest(1, ceil(extract(epoch from (last_reminder_at + interval '5 minutes' - now())))::integer);

      return jsonb_build_object(
        'scheduled_match_id', scheduled_row.id,
        'scope', scope_value,
        'notifications_created', 0,
        'rate_limited', true,
        'retry_after_seconds', retry_after_seconds,
        'last_reminder_at', last_reminder_at
      );
    end if;
  end if;

  for target in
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
    )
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
  loop
    perform public.create_notification(
      target.recipient_user_id,
      'MATCH_REMINDER'::public.notification_type,
      'Confirme sua presenca',
      'Responda sua presenca para ' || opponent_name_value || ' em ' || to_char(scheduled_row.match_date, 'DD/MM/YYYY') || ' as ' || to_char(scheduled_row.match_time, 'HH24:MI') || '.',
      '/team-schedule?scheduled_match_id=' || scheduled_row.id::text,
      jsonb_build_object(
        'scheduled_match_id', scheduled_row.id,
        'team_id', scheduled_row.team_id,
        'team_name', team_name_value,
        'team_crest_url', team_crest_url_value,
        'team_member_id', target.team_member_id,
        'opponent_name', opponent_name_value,
        'opponent_crest_url', opponent_crest_url_value,
        'match_date', scheduled_row.match_date,
        'match_time', scheduled_row.match_time,
        'modality', scheduled_row.modality,
        'match_frame_count', scheduled_row.match_frame_count,
        'venue_name', scheduled_row.venue_name_snapshot,
        'venue_address', scheduled_row.venue_address_snapshot,
        'scope', scope_value,
        'response_status', target.response_status,
        'notification_context', 'MATCH_REMINDER'
      )
    );

    inserted_count := inserted_count + 1;
  end loop;

  return jsonb_build_object(
    'scheduled_match_id', scheduled_row.id,
    'scope', scope_value,
    'notifications_created', inserted_count,
    'rate_limited', false,
    'retry_after_seconds', 0
  );
end;
$$;

revoke execute on function public.send_scheduled_match_attendance_reminders(uuid, jsonb) from public, anon;
grant execute on function public.send_scheduled_match_attendance_reminders(uuid, jsonb) to authenticated;
