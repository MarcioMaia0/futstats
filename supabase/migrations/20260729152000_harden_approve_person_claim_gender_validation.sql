create or replace function public.record_person_claim_merge_item(
  p_merge_id uuid,
  p_operation public.person_claim_merge_item_operation,
  p_table_name text,
  p_record_id uuid,
  p_column_name text default null,
  p_old_value jsonb default null,
  p_new_value jsonb default null,
  p_record_pk jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.person_claim_merge_items (
    merge_id,
    operation,
    table_name,
    record_id,
    record_pk,
    column_name,
    old_value,
    new_value
  )
  values (
    p_merge_id,
    p_operation,
    p_table_name,
    p_record_id,
    coalesce(p_record_pk, '{}'::jsonb),
    p_column_name,
    p_old_value,
    p_new_value
  );
end;
$$;

revoke execute on function public.record_person_claim_merge_item(
  uuid,
  public.person_claim_merge_item_operation,
  text,
  uuid,
  text,
  jsonb,
  jsonb,
  jsonb
)
from public, anon, authenticated;

create or replace function public.approve_person_claim_request(
  p_claim_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  claim_request public.person_claim_requests%rowtype;
  source_person public.persons%rowtype;
  target_person public.persons%rowtype;
  source_member public.team_members%rowtype;
  target_member public.team_members%rowtype;
  source_player public.players%rowtype;
  target_player public.players%rowtype;
  source_team_player public.team_players%rowtype;
  target_team_player public.team_players%rowtype;
  merge_row public.person_claim_merges%rowtype;
  team_row public.teams%rowtype;
  source_snapshot jsonb;
  requester_snapshot jsonb;
  row_record record;
  target_assignment_id uuid;
  active_source_count integer;
  moved_count integer := 0;
  deactivated_count integer := 0;
  inserted_count integer := 0;
  created_target_member boolean := false;
  created_target_player boolean := false;
  created_target_team_player boolean := false;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select * into claim_request
  from public.person_claim_requests
  where id = p_claim_request_id
  for update;

  if claim_request.id is null then
    raise exception 'PERSON_CLAIM_REQUEST_NOT_FOUND';
  end if;

  if not exists (
    select 1
    from public.person_claim_request_notifications pcrn
    where pcrn.claim_request_id = claim_request.id
      and pcrn.recipient_user_id = auth.uid()
  ) then
    raise exception 'PERSON_CLAIM_APPROVER_REQUIRED';
  end if;

  if claim_request.status <> 'PENDING' then
    return jsonb_build_object(
      'claim_request', jsonb_build_object(
        'id', claim_request.id,
        'status', claim_request.status,
        'resolved_at', claim_request.resolved_at,
        'resolved_by_user_id', claim_request.resolved_by_user_id
      ),
      'read_only', true
    );
  end if;

  select * into source_person
  from public.persons
  where id = claim_request.source_person_id
  for update;

  select * into target_person
  from public.persons
  where id = claim_request.requester_person_id
  for update;

  select * into source_member
  from public.team_members
  where id = claim_request.source_team_member_id
  for update;

  select * into team_row
  from public.teams
  where id = claim_request.team_id;

  if source_person.id is null or source_person.merge_status <> 'ACTIVE' then
    raise exception 'SOURCE_PERSON_NOT_AVAILABLE';
  end if;

  if target_person.id is null or target_person.merge_status <> 'ACTIVE' then
    raise exception 'TARGET_PERSON_NOT_AVAILABLE';
  end if;

  if source_member.id is null
    or source_member.membership_status <> 'ACTIVE'
    or source_member.merge_status <> 'ACTIVE'
  then
    raise exception 'SOURCE_TEAM_MEMBER_NOT_AVAILABLE';
  end if;

  if source_member.person_id <> source_person.id or source_member.team_id <> claim_request.team_id then
    raise exception 'SOURCE_CONTEXT_MISMATCH';
  end if;

  select * into target_member
  from public.team_members
  where team_id = claim_request.team_id
    and person_id = claim_request.requester_person_id
    and membership_status = 'ACTIVE'
  order by created_at
  limit 1
  for update;

  if target_member.id is null then
    insert into public.team_members (
      team_id,
      person_id,
      membership_status,
      joined_at,
      created_by_user_id,
      notes
    )
    values (
      claim_request.team_id,
      claim_request.requester_person_id,
      'ACTIVE',
      now(),
      auth.uid(),
      'Criado pela aprovacao de reivindicacao de historico.'
    )
    returning * into target_member;

    created_target_member := true;
    inserted_count := inserted_count + 1;
  end if;

  if claim_request.source_player_id is not null then
    select * into source_player
    from public.players
    where id = claim_request.source_player_id
    for update;

    if source_player.id is null or source_player.merge_status <> 'ACTIVE' then
      raise exception 'SOURCE_PLAYER_NOT_AVAILABLE';
    end if;

    if target_person.gender not in ('MALE', 'FEMALE') then
      raise exception 'TARGET_PERSON_PLAYER_GENDER_REQUIRED';
    end if;

    select * into target_player
    from public.players
    where person_id = claim_request.requester_person_id
    order by created_at
    limit 1
    for update;

    if target_player.id is null then
      insert into public.players (
        person_id,
        dominant_foot,
        birth_date,
        height_cm,
        weight_kg,
        profile_completeness_status
      )
      values (
        claim_request.requester_person_id,
        source_player.dominant_foot,
        source_player.birth_date,
        source_player.height_cm,
        source_player.weight_kg,
        source_player.profile_completeness_status
      )
      returning * into target_player;

      created_target_player := true;
      inserted_count := inserted_count + 1;
    end if;

    select * into source_team_player
    from public.team_players
    where id = claim_request.source_team_player_id
    for update;

    if source_team_player.id is null then
      select * into source_team_player
      from public.team_players
      where team_member_id = source_member.id
        and player_id = source_player.id
        and status = 'ACTIVE'
      order by created_at
      limit 1
      for update;
    end if;

    if source_team_player.id is null or source_team_player.status <> 'ACTIVE' then
      raise exception 'SOURCE_TEAM_PLAYER_NOT_AVAILABLE';
    end if;

    if exists (
      select 1
      from public.team_squad_players tsp
      join public.team_squads ts on ts.id = tsp.team_squad_id
      where tsp.team_player_id = source_team_player.id
        and tsp.status = 'ACTIVE'
        and ts.gender_category::text <> target_person.gender::text
    ) then
      raise exception 'TARGET_PERSON_GENDER_INCOMPATIBLE_WITH_SOURCE_SQUADS';
    end if;

    select * into target_team_player
    from public.team_players
    where team_member_id = target_member.id
      and status = 'ACTIVE'
    order by created_at
    limit 1
    for update;

    if target_team_player.id is not null and target_team_player.player_id <> target_player.id then
      raise exception 'TARGET_TEAM_PLAYER_CONFLICT';
    end if;

    if target_team_player.id is null then
      insert into public.team_players (
        team_member_id,
        player_id,
        status,
        joined_at
      )
      values (
        target_member.id,
        target_player.id,
        'ACTIVE',
        coalesce(source_team_player.joined_at, now())
      )
      returning * into target_team_player;

      created_target_team_player := true;
      inserted_count := inserted_count + 1;
    end if;
  end if;

  insert into public.person_claim_merges (
    claim_request_id,
    team_id,
    source_person_id,
    target_person_id,
    source_player_id,
    target_player_id,
    source_team_member_id,
    target_team_member_id,
    requested_by_user_id,
    approved_by_user_id
  )
  values (
    claim_request.id,
    claim_request.team_id,
    claim_request.source_person_id,
    claim_request.requester_person_id,
    claim_request.source_player_id,
    target_player.id,
    source_member.id,
    target_member.id,
    claim_request.requester_user_id,
    auth.uid()
  )
  returning * into merge_row;

  perform public.record_person_claim_merge_item(
    merge_row.id,
    'INSERT',
    'person_claim_merges',
    merge_row.id,
    null,
    null,
    to_jsonb(merge_row)
  );

  if created_target_member then
    perform public.record_person_claim_merge_item(
      merge_row.id,
      'INSERT',
      'team_members',
      target_member.id,
      null,
      null,
      to_jsonb(target_member)
    );
  end if;

  if created_target_player then
    perform public.record_person_claim_merge_item(
      merge_row.id,
      'INSERT',
      'players',
      target_player.id,
      null,
      null,
      to_jsonb(target_player)
    );
  end if;

  if created_target_team_player then
    perform public.record_person_claim_merge_item(
      merge_row.id,
      'INSERT',
      'team_players',
      target_team_player.id,
      null,
      null,
      to_jsonb(target_team_player)
    );
  end if;

  if claim_request.source_player_id is not null then
    for row_record in
      select *
      from public.player_modalities
      where player_id = source_player.id
    loop
      if not exists (
        select 1
        from public.player_modalities pm
        where pm.player_id = target_player.id
          and pm.modality = row_record.modality
      ) then
        insert into public.player_modalities (player_id, modality, created_at)
        values (target_player.id, row_record.modality, row_record.created_at);

        inserted_count := inserted_count + 1;
        perform public.record_person_claim_merge_item(
          merge_row.id,
          'INSERT',
          'player_modalities',
          null,
          null,
          null,
          jsonb_build_object('player_id', target_player.id, 'modality', row_record.modality),
          jsonb_build_object('player_id', target_player.id, 'modality', row_record.modality)
        );
      end if;
    end loop;

    for row_record in
      select *
      from public.player_positions
      where player_id = source_player.id
    loop
      if not exists (
        select 1
        from public.player_positions pp
        where pp.player_id = target_player.id
          and pp.modality_position_id = row_record.modality_position_id
      ) then
        insert into public.player_positions (player_id, modality_position_id, created_at)
        values (target_player.id, row_record.modality_position_id, row_record.created_at);

        inserted_count := inserted_count + 1;
        perform public.record_person_claim_merge_item(
          merge_row.id,
          'INSERT',
          'player_positions',
          null,
          null,
          null,
          jsonb_build_object('player_id', target_player.id, 'modality_position_id', row_record.modality_position_id),
          jsonb_build_object('player_id', target_player.id, 'modality_position_id', row_record.modality_position_id)
        );
      end if;
    end loop;

    for row_record in
      select *
      from public.team_squad_players
      where team_player_id = source_team_player.id
        and status = 'ACTIVE'
      order by created_at
      for update
    loop
      if exists (
        select 1
        from public.team_squad_players tsp
        where tsp.team_squad_id = row_record.team_squad_id
          and tsp.team_player_id = target_team_player.id
          and tsp.status = 'ACTIVE'
      ) then
        update public.team_squad_players
        set status = 'INACTIVE',
            left_at = coalesce(left_at, now()),
            updated_at = now()
        where id = row_record.id;

        deactivated_count := deactivated_count + 1;
        perform public.record_person_claim_merge_item(
          merge_row.id,
          'DEACTIVATE',
          'team_squad_players',
          row_record.id,
          'status',
          to_jsonb(row_record),
          jsonb_build_object('status', 'INACTIVE', 'left_at', now())
        );
      else
        update public.team_squad_players
        set team_player_id = target_team_player.id,
            updated_at = now()
        where id = row_record.id;

        moved_count := moved_count + 1;
        perform public.record_person_claim_merge_item(
          merge_row.id,
          'UPDATE',
          'team_squad_players',
          row_record.id,
          'team_player_id',
          to_jsonb(row_record.team_player_id),
          to_jsonb(target_team_player.id)
        );
      end if;
    end loop;

    for row_record in
      select *
      from public.team_squad_player_frame_assignments
      where team_player_id = source_team_player.id
        and status = 'ACTIVE'
      order by created_at
      for update
    loop
      select id into target_assignment_id
      from public.team_squad_player_frame_assignments tspfa
      where tspfa.team_squad_id = row_record.team_squad_id
        and tspfa.team_player_id = target_team_player.id
        and tspfa.frame_type = row_record.frame_type
        and tspfa.status = 'ACTIVE'
      limit 1;

      if target_assignment_id is not null then
        insert into public.team_squad_player_frame_positions (
          team_squad_player_frame_assignment_id,
          modality_position_id
        )
        select target_assignment_id, tspp.modality_position_id
        from public.team_squad_player_frame_positions tspp
        where tspp.team_squad_player_frame_assignment_id = row_record.id
          and not exists (
            select 1
            from public.team_squad_player_frame_positions existing
            where existing.team_squad_player_frame_assignment_id = target_assignment_id
              and existing.modality_position_id = tspp.modality_position_id
          );

        update public.team_squad_player_frame_assignments
        set status = 'INACTIVE',
            left_at = coalesce(left_at, now()),
            updated_at = now()
        where id = row_record.id;

        deactivated_count := deactivated_count + 1;
        perform public.record_person_claim_merge_item(
          merge_row.id,
          'DEACTIVATE',
          'team_squad_player_frame_assignments',
          row_record.id,
          'status',
          to_jsonb(row_record),
          jsonb_build_object('status', 'INACTIVE', 'left_at', now(), 'merged_into_assignment_id', target_assignment_id)
        );
      else
        update public.team_squad_player_frame_assignments
        set team_player_id = target_team_player.id,
            default_jersey_number = case
              when default_jersey_number is not null
                and exists (
                  select 1
                  from public.team_squad_player_frame_assignments conflict_row
                  where conflict_row.team_squad_id = row_record.team_squad_id
                    and conflict_row.frame_type = row_record.frame_type
                    and conflict_row.default_jersey_number = row_record.default_jersey_number
                    and conflict_row.status = 'ACTIVE'
                    and conflict_row.id <> row_record.id
                )
              then null
              else default_jersey_number
            end,
            updated_at = now()
        where id = row_record.id;

        moved_count := moved_count + 1;
        perform public.record_person_claim_merge_item(
          merge_row.id,
          'UPDATE',
          'team_squad_player_frame_assignments',
          row_record.id,
          'team_player_id',
          to_jsonb(row_record),
          jsonb_build_object('team_player_id', target_team_player.id)
        );
      end if;
    end loop;

    update public.team_players
    set status = 'INACTIVE',
        left_at = coalesce(left_at, now()),
        updated_at = now()
    where id = source_team_player.id;

    deactivated_count := deactivated_count + 1;
    perform public.record_person_claim_merge_item(
      merge_row.id,
      'DEACTIVATE',
      'team_players',
      source_team_player.id,
      'status',
      to_jsonb(source_team_player),
      jsonb_build_object('status', 'INACTIVE', 'left_at', now())
    );

    update public.players
    set merge_status = 'MERGED',
        merged_into_player_id = target_player.id,
        merged_at = now(),
        updated_at = now()
    where id = source_player.id;

    perform public.record_person_claim_merge_item(
      merge_row.id,
      'UPDATE',
      'players',
      source_player.id,
      'merge_status',
      to_jsonb(source_player),
      jsonb_build_object('merge_status', 'MERGED', 'merged_into_player_id', target_player.id)
    );
  end if;

  for row_record in
    select *
    from public.team_squad_staff_assignments
    where team_member_id = source_member.id
      and status = 'ACTIVE'
    order by created_at
    for update
  loop
    if exists (
      select 1
      from public.team_squad_staff_assignments tssa
      where tssa.team_squad_id = row_record.team_squad_id
        and tssa.team_member_id = target_member.id
        and tssa.role = row_record.role
        and tssa.status = 'ACTIVE'
    ) then
      update public.team_squad_staff_assignments
      set status = 'INACTIVE',
          ended_at = coalesce(ended_at, now()),
          updated_at = now()
      where id = row_record.id;

      deactivated_count := deactivated_count + 1;
      perform public.record_person_claim_merge_item(
        merge_row.id,
        'DEACTIVATE',
        'team_squad_staff_assignments',
        row_record.id,
        'status',
        to_jsonb(row_record),
        jsonb_build_object('status', 'INACTIVE', 'ended_at', now())
      );
    else
      update public.team_squad_staff_assignments
      set team_member_id = target_member.id,
          updated_at = now()
      where id = row_record.id;

      moved_count := moved_count + 1;
      perform public.record_person_claim_merge_item(
        merge_row.id,
        'UPDATE',
        'team_squad_staff_assignments',
        row_record.id,
        'team_member_id',
        to_jsonb(row_record.team_member_id),
        to_jsonb(target_member.id)
      );
    end if;
  end loop;

  for row_record in
    select *
    from public.team_squad_staff_frame_assignments
    where team_member_id = source_member.id
      and status = 'ACTIVE'
    order by created_at
    for update
  loop
    if exists (
      select 1
      from public.team_squad_staff_frame_assignments tssfa
      where tssfa.team_squad_id = row_record.team_squad_id
        and tssfa.team_member_id = target_member.id
        and tssfa.role = row_record.role
        and tssfa.staff_function = row_record.staff_function
        and tssfa.frame_type = row_record.frame_type
        and tssfa.status = 'ACTIVE'
    ) then
      update public.team_squad_staff_frame_assignments
      set status = 'INACTIVE',
          ended_at = coalesce(ended_at, now()),
          updated_at = now()
      where id = row_record.id;

      deactivated_count := deactivated_count + 1;
      perform public.record_person_claim_merge_item(
        merge_row.id,
        'DEACTIVATE',
        'team_squad_staff_frame_assignments',
        row_record.id,
        'status',
        to_jsonb(row_record),
        jsonb_build_object('status', 'INACTIVE', 'ended_at', now())
      );
    else
      update public.team_squad_staff_frame_assignments
      set team_member_id = target_member.id,
          updated_at = now()
      where id = row_record.id;

      moved_count := moved_count + 1;
      perform public.record_person_claim_merge_item(
        merge_row.id,
        'UPDATE',
        'team_squad_staff_frame_assignments',
        row_record.id,
        'team_member_id',
        to_jsonb(row_record.team_member_id),
        to_jsonb(target_member.id)
      );
    end if;
  end loop;

  update public.team_members
  set membership_status = 'INACTIVE',
      left_at = coalesce(left_at, now()),
      merge_status = 'MERGED',
      merged_into_team_member_id = target_member.id,
      merged_at = now(),
      updated_at = now()
  where id = source_member.id;

  deactivated_count := deactivated_count + 1;
  perform public.record_person_claim_merge_item(
    merge_row.id,
    'DEACTIVATE',
    'team_members',
    source_member.id,
    'merge_status',
    to_jsonb(source_member),
    jsonb_build_object(
      'membership_status', 'INACTIVE',
      'merge_status', 'MERGED',
      'merged_into_team_member_id', target_member.id
    )
  );

  update public.persons
  set merge_status = 'MERGED',
      merged_into_person_id = claim_request.requester_person_id,
      merged_at = now(),
      updated_at = now()
  where id = source_person.id;

  perform public.record_person_claim_merge_item(
    merge_row.id,
    'UPDATE',
    'persons',
    source_person.id,
    'merge_status',
    to_jsonb(source_person),
    jsonb_build_object('merge_status', 'MERGED', 'merged_into_person_id', claim_request.requester_person_id)
  );

  update public.person_claim_requests
  set status = 'APPROVED',
      resolved_at = now(),
      resolved_by_user_id = auth.uid(),
      updated_at = now()
  where id = claim_request.id
  returning * into claim_request;

  update public.notifications n
  set status = case when n.status = 'UNREAD' then 'READ' else n.status end,
      read_at = coalesce(n.read_at, now()),
      updated_at = now()
  from public.person_claim_request_notifications pcrn
  where pcrn.claim_request_id = claim_request.id
    and pcrn.notification_id = n.id
    and n.status <> 'ARCHIVED';

  source_snapshot := coalesce(claim_request.source_snapshot, '{}'::jsonb);
  requester_snapshot := coalesce(claim_request.requester_snapshot, '{}'::jsonb);

  perform public.create_notification(
    claim_request.requester_user_id,
    'TEAM_PERSON_CLAIM_REQUEST_APPROVED',
    'Historico vinculado',
    'Sua solicitacao de historico em ' || coalesce(team_row.name, 'um time') || ' foi aprovada.',
    '/notifications?person_claim_request_id=' || claim_request.id::text,
    jsonb_build_object(
      'team_id', claim_request.team_id,
      'team_name', team_row.name,
      'person_claim_request_id', claim_request.id,
      'person_claim_merge_id', merge_row.id,
      'source_person_id', claim_request.source_person_id,
      'target_person_id', claim_request.requester_person_id,
      'source_player_id', claim_request.source_player_id,
      'target_player_id', target_player.id,
      'source_team_member_id', source_member.id,
      'target_team_member_id', target_member.id,
      'notification_context', 'TEAM_PERSON_CLAIM_REQUEST_APPROVED'
    )
  );

  return jsonb_build_object(
    'claim_request', jsonb_build_object(
      'id', claim_request.id,
      'status', claim_request.status,
      'resolved_at', claim_request.resolved_at,
      'resolved_by_user_id', claim_request.resolved_by_user_id
    ),
    'merge', jsonb_build_object(
      'id', merge_row.id,
      'source_person_id', merge_row.source_person_id,
      'target_person_id', merge_row.target_person_id,
      'source_player_id', merge_row.source_player_id,
      'target_player_id', merge_row.target_player_id,
      'source_team_member_id', merge_row.source_team_member_id,
      'target_team_member_id', merge_row.target_team_member_id
    ),
    'summary', jsonb_build_object(
      'moved_count', moved_count,
      'deactivated_count', deactivated_count,
      'inserted_count', inserted_count
    )
  );
end;
$$;

revoke execute on function public.approve_person_claim_request(uuid)
from public, anon;
grant execute on function public.approve_person_claim_request(uuid)
to authenticated;
