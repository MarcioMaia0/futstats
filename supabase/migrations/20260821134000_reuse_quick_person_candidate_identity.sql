alter function public.create_team_roster_quick_person(uuid, jsonb)
rename to create_team_roster_quick_person_core_20260821_candidate_identity;

revoke execute on function public.create_team_roster_quick_person_core_20260821_candidate_identity(uuid, jsonb)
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
  current_user_id uuid := auth.uid();
  selected_person_id_value uuid := nullif(btrim(coalesce(p_payload ->> 'selected_person_id', '')), '')::uuid;
  selected_player_id_value uuid := nullif(btrim(coalesce(p_payload ->> 'selected_player_id', '')), '')::uuid;
  add_as_player_value boolean := coalesce((p_payload ->> 'add_as_player')::boolean, false);
  add_as_committee_value boolean := coalesce((p_payload ->> 'add_as_committee')::boolean, false);
  add_as_director_value boolean := coalesce((p_payload ->> 'add_as_director')::boolean, false);
  dominant_foot_value text := nullif(btrim(coalesce(p_payload ->> 'dominant_foot', '')), '');
  gender_value text := nullif(btrim(coalesce(p_payload ->> 'gender', '')), '');
  effective_gender text;
  context_payload jsonb;
  context_modality text;
  context_default_frame_type text;
  context_position_codes jsonb;
  context_squad_ids uuid[] := array[]::uuid[];
  requested_squad_id uuid;
  invalid_squad_count integer := 0;
  invalid_position_count integer := 0;
  frame_assignment_id uuid;
  jersey_number_text text;
  jersey_number smallint;
  staff_role_value public.team_role;
  staff_squad_ids uuid[] := array[]::uuid[];
  person_row public.persons%rowtype;
  player_row public.players%rowtype;
  team_member_row public.team_members%rowtype;
  team_player_row public.team_players%rowtype;
begin
  if selected_person_id_value is null then
    return public.create_team_roster_quick_person_core_20260821_candidate_identity(p_team_id, p_payload);
  end if;

  if current_user_id is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  if not public.is_team_manager(p_team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED'
      using errcode = '42501';
  end if;

  select * into person_row
  from public.persons
  where id = selected_person_id_value;

  if not found then
    raise exception 'PERSON_NOT_FOUND'
      using errcode = '23514';
  end if;

  if exists (
    select 1
    from public.team_members tm
    where tm.team_id = p_team_id
      and tm.person_id = person_row.id
      and tm.membership_status = 'ACTIVE'
  ) then
    raise exception 'TEAM_MEMBER_ALREADY_LINKED'
      using errcode = '23505';
  end if;

  if selected_player_id_value is not null then
    select * into player_row
    from public.players
    where id = selected_player_id_value
      and person_id = person_row.id;

    if not found then
      raise exception 'PLAYER_NOT_FOUND'
        using errcode = '23514';
    end if;
  end if;

  effective_gender := coalesce(person_row.gender::text, gender_value);

  if add_as_player_value and effective_gender not in ('MALE', 'FEMALE') then
    raise exception 'PLAYER_PERSON_GENDER_REQUIRED'
      using errcode = '23514';
  end if;

  if person_row.gender is null and gender_value in ('MALE', 'FEMALE', 'NON_BINARY', 'NOT_INFORMED') then
    update public.persons
    set gender = gender_value::public.person_gender,
        updated_at = now()
    where id = person_row.id
    returning * into person_row;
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
    if player_row.id is null then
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
      on conflict (person_id)
      do update set person_id = excluded.person_id
      returning * into player_row;
    end if;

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
        context_position_codes := coalesce(context_payload -> 'position_codes', '[]'::jsonb);
        jersey_number_text := nullif(btrim(coalesce(context_payload ->> 'default_jersey_number', '')), '');
        jersey_number := null;
        context_squad_ids := array[]::uuid[];

        if context_modality is null then
          continue;
        end if;

        if context_default_frame_type not in ('FIRST_FRAME', 'SECOND_FRAME') then
          context_default_frame_type := 'FIRST_FRAME';
        end if;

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
            and ts.gender_category::text = effective_gender;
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
         and ts.gender_category::text = effective_gender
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

        if jsonb_typeof(context_position_codes) <> 'array' then
          raise exception 'PLAYER_FRAME_POSITION_INVALID'
            using errcode = '23514';
        end if;

        if jsonb_array_length(context_position_codes) > 0 then
          insert into public.player_positions (
            player_id,
            modality_position_id
          )
          select
            player_row.id,
            mp.id
          from public.modality_positions mp
          where mp.modality = context_modality::public.sport_modality
            and mp.code in (
              select jsonb_array_elements_text(context_position_codes)
            )
            and mp.is_active = true
          on conflict do nothing;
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

        foreach requested_squad_id in array context_squad_ids
        loop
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
            and tspfa.team_player_id = team_player_row.id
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
              team_player_row.id,
              context_default_frame_type::public.default_frame_type,
              'ACTIVE',
              now(),
              jersey_number,
              current_user_id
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
