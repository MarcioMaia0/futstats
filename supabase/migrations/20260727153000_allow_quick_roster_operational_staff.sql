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
  current_user_id uuid := auth.uid();
  full_name_value text := nullif(btrim(coalesce(p_payload ->> 'full_name', '')), '');
  nickname_value text := nullif(btrim(coalesce(p_payload ->> 'nickname', '')), '');
  gender_value text := nullif(btrim(coalesce(p_payload ->> 'gender', '')), '');
  avatar_upload_token_value text := nullif(btrim(coalesce(p_payload ->> 'avatar_upload_token', '')), '');
  avatar_media_id_value uuid;
  add_as_player_value boolean := coalesce((p_payload ->> 'add_as_player')::boolean, false);
  add_as_committee_value boolean := coalesce((p_payload ->> 'add_as_committee')::boolean, false);
  add_as_director_value boolean := coalesce((p_payload ->> 'add_as_director')::boolean, false);
  dominant_foot_value text := nullif(btrim(coalesce(p_payload ->> 'dominant_foot', '')), '');
  modality_value text := nullif(btrim(coalesce(p_payload ->> 'modality', '')), '');
  context_payload jsonb;
  context_modality text;
  context_default_frame_type text;
  context_position_codes jsonb;
  context_squad_ids uuid[];
  invalid_squad_count integer;
  staff_role_value public.team_role;
  staff_squad_ids uuid[];
  person_row public.persons%rowtype;
  player_row public.players%rowtype;
  team_member_row public.team_members%rowtype;
  team_player_row public.team_players%rowtype;
begin
  if current_user_id is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  if not public.is_team_manager(p_team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED'
      using errcode = '42501';
  end if;

  if full_name_value is null and nickname_value is null then
    raise exception 'PERSON_NAME_REQUIRED'
      using errcode = '23514';
  end if;

  if gender_value is not null and gender_value not in ('MALE', 'FEMALE', 'NON_BINARY', 'NOT_INFORMED') then
    raise exception 'PERSON_GENDER_INVALID'
      using errcode = '23514';
  end if;

  if add_as_player_value and (gender_value is null or gender_value not in ('MALE', 'FEMALE')) then
    raise exception 'PLAYER_PERSON_GENDER_REQUIRED'
      using errcode = '23514';
  end if;

  if avatar_upload_token_value is not null then
    select ma.id
      into avatar_media_id_value
    from public.media_assets ma
    where ma.upload_token = avatar_upload_token_value
      and ma.owner_user_id = current_user_id
      and ma.domain = 'IDENTITY'
      and ma.purpose = 'USER_AVATAR'
      and ma.status = 'UPLOADED'
    limit 1;

    if avatar_media_id_value is null then
      raise exception 'AVATAR_UPLOAD_NOT_FOUND'
        using errcode = '23514';
    end if;
  end if;

  nickname_value := coalesce(nickname_value, full_name_value);

  insert into public.persons (
    full_name,
    nickname,
    gender,
    avatar_media_id,
    search_name
  )
  values (
    full_name_value,
    nickname_value,
    gender_value::public.person_gender,
    avatar_media_id_value,
    public.normalize_search_text(coalesce(full_name_value, '') || ' ' || coalesce(nickname_value, ''))
  )
  returning * into person_row;

  if avatar_media_id_value is not null then
    update public.media_assets
    set is_temporary = false,
        expires_at = null,
        updated_at = now()
    where id = avatar_media_id_value;
  end if;

  insert into public.team_members (
    team_id,
    person_id,
    membership_status,
    joined_at,
    created_by_user_id
  )
  values (
    p_team_id,
    person_row.id,
    'ACTIVE',
    now(),
    current_user_id
  )
  returning * into team_member_row;

  if add_as_player_value then
    insert into public.players (
      person_id,
      dominant_foot
    )
    values (
      person_row.id,
      case dominant_foot_value
        when 'RIGHT' then 'RIGHT'::public.dominant_foot
        when 'LEFT' then 'LEFT'::public.dominant_foot
        when 'BOTH' then 'AMBIDEXTROUS'::public.dominant_foot
        when 'AMBIDEXTROUS' then 'AMBIDEXTROUS'::public.dominant_foot
        else null
      end
    )
    returning * into player_row;

    insert into public.team_players (
      team_member_id,
      player_id,
      status,
      joined_at
    )
    values (
      team_member_row.id,
      player_row.id,
      'ACTIVE',
      now()
    )
    returning * into team_player_row;

    if jsonb_typeof(p_payload -> 'sport_contexts') = 'array' then
      for context_payload in select value from jsonb_array_elements(p_payload -> 'sport_contexts')
      loop
        context_modality := nullif(btrim(coalesce(context_payload ->> 'modality', '')), '');
        context_default_frame_type := coalesce(nullif(btrim(coalesce(context_payload ->> 'default_frame_type', '')), ''), 'UNASSIGNED');
        context_position_codes := context_payload -> 'position_codes';
        context_squad_ids := array[]::uuid[];

        if context_modality is not null then
          insert into public.team_player_frame_defaults (
            team_id,
            player_id,
            modality,
            default_frame_type,
            created_by_user_id
          )
          values (
            p_team_id,
            player_row.id,
            context_modality::public.sport_modality,
            context_default_frame_type::public.default_frame_type,
            current_user_id
          )
          on conflict (team_id, player_id, modality)
          do update set
            default_frame_type = excluded.default_frame_type,
            updated_at = now();

          if jsonb_typeof(context_position_codes) = 'array' then
            insert into public.player_positions (
              player_id,
              modality_position_id
            )
            select
              player_row.id,
              modality_positions.id
            from public.modality_positions
            where modality_positions.modality = context_modality::public.sport_modality
              and modality_positions.code in (
                select jsonb_array_elements_text(context_position_codes)
              )
              and modality_positions.is_active = true
            on conflict do nothing;
          end if;

          if jsonb_typeof(context_payload -> 'squad_ids') = 'array' then
            select coalesce(array_agg(value::uuid), array[]::uuid[])
              into context_squad_ids
            from jsonb_array_elements_text(context_payload -> 'squad_ids') as value;
          end if;

          if coalesce(array_length(context_squad_ids, 1), 0) = 0 then
            select coalesce(array_agg(ts.id), array[]::uuid[])
              into context_squad_ids
            from public.team_squads ts
            where ts.team_id = p_team_id
              and ts.modality = context_modality::public.sport_modality
              and ts.status = 'ACTIVE'
              and ts.gender_category in ('MALE', 'FEMALE')
              and ts.gender_category::text = gender_value;
          end if;

          select count(*)
            into invalid_squad_count
          from unnest(context_squad_ids) as requested_squad_id
          left join public.team_squads ts
            on ts.id = requested_squad_id
           and ts.team_id = p_team_id
           and ts.modality = context_modality::public.sport_modality
           and ts.status = 'ACTIVE'
           and ts.gender_category in ('MALE', 'FEMALE')
           and ts.gender_category::text = gender_value
          where ts.id is null;

          if invalid_squad_count > 0 then
            raise exception 'TEAM_SQUAD_INVALID_FOR_PLAYER_GENDER'
              using errcode = '23514';
          end if;

          insert into public.team_squad_players (
            team_squad_id,
            team_player_id,
            status,
            joined_at,
            created_by_user_id
          )
          select
            requested_squad_id,
            team_player_row.id,
            'ACTIVE',
            now(),
            current_user_id
          from unnest(context_squad_ids) as requested_squad_id
          where not exists (
            select 1
            from public.team_squad_players tsp
            where tsp.team_squad_id = requested_squad_id
              and tsp.team_player_id = team_player_row.id
              and tsp.status = 'ACTIVE'
          );
        end if;
      end loop;
    elsif modality_value is not null and jsonb_typeof(p_payload -> 'position_codes') = 'array' then
      insert into public.player_positions (
        player_id,
        modality_position_id
      )
      select
        player_row.id,
        modality_positions.id
      from public.modality_positions
      where modality_positions.modality = modality_value::public.sport_modality
        and modality_positions.code in (
          select jsonb_array_elements_text(p_payload -> 'position_codes')
        )
        and modality_positions.is_active = true
      on conflict do nothing;

      select coalesce(array_agg(ts.id), array[]::uuid[])
        into context_squad_ids
      from public.team_squads ts
      where ts.team_id = p_team_id
        and ts.modality = modality_value::public.sport_modality
        and ts.status = 'ACTIVE'
        and ts.gender_category in ('MALE', 'FEMALE')
        and ts.gender_category::text = gender_value;

      insert into public.team_squad_players (
        team_squad_id,
        team_player_id,
        status,
        joined_at,
        created_by_user_id
      )
      select
        requested_squad_id,
        team_player_row.id,
        'ACTIVE',
        now(),
        current_user_id
      from unnest(context_squad_ids) as requested_squad_id
      where not exists (
        select 1
        from public.team_squad_players tsp
        where tsp.team_squad_id = requested_squad_id
          and tsp.team_player_id = team_player_row.id
          and tsp.status = 'ACTIVE'
      );
    end if;
  end if;

  if add_as_committee_value or add_as_director_value then
    for staff_role_value in
      select role
      from (
        values
          ('COMMITTEE'::public.team_role, add_as_committee_value),
          ('DIRECTOR'::public.team_role, add_as_director_value)
      ) as requested_staff_roles(role, enabled)
      where enabled
    loop
      select coalesce(array_agg(ts.id), array[]::uuid[])
        into staff_squad_ids
      from public.team_squads ts
      where ts.team_id = p_team_id
        and ts.status = 'ACTIVE';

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
        current_user_id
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

  return jsonb_build_object(
    'person_id', person_row.id,
    'player_id', player_row.id,
    'team_player_id', team_player_row.id,
    'team_member_id', team_member_row.id
  );
end;
$$;

revoke execute on function public.create_team_roster_quick_person(uuid, jsonb)
  from public, anon;

grant execute on function public.create_team_roster_quick_person(uuid, jsonb)
  to authenticated;
