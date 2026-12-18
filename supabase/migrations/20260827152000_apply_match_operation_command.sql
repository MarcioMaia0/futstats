-- Match operation command RPC.
-- Persists clock/period transitions and appends the corresponding event.

create or replace function public.apply_match_operation_command(
  p_match_id uuid,
  p_command text,
  p_payload jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  match_row public.matches%rowtype;
  next_operation_phase public.match_operation_phase;
  next_status public.match_status;
  event_type_value public.match_event_type;
  period_phase_value public.match_period_phase;
  clock_second_value integer;
  event_order_value integer;
  metadata_value jsonb;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  select *
    into match_row
  from public.matches
  where id = p_match_id
  for update;

  if not found then
    raise exception 'MATCH_NOT_FOUND'
      using errcode = '23503';
  end if;

  if not public.is_team_manager(match_row.team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED'
      using errcode = '42501';
  end if;

  clock_second_value := greatest(0, coalesce(nullif(p_payload ->> 'clock_second', '')::integer, 0));
  metadata_value := coalesce(p_payload -> 'metadata', '{}'::jsonb)
    || jsonb_build_object('command', p_command);

  case p_command
    when 'START_FIRST_HALF' then
      if match_row.operation_phase <> 'READY_TO_START' then
        raise exception 'INVALID_MATCH_OPERATION_TRANSITION'
          using errcode = '22023';
      end if;

      next_operation_phase := 'FIRST_HALF_LIVE';
      next_status := 'IN_PROGRESS';
      event_type_value := 'PERIOD_START';
      period_phase_value := 'FIRST_HALF';
      clock_second_value := 0;

    when 'TECHNICAL_TIMEOUT' then
      if match_row.operation_phase = 'FIRST_HALF_LIVE' then
        next_operation_phase := 'FIRST_HALF_PAUSED';
        period_phase_value := 'FIRST_HALF';
      elsif match_row.operation_phase = 'SECOND_HALF_LIVE' then
        next_operation_phase := 'SECOND_HALF_PAUSED';
        period_phase_value := 'SECOND_HALF';
      else
        raise exception 'INVALID_MATCH_OPERATION_TRANSITION'
          using errcode = '22023';
      end if;

      next_status := 'IN_PROGRESS';
      event_type_value := 'CLOCK_PAUSE';
      metadata_value := metadata_value || jsonb_build_object('pause_type', 'TECHNICAL_TIMEOUT');

    when 'PAUSE' then
      if match_row.operation_phase = 'FIRST_HALF_LIVE' then
        next_operation_phase := 'FIRST_HALF_PAUSED';
        period_phase_value := 'FIRST_HALF';
      elsif match_row.operation_phase = 'SECOND_HALF_LIVE' then
        next_operation_phase := 'SECOND_HALF_PAUSED';
        period_phase_value := 'SECOND_HALF';
      else
        raise exception 'INVALID_MATCH_OPERATION_TRANSITION'
          using errcode = '22023';
      end if;

      next_status := 'IN_PROGRESS';
      event_type_value := 'CLOCK_PAUSE';
      metadata_value := metadata_value || jsonb_build_object('pause_type', 'GENERIC_PAUSE');

    when 'RESUME' then
      if match_row.operation_phase = 'FIRST_HALF_PAUSED' then
        next_operation_phase := 'FIRST_HALF_LIVE';
        period_phase_value := 'FIRST_HALF';
      elsif match_row.operation_phase = 'SECOND_HALF_PAUSED' then
        next_operation_phase := 'SECOND_HALF_LIVE';
        period_phase_value := 'SECOND_HALF';
      else
        raise exception 'INVALID_MATCH_OPERATION_TRANSITION'
          using errcode = '22023';
      end if;

      next_status := 'IN_PROGRESS';
      event_type_value := 'CLOCK_RESUME';

    when 'FINISH_FIRST_HALF' then
      if match_row.operation_phase not in ('FIRST_HALF_LIVE', 'FIRST_HALF_PAUSED') then
        raise exception 'INVALID_MATCH_OPERATION_TRANSITION'
          using errcode = '22023';
      end if;

      next_operation_phase := 'HALFTIME';
      next_status := 'IN_PROGRESS';
      event_type_value := 'PERIOD_END';
      period_phase_value := 'FIRST_HALF';

    when 'START_SECOND_HALF' then
      if match_row.operation_phase <> 'HALFTIME' then
        raise exception 'INVALID_MATCH_OPERATION_TRANSITION'
          using errcode = '22023';
      end if;

      next_operation_phase := 'SECOND_HALF_LIVE';
      next_status := 'IN_PROGRESS';
      event_type_value := 'PERIOD_START';
      period_phase_value := 'SECOND_HALF';
      clock_second_value := 0;

    when 'FINISH_MATCH' then
      if match_row.operation_phase not in ('FIRST_HALF_LIVE', 'FIRST_HALF_PAUSED', 'HALFTIME', 'SECOND_HALF_LIVE', 'SECOND_HALF_PAUSED') then
        raise exception 'INVALID_MATCH_OPERATION_TRANSITION'
          using errcode = '22023';
      end if;

      next_operation_phase := 'COMPLETED';
      next_status := 'COMPLETED';
      event_type_value := 'MATCH_END';
      period_phase_value := 'POST_MATCH';

    else
      raise exception 'UNKNOWN_MATCH_OPERATION_COMMAND'
        using errcode = '22023';
  end case;

  select coalesce(max(me.event_order), 0) + 1
    into event_order_value
  from public.match_events me
  where me.match_id = p_match_id;

  insert into public.match_events (
    match_id,
    period_phase,
    event_type,
    occurred_at,
    clock_second,
    event_order,
    participant_side,
    time_confidence,
    completion_stage,
    is_quick_mode,
    metadata,
    created_by_user_id
  )
  values (
    p_match_id,
    period_phase_value,
    event_type_value,
    now(),
    clock_second_value,
    event_order_value,
    'HOME',
    'HIGH',
    'MINIMAL',
    true,
    metadata_value,
    auth.uid()
  );

  update public.matches
  set
    status = next_status,
    operation_phase = next_operation_phase,
    started_at = case
      when p_command = 'START_FIRST_HALF' and started_at is null then now()
      else started_at
    end,
    ended_at = case
      when p_command = 'FINISH_MATCH' then now()
      else ended_at
    end
  where id = p_match_id
  returning * into match_row;

  return jsonb_build_object(
    'match', jsonb_build_object(
      'id', match_row.id,
      'status', match_row.status,
      'operation_phase', match_row.operation_phase,
      'home_score', match_row.home_score,
      'opponent_score', match_row.opponent_score,
      'started_at', match_row.started_at,
      'ended_at', match_row.ended_at
    )
  );
end;
$$;

revoke execute on function public.apply_match_operation_command(uuid, text, jsonb) from public, anon;
grant execute on function public.apply_match_operation_command(uuid, text, jsonb) to authenticated;
