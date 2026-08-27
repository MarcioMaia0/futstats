alter function public.create_team_roster_quick_person(uuid, jsonb)
rename to create_team_roster_quick_person_core_20260728_frame_jersey;

revoke execute on function public.create_team_roster_quick_person_core_20260728_frame_jersey(uuid, jsonb)
from public, anon, authenticated;

create or replace function public.create_team_roster_quick_person(
  p_team_id uuid,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  result_payload jsonb;
  team_player_id_value uuid;
  context_payload jsonb;
  context_modality text;
  context_default_frame_type text;
  context_position_codes jsonb;
  context_squad_ids uuid[] := array[]::uuid[];
  requested_squad_id uuid;
  jersey_number_text text;
  jersey_number smallint;
  frame_assignment_id uuid;
  invalid_position_count integer := 0;
begin
  result_payload := public.create_team_roster_quick_person_core_20260728_frame_jersey(p_team_id, p_payload);
  team_player_id_value := nullif(result_payload ->> 'team_player_id', '')::uuid;

  if team_player_id_value is null or jsonb_typeof(p_payload -> 'sport_contexts') <> 'array' then
    return result_payload;
  end if;

  for context_payload in select value from jsonb_array_elements(p_payload -> 'sport_contexts')
  loop
    context_modality := nullif(btrim(coalesce(context_payload ->> 'modality', '')), '');
    context_default_frame_type := coalesce(nullif(btrim(coalesce(context_payload ->> 'default_frame_type', '')), ''), 'UNASSIGNED');
    context_position_codes := coalesce(context_payload -> 'position_codes', '[]'::jsonb);
    jersey_number_text := nullif(btrim(coalesce(context_payload ->> 'default_jersey_number', '')), '');
    jersey_number := null;
    context_squad_ids := array[]::uuid[];

    if context_default_frame_type not in ('FIRST_FRAME', 'SECOND_FRAME') then
      continue;
    end if;

    if jersey_number_text is not null then
      if jersey_number_text !~ '^[0-9]+$' then
        raise exception 'TEAM_SQUAD_PLAYER_FRAME_JERSEY_NUMBER_INVALID'
          using errcode = '23514';
      end if;

      jersey_number := jersey_number_text::smallint;

      if jersey_number <= 0 or jersey_number > 999 then
        raise exception 'TEAM_SQUAD_PLAYER_FRAME_JERSEY_NUMBER_INVALID'
          using errcode = '23514';
      end if;
    end if;

    if jsonb_typeof(context_payload -> 'squad_ids') = 'array' then
      select coalesce(array_agg(value::uuid), array[]::uuid[])
        into context_squad_ids
      from jsonb_array_elements_text(context_payload -> 'squad_ids') as value;
    end if;

    if coalesce(array_length(context_squad_ids, 1), 0) = 0 then
      select coalesce(array_agg(tsp.team_squad_id), array[]::uuid[])
        into context_squad_ids
      from public.team_squad_players tsp
      join public.team_squads ts on ts.id = tsp.team_squad_id
      where tsp.team_player_id = team_player_id_value
        and tsp.status = 'ACTIVE'
        and ts.team_id = p_team_id
        and ts.status = 'ACTIVE'
        and (context_modality is null or ts.modality::text = context_modality);
    end if;

    foreach requested_squad_id in array context_squad_ids
    loop
      if not exists (
        select 1
        from public.team_squad_players tsp
        join public.team_squads ts on ts.id = tsp.team_squad_id
        where tsp.team_squad_id = requested_squad_id
          and tsp.team_player_id = team_player_id_value
          and tsp.status = 'ACTIVE'
          and ts.team_id = p_team_id
          and ts.status = 'ACTIVE'
          and (context_modality is null or ts.modality::text = context_modality)
      ) then
        raise exception 'TEAM_SQUAD_PLAYER_FRAME_REQUIRES_SQUAD_PLAYER'
          using errcode = '23514';
      end if;

      if jsonb_typeof(context_position_codes) <> 'array' then
        raise exception 'PLAYER_FRAME_POSITION_INVALID'
          using errcode = '23514';
      end if;

      select count(*)
        into invalid_position_count
      from (
        select distinct value as code
        from jsonb_array_elements_text(context_position_codes) as value
      ) requested_position
      left join public.team_squads ts
        on ts.id = requested_squad_id
      left join public.modality_positions mp
        on mp.modality = ts.modality
       and mp.code = requested_position.code
       and mp.is_active = true
      where mp.id is null;

      if invalid_position_count > 0 then
        raise exception 'PLAYER_FRAME_POSITION_INVALID'
          using errcode = '23514';
      end if;

      select tspfa.id
        into frame_assignment_id
      from public.team_squad_player_frame_assignments tspfa
      where tspfa.team_squad_id = requested_squad_id
        and tspfa.team_player_id = team_player_id_value
        and tspfa.frame_type = context_default_frame_type::public.default_frame_type
        and tspfa.status = 'ACTIVE'
      limit 1;

      if frame_assignment_id is null then
        insert into public.team_squad_player_frame_assignments (
          team_squad_id,
          team_player_id,
          frame_type,
          status,
          joined_at,
          default_jersey_number,
          created_by_user_id
        )
        values (
          requested_squad_id,
          team_player_id_value,
          context_default_frame_type::public.default_frame_type,
          'ACTIVE',
          now(),
          jersey_number,
          auth.uid()
        )
        returning id into frame_assignment_id;
      else
        update public.team_squad_player_frame_assignments
        set default_jersey_number = jersey_number,
            updated_at = now()
        where id = frame_assignment_id;
      end if;

      delete from public.team_squad_player_frame_positions
      where team_squad_player_frame_assignment_id = frame_assignment_id;

      insert into public.team_squad_player_frame_positions (
        team_squad_player_frame_assignment_id,
        modality_position_id
      )
      select
        frame_assignment_id,
        mp.id
      from public.team_squads ts
      join public.modality_positions mp
        on mp.modality = ts.modality
       and mp.is_active = true
      where ts.id = requested_squad_id
        and mp.code in (
          select jsonb_array_elements_text(context_position_codes)
        )
      on conflict do nothing;
    end loop;
  end loop;

  return result_payload;
end;
$$;

revoke execute on function public.create_team_roster_quick_person(uuid, jsonb)
from public, anon;

grant execute on function public.create_team_roster_quick_person(uuid, jsonb)
to authenticated;

alter function public.approve_team_join_request(uuid, public.approved_membership_mode, jsonb)
rename to approve_team_join_request_core_20260728_frame_jersey;

revoke execute on function public.approve_team_join_request_core_20260728_frame_jersey(uuid, public.approved_membership_mode, jsonb)
from public, anon, authenticated;

create or replace function public.approve_team_join_request(
  p_request_id uuid,
  p_approved_membership_mode public.approved_membership_mode,
  p_payload jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  result_payload jsonb;
  team_player_id_value uuid;
  context_payload jsonb;
  context_squad_id uuid;
  context_default_frame_type text;
  jersey_number_text text;
  jersey_number smallint;
  frame_assignment_id uuid;
begin
  result_payload := public.approve_team_join_request_core_20260728_frame_jersey(
    p_request_id,
    p_approved_membership_mode,
    p_payload
  );
  team_player_id_value := nullif(result_payload ->> 'team_player_id', '')::uuid;

  if team_player_id_value is null or jsonb_typeof(p_payload -> 'sport_contexts') <> 'array' then
    return result_payload;
  end if;

  for context_payload in select value from jsonb_array_elements(p_payload -> 'sport_contexts')
  loop
    context_squad_id := nullif(btrim(coalesce(context_payload ->> 'squad_id', '')), '')::uuid;
    context_default_frame_type := coalesce(nullif(btrim(coalesce(context_payload ->> 'default_frame_type', '')), ''), 'UNASSIGNED');
    jersey_number_text := nullif(btrim(coalesce(context_payload ->> 'default_jersey_number', '')), '');
    jersey_number := null;

    if context_squad_id is null or context_default_frame_type not in ('FIRST_FRAME', 'SECOND_FRAME') then
      continue;
    end if;

    if jersey_number_text is not null then
      if jersey_number_text !~ '^[0-9]+$' then
        raise exception 'TEAM_SQUAD_PLAYER_FRAME_JERSEY_NUMBER_INVALID'
          using errcode = '23514';
      end if;

      jersey_number := jersey_number_text::smallint;

      if jersey_number <= 0 or jersey_number > 999 then
        raise exception 'TEAM_SQUAD_PLAYER_FRAME_JERSEY_NUMBER_INVALID'
          using errcode = '23514';
      end if;
    end if;

    if not exists (
      select 1
      from public.team_squad_players tsp
      where tsp.team_squad_id = context_squad_id
        and tsp.team_player_id = team_player_id_value
        and tsp.status = 'ACTIVE'
    ) then
      raise exception 'TEAM_SQUAD_PLAYER_FRAME_REQUIRES_SQUAD_PLAYER'
        using errcode = '23514';
    end if;

    select tspfa.id
      into frame_assignment_id
    from public.team_squad_player_frame_assignments tspfa
    where tspfa.team_squad_id = context_squad_id
      and tspfa.team_player_id = team_player_id_value
      and tspfa.frame_type = context_default_frame_type::public.default_frame_type
      and tspfa.status = 'ACTIVE'
    limit 1;

    if frame_assignment_id is null then
      insert into public.team_squad_player_frame_assignments (
        team_squad_id,
        team_player_id,
        frame_type,
        status,
        joined_at,
        default_jersey_number,
        created_by_user_id
      )
      values (
        context_squad_id,
        team_player_id_value,
        context_default_frame_type::public.default_frame_type,
        'ACTIVE',
        now(),
        jersey_number,
        auth.uid()
      );
    else
      update public.team_squad_player_frame_assignments
      set default_jersey_number = jersey_number,
          updated_at = now()
      where id = frame_assignment_id;
    end if;
  end loop;

  return result_payload;
end;
$$;

revoke execute on function public.approve_team_join_request(uuid, public.approved_membership_mode, jsonb)
from public, anon;

grant execute on function public.approve_team_join_request(uuid, public.approved_membership_mode, jsonb)
to authenticated;
