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
  join_request_row public.team_join_requests%rowtype;
  requester_user public.users%rowtype;
  requester_person public.persons%rowtype;
  team_row public.teams%rowtype;
  team_member_id_value uuid;
  player_id_value uuid;
  team_player_id_value uuid;
  created_team_role public.team_role;
  gender_value text := nullif(btrim(coalesce(p_payload ->> 'gender', '')), '');
  effective_gender_value text;
  context_payload jsonb;
  context_modality text;
  context_default_frame_type text;
  context_squad_id uuid;
  staff_role_payload jsonb;
  staff_squad_ids uuid[] := array[]::uuid[];
  staff_frame_payload jsonb;
  staff_frame_squad_id uuid;
  staff_frame_role text;
  staff_frame_function text;
  staff_frame_type text;
  invalid_staff_squad_count integer := 0;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  perform public.bootstrap_current_user();

  select * into join_request_row
  from public.team_join_requests
  where id = p_request_id;

  if not found then
    raise exception 'TEAM_JOIN_REQUEST_NOT_FOUND';
  end if;

  if not public.is_team_manager(join_request_row.team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED';
  end if;

  if join_request_row.status <> 'PENDING' then
    return jsonb_build_object(
      'join_request', jsonb_build_object(
        'id', join_request_row.id,
        'status', join_request_row.status,
        'approved_membership_mode', join_request_row.approved_membership_mode,
        'responded_at', join_request_row.responded_at,
        'responded_by_user_id', join_request_row.responded_by_user_id
      ),
      'read_only', true
    );
  end if;

  select * into requester_user
  from public.users
  where id = join_request_row.requester_user_id;

  select * into requester_person
  from public.persons
  where id = requester_user.person_id;

  if gender_value is not null and gender_value not in ('MALE', 'FEMALE', 'NON_BINARY', 'NOT_INFORMED') then
    raise exception 'PERSON_GENDER_INVALID'
      using errcode = '23514';
  end if;

  effective_gender_value := coalesce(gender_value, requester_person.gender::text);

  if p_approved_membership_mode in ('PLAYER', 'PLAYER_COMMITTEE', 'PLAYER_DIRECTOR', 'PLAYER_PRESIDENT')
    and (effective_gender_value is null or effective_gender_value not in ('MALE', 'FEMALE')) then
    raise exception 'PLAYER_PERSON_GENDER_REQUIRED'
      using errcode = '23514';
  end if;

  if gender_value is not null and requester_person.gender is distinct from gender_value::public.person_gender then
    update public.persons
    set gender = gender_value::public.person_gender,
        updated_at = now()
    where id = requester_person.id
    returning * into requester_person;
  end if;

  select * into team_row
  from public.teams
  where id = join_request_row.team_id;

  select tm.id into team_member_id_value
  from public.team_members tm
  where tm.team_id = join_request_row.team_id
    and tm.person_id = requester_user.person_id
  order by case when tm.membership_status = 'ACTIVE' then 0 else 1 end, tm.created_at
  limit 1;

  if team_member_id_value is null then
    insert into public.team_members (
      team_id,
      person_id,
      membership_status,
      joined_at,
      created_by_user_id
    )
    values (
      join_request_row.team_id,
      requester_user.person_id,
      'ACTIVE',
      now(),
      auth.uid()
    )
    returning id into team_member_id_value;
  else
    update public.team_members
    set membership_status = 'ACTIVE',
        joined_at = coalesce(joined_at, now()),
        left_at = null,
        updated_at = now()
    where id = team_member_id_value;
  end if;

  if p_approved_membership_mode in ('PLAYER', 'PLAYER_COMMITTEE', 'PLAYER_DIRECTOR', 'PLAYER_PRESIDENT') then
    select pl.id into player_id_value
    from public.players pl
    where pl.person_id = requester_user.person_id;

    if player_id_value is null then
      insert into public.players (person_id, profile_completeness_status)
      values (requester_user.person_id, 'INCOMPLETE')
      returning id into player_id_value;
    end if;

    select tp.id into team_player_id_value
    from public.team_players tp
    where tp.team_member_id = team_member_id_value
    order by case when tp.status = 'ACTIVE' then 0 else 1 end, tp.created_at
    limit 1;

    if team_player_id_value is null then
      insert into public.team_players (
        team_member_id,
        player_id,
        status,
        joined_at
      )
      values (
        team_member_id_value,
        player_id_value,
        'ACTIVE',
        now()
      )
      returning id into team_player_id_value;
    else
      update public.team_players
      set player_id = player_id_value,
          status = 'ACTIVE',
          joined_at = coalesce(joined_at, now()),
          left_at = null,
          updated_at = now()
      where id = team_player_id_value;
    end if;

    if jsonb_typeof(p_payload -> 'sport_contexts') = 'array' then
      for context_payload in select value from jsonb_array_elements(p_payload -> 'sport_contexts')
      loop
        context_modality := nullif(btrim(coalesce(context_payload ->> 'modality', '')), '');
        context_default_frame_type := coalesce(nullif(btrim(coalesce(context_payload ->> 'default_frame_type', '')), ''), 'UNASSIGNED');
        context_squad_id := nullif(btrim(coalesce(context_payload ->> 'squad_id', '')), '')::uuid;

        if context_squad_id is not null then
          select ts.modality::text into context_modality
          from public.team_squads ts
          where ts.id = context_squad_id
            and ts.team_id = join_request_row.team_id
            and ts.status = 'ACTIVE'
            and ts.gender_category in ('MALE', 'FEMALE')
            and ts.gender_category::text = effective_gender_value
            and (context_modality is null or ts.modality::text = context_modality);

          if context_modality is null then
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
            context_squad_id,
            team_player_id_value,
            'ACTIVE',
            now(),
            auth.uid()
          where not exists (
            select 1
            from public.team_squad_players tsp
            where tsp.team_squad_id = context_squad_id
              and tsp.team_player_id = team_player_id_value
              and tsp.status = 'ACTIVE'
          );
        end if;

        if context_modality is not null then
          insert into public.team_player_frame_defaults (
            team_id,
            player_id,
            modality,
            default_frame_type,
            created_by_user_id
          )
          values (
            join_request_row.team_id,
            player_id_value,
            context_modality::public.sport_modality,
            context_default_frame_type::public.default_frame_type,
            auth.uid()
          )
          on conflict (team_id, player_id, modality)
          do update set
            default_frame_type = excluded.default_frame_type,
            updated_at = now();
        end if;
      end loop;
    end if;
  end if;

  created_team_role := case p_approved_membership_mode
    when 'COMMITTEE' then 'COMMITTEE'
    when 'DIRECTOR' then 'DIRECTOR'
    when 'PRESIDENT' then 'PRESIDENT'
    when 'PLAYER_COMMITTEE' then 'COMMITTEE'
    when 'PLAYER_DIRECTOR' then 'DIRECTOR'
    when 'PLAYER_PRESIDENT' then 'PRESIDENT'
    else null
  end;

  if created_team_role is not null then
    if not exists (
      select 1
      from public.user_team_roles utr
      where utr.user_id = requester_user.id
        and utr.team_id = join_request_row.team_id
        and utr.role = created_team_role
        and utr.revoked_at is null
    ) then
      insert into public.user_team_roles (
        user_id,
        team_id,
        role,
        granted_by_user_id
      )
      values (
        requester_user.id,
        join_request_row.team_id,
        created_team_role,
        auth.uid()
      );
    end if;

    if jsonb_typeof(p_payload -> 'staff_squad_ids_by_role') = 'object' then
      staff_role_payload := p_payload -> 'staff_squad_ids_by_role' -> created_team_role::text;

      if jsonb_typeof(staff_role_payload) = 'array' then
        select coalesce(array_agg(distinct value::uuid), array[]::uuid[])
          into staff_squad_ids
        from jsonb_array_elements_text(staff_role_payload) as value;

        select count(*)
          into invalid_staff_squad_count
        from unnest(staff_squad_ids) as requested_squad_id
        left join public.team_squads ts
          on ts.id = requested_squad_id
         and ts.team_id = join_request_row.team_id
         and ts.status = 'ACTIVE'
        where ts.id is null;

        if invalid_staff_squad_count > 0 then
          raise exception 'TEAM_SQUAD_INVALID_FOR_STAFF_ASSIGNMENT'
            using errcode = '23514';
        end if;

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
          team_member_id_value,
          created_team_role,
          'ACTIVE',
          now(),
          null,
          auth.uid()
        from unnest(staff_squad_ids) as requested_squad_id
        where not exists (
          select 1
          from public.team_squad_staff_assignments tssa
          where tssa.team_squad_id = requested_squad_id
            and tssa.team_member_id = team_member_id_value
            and tssa.role = created_team_role
            and tssa.status = 'ACTIVE'
        );
      end if;
    end if;

    if created_team_role = 'COMMITTEE' and jsonb_typeof(p_payload -> 'staff_frame_assignments') = 'array' then
      for staff_frame_payload in select value from jsonb_array_elements(p_payload -> 'staff_frame_assignments')
      loop
        staff_frame_squad_id := nullif(btrim(coalesce(staff_frame_payload ->> 'squad_id', '')), '')::uuid;
        staff_frame_role := coalesce(nullif(btrim(coalesce(staff_frame_payload ->> 'role', '')), ''), 'COMMITTEE');
        staff_frame_function := nullif(btrim(coalesce(staff_frame_payload ->> 'staff_function', '')), '');
        staff_frame_type := nullif(btrim(coalesce(staff_frame_payload ->> 'frame_type', '')), '');

        if staff_frame_squad_id is null
          or staff_frame_role <> 'COMMITTEE'
          or staff_frame_function not in ('HEAD_COACH', 'ASSISTANT_COACH', 'PHYSICAL_TRAINER', 'GOALKEEPER_COACH', 'ANALYST', 'MEDICAL', 'OTHER')
          or staff_frame_type not in ('FIRST_FRAME', 'SECOND_FRAME') then
          raise exception 'TEAM_SQUAD_STAFF_FRAME_ASSIGNMENT_INVALID'
            using errcode = '23514';
        end if;

        if not exists (
          select 1
          from public.team_squads ts
          where ts.id = staff_frame_squad_id
            and ts.team_id = join_request_row.team_id
            and ts.status = 'ACTIVE'
        ) then
          raise exception 'TEAM_SQUAD_INVALID_FOR_STAFF_FRAME_ASSIGNMENT'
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
        select
          staff_frame_squad_id,
          team_member_id_value,
          'COMMITTEE',
          staff_frame_function::public.team_squad_staff_function,
          staff_frame_type::public.default_frame_type,
          'ACTIVE',
          now(),
          null,
          auth.uid()
        where not exists (
          select 1
          from public.team_squad_staff_frame_assignments tssfa
          where tssfa.team_squad_id = staff_frame_squad_id
            and tssfa.team_member_id = team_member_id_value
            and tssfa.role = 'COMMITTEE'
            and tssfa.staff_function = staff_frame_function::public.team_squad_staff_function
            and tssfa.frame_type = staff_frame_type::public.default_frame_type
            and tssfa.status = 'ACTIVE'
        );
      end loop;
    end if;
  end if;

  update public.team_join_requests
  set status = 'APPROVED',
      approved_membership_mode = p_approved_membership_mode,
      responded_at = now(),
      responded_by_user_id = auth.uid(),
      rejection_reason = null,
      cancelled_at = null,
      updated_at = now()
  where id = join_request_row.id
  returning * into join_request_row;

  return jsonb_build_object(
    'join_request', jsonb_build_object(
      'id', join_request_row.id,
      'status', join_request_row.status,
      'approved_membership_mode', join_request_row.approved_membership_mode,
      'responded_at', join_request_row.responded_at,
      'responded_by_user_id', join_request_row.responded_by_user_id
    ),
    'person_gender', requester_person.gender,
    'team_member_id', team_member_id_value,
    'team_player_id', team_player_id_value,
    'team_role', created_team_role,
    'staff_squad_ids', staff_squad_ids
  );
end;
$$;

revoke execute on function public.approve_team_join_request(uuid, public.approved_membership_mode, jsonb)
  from public, anon;

grant execute on function public.approve_team_join_request(uuid, public.approved_membership_mode, jsonb)
  to authenticated;
