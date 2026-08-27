create or replace function public.save_team_roster_member_config(
  p_team_member_id uuid,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  team_member_row public.team_members%rowtype;
  person_row public.persons%rowtype;
  team_player_row public.team_players%rowtype;
  gender_value text := nullif(btrim(coalesce(p_payload ->> 'gender', '')), '');
  has_gender_key boolean := p_payload ? 'gender';
  effective_gender_value text;
  squad_ids uuid[] := array[]::uuid[];
  staff_squad_ids uuid[] := array[]::uuid[];
  staff_role_value public.team_role;
  staff_role_payload jsonb;
  staff_frame_payload jsonb;
  staff_frame_squad_id uuid;
  staff_frame_function text;
  staff_frame_type text;
  position_modality_text text;
  position_codes_payload jsonb;
  invalid_squad_count integer := 0;
  invalid_position_count integer := 0;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  select * into team_member_row
  from public.team_members
  where id = p_team_member_id;

  if not found then
    raise exception 'TEAM_MEMBER_NOT_FOUND'
      using errcode = '23514';
  end if;

  if not public.is_team_manager(team_member_row.team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED'
      using errcode = '42501';
  end if;

  select * into person_row
  from public.persons
  where id = team_member_row.person_id;

  if not found then
    raise exception 'PERSON_NOT_FOUND'
      using errcode = '23514';
  end if;

  select * into team_player_row
  from public.team_players
  where team_member_id = team_member_row.id
    and status = 'ACTIVE'
  order by created_at
  limit 1;

  if gender_value is not null and gender_value not in ('MALE', 'FEMALE', 'NON_BINARY', 'NOT_INFORMED') then
    raise exception 'PERSON_GENDER_INVALID'
      using errcode = '23514';
  end if;

  effective_gender_value := case
    when has_gender_key then gender_value
    else person_row.gender::text
  end;

  if team_player_row.id is not null
    and (effective_gender_value is null or effective_gender_value not in ('MALE', 'FEMALE')) then
    raise exception 'PLAYER_PERSON_GENDER_REQUIRED'
      using errcode = '23514';
  end if;

  if has_gender_key and person_row.gender is distinct from gender_value::public.person_gender then
    update public.persons
    set gender = gender_value::public.person_gender,
        updated_at = now()
    where id = person_row.id
    returning * into person_row;
  end if;

  if jsonb_typeof(p_payload -> 'squad_ids') = 'array' then
    select coalesce(array_agg(distinct value::uuid), array[]::uuid[])
      into squad_ids
    from jsonb_array_elements_text(p_payload -> 'squad_ids') as value;
  end if;

  if team_player_row.id is not null then
    select count(*)
      into invalid_squad_count
    from unnest(squad_ids) as requested_squad_id
    left join public.team_squads ts
      on ts.id = requested_squad_id
     and ts.team_id = team_member_row.team_id
     and ts.status = 'ACTIVE'
     and ts.gender_category in ('MALE', 'FEMALE')
     and ts.gender_category::text = effective_gender_value
    where ts.id is null;

    if invalid_squad_count > 0 then
      raise exception 'TEAM_SQUAD_INVALID_FOR_PLAYER_GENDER'
        using errcode = '23514';
    end if;

    update public.team_squad_players
    set status = 'INACTIVE',
        left_at = coalesce(left_at, now()),
        updated_at = now()
    where team_player_id = team_player_row.id
      and status = 'ACTIVE'
      and not (team_squad_id = any(squad_ids));

    insert into public.team_squad_players (
      team_squad_id,
      team_player_id,
      status,
      joined_at,
      left_at,
      created_by_user_id
    )
    select
      requested_squad_id,
      team_player_row.id,
      'ACTIVE',
      now(),
      null,
      auth.uid()
    from unnest(squad_ids) as requested_squad_id
    where not exists (
      select 1
      from public.team_squad_players tsp
      where tsp.team_squad_id = requested_squad_id
        and tsp.team_player_id = team_player_row.id
        and tsp.status = 'ACTIVE'
    );

    if jsonb_typeof(p_payload -> 'position_codes_by_modality') = 'object' then
      for position_modality_text, position_codes_payload in
        select key, value
        from jsonb_each(p_payload -> 'position_codes_by_modality')
        where key in ('FUTSAL', 'FIELD', 'SOCIETY')
      loop
        if jsonb_typeof(position_codes_payload) = 'array' then
          select count(*)
            into invalid_position_count
          from (
            select distinct value as code
            from jsonb_array_elements_text(position_codes_payload) as value
          ) requested_position
          left join public.modality_positions mp
            on mp.modality = position_modality_text::public.sport_modality
           and mp.code = requested_position.code
           and mp.is_active = true
          where mp.id is null;

          if invalid_position_count > 0 then
            raise exception 'PLAYER_POSITION_INVALID'
              using errcode = '23514';
          end if;

          delete from public.player_positions pp
          using public.modality_positions mp
          where pp.modality_position_id = mp.id
            and pp.player_id = team_player_row.player_id
            and mp.modality = position_modality_text::public.sport_modality;

          insert into public.player_positions (
            player_id,
            modality_position_id
          )
          select
            team_player_row.player_id,
            mp.id
          from public.modality_positions mp
          where mp.modality = position_modality_text::public.sport_modality
            and mp.code in (
              select jsonb_array_elements_text(position_codes_payload)
            )
            and mp.is_active = true
          on conflict do nothing;
        end if;
      end loop;
    end if;
  end if;

  if jsonb_typeof(p_payload -> 'staff_squad_ids_by_role') = 'object' then
    for staff_role_value, staff_role_payload in
      select key::public.team_role, value
      from jsonb_each(p_payload -> 'staff_squad_ids_by_role')
      where key in ('COMMITTEE', 'DIRECTOR', 'PRESIDENT')
    loop
      staff_squad_ids := array[]::uuid[];

      if jsonb_typeof(staff_role_payload) = 'array' then
        select coalesce(array_agg(distinct value::uuid), array[]::uuid[])
          into staff_squad_ids
        from jsonb_array_elements_text(staff_role_payload) as value;
      end if;

      select count(*)
        into invalid_squad_count
      from unnest(staff_squad_ids) as requested_squad_id
      left join public.team_squads ts
        on ts.id = requested_squad_id
       and ts.team_id = team_member_row.team_id
       and ts.status = 'ACTIVE'
      where ts.id is null;

      if invalid_squad_count > 0 then
        raise exception 'TEAM_SQUAD_INVALID_FOR_STAFF_ASSIGNMENT'
          using errcode = '23514';
      end if;

      update public.team_squad_staff_assignments
      set status = 'INACTIVE',
          ended_at = coalesce(ended_at, now()),
          updated_at = now()
      where team_member_id = team_member_row.id
        and role = staff_role_value
        and status = 'ACTIVE'
        and not (team_squad_id = any(staff_squad_ids));

      insert into public.team_squad_staff_assignments (
        team_squad_id,
        team_member_id,
        role,
        status,
        assigned_at,
        ended_at,
        created_by_user_id
      )
      select
        requested_squad_id,
        team_member_row.id,
        staff_role_value,
        'ACTIVE',
        now(),
        null,
        auth.uid()
      from unnest(staff_squad_ids) as requested_squad_id
      where not exists (
        select 1
        from public.team_squad_staff_assignments tssa
        where tssa.team_squad_id = requested_squad_id
          and tssa.team_member_id = team_member_row.id
          and tssa.role = staff_role_value
          and tssa.status = 'ACTIVE'
      );
    end loop;
  end if;

  if jsonb_typeof(p_payload -> 'staff_frame_assignments') = 'array' then
    update public.team_squad_staff_frame_assignments
    set status = 'INACTIVE',
        ended_at = coalesce(ended_at, now()),
        updated_at = now()
    where team_member_id = team_member_row.id
      and role = 'COMMITTEE'
      and staff_function = 'HEAD_COACH'
      and status = 'ACTIVE';

    for staff_frame_payload in
      select distinct value
      from jsonb_array_elements(p_payload -> 'staff_frame_assignments') as value
    loop
      staff_frame_squad_id := nullif(btrim(coalesce(staff_frame_payload ->> 'squad_id', '')), '')::uuid;
      staff_frame_function := nullif(btrim(coalesce(staff_frame_payload ->> 'staff_function', '')), '');
      staff_frame_type := nullif(btrim(coalesce(staff_frame_payload ->> 'frame_type', '')), '');

      if staff_frame_squad_id is null
        or staff_frame_function <> 'HEAD_COACH'
        or staff_frame_type not in ('FIRST_FRAME', 'SECOND_FRAME') then
        raise exception 'TEAM_SQUAD_STAFF_FRAME_ASSIGNMENT_INVALID'
          using errcode = '23514';
      end if;

      if not exists (
        select 1
        from public.team_squads ts
        where ts.id = staff_frame_squad_id
          and ts.team_id = team_member_row.team_id
          and ts.status = 'ACTIVE'
      ) then
        raise exception 'TEAM_SQUAD_INVALID_FOR_STAFF_FRAME_ASSIGNMENT'
          using errcode = '23514';
      end if;

      if not exists (
        select 1
        from public.team_squad_staff_assignments tssa
        where tssa.team_squad_id = staff_frame_squad_id
          and tssa.team_member_id = team_member_row.id
          and tssa.role = 'COMMITTEE'
          and tssa.status = 'ACTIVE'
      ) then
        raise exception 'TEAM_SQUAD_STAFF_FRAME_REQUIRES_COMMITTEE_ASSIGNMENT'
          using errcode = '23514';
      end if;

      insert into public.team_squad_staff_frame_assignments (
        team_squad_id,
        team_member_id,
        role,
        staff_function,
        frame_type,
        status,
        assigned_at,
        ended_at,
        created_by_user_id
      )
      values (
        staff_frame_squad_id,
        team_member_row.id,
        'COMMITTEE',
        'HEAD_COACH',
        staff_frame_type::public.default_frame_type,
        'ACTIVE',
        now(),
        null,
        auth.uid()
      );
    end loop;
  end if;

  return jsonb_build_object(
    'team_member_id', team_member_row.id,
    'person_id', person_row.id,
    'person_gender', person_row.gender,
    'team_player_id', team_player_row.id,
    'squad_ids', squad_ids
  );
end;
$$;

revoke execute on function public.save_team_roster_member_config(uuid, jsonb)
  from public, anon;

grant execute on function public.save_team_roster_member_config(uuid, jsonb)
  to authenticated;
