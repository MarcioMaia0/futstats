alter type public.notification_type add value if not exists 'TEAM_PERSON_CLAIM_MERGE_REVERTED';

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
  join_request_row public.team_join_requests%rowtype;
  team_row public.teams%rowtype;
  requester_person public.persons%rowtype;
begin
  result_payload := public.approve_team_join_request_core_20260728_frame_jersey(
    p_request_id,
    p_approved_membership_mode,
    p_payload
  );

  select *
    into join_request_row
  from public.team_join_requests
  where id = p_request_id;

  select *
    into team_row
  from public.teams
  where id = join_request_row.team_id;

  select p.*
    into requester_person
  from public.users u
  join public.persons p on p.id = u.person_id
  where u.id = join_request_row.requester_user_id;

  if join_request_row.status = 'APPROVED' and not exists (
    select 1
    from public.notifications n
    where n.recipient_user_id = join_request_row.requester_user_id
      and n.type = 'TEAM_JOIN_REQUEST_APPROVED'
      and n.payload ->> 'join_request_id' = join_request_row.id::text
      and n.status <> 'ARCHIVED'
  ) then
    perform public.create_notification(
      join_request_row.requester_user_id,
      'TEAM_JOIN_REQUEST_APPROVED',
      'Solicitacao aprovada',
      'Sua solicitacao para entrar em ' || coalesce(team_row.name, 'um time') || ' foi aprovada.',
      '/notifications?join_request_id=' || join_request_row.id::text,
      jsonb_build_object(
        'team_id', join_request_row.team_id,
        'team_name', team_row.name,
        'join_request_id', join_request_row.id,
        'requester_user_id', join_request_row.requester_user_id,
        'requester_display_name', coalesce(requester_person.nickname, requester_person.full_name, 'Solicitante'),
        'approved_membership_mode', join_request_row.approved_membership_mode,
        'responded_at', join_request_row.responded_at,
        'responded_by_user_id', join_request_row.responded_by_user_id,
        'notification_context', 'TEAM_JOIN_REQUEST_APPROVED'
      )
    );
  end if;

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

create or replace function public.revert_person_claim_merge(
  p_merge_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  merge_row public.person_claim_merges%rowtype;
  current_user_id uuid;
  item_record public.person_claim_merge_items%rowtype;
  reverted_items integer := 0;
  skipped_items integer := 0;
  affected_count integer := 0;
  team_row public.teams%rowtype;
  source_person public.persons%rowtype;
begin
  current_user_id := auth.uid();

  if current_user_id is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if p_reason is null or btrim(p_reason) = '' then
    raise exception 'ROLLBACK_REASON_REQUIRED';
  end if;

  select * into merge_row
  from public.person_claim_merges
  where id = p_merge_id
  for update;

  if merge_row.id is null then
    raise exception 'PERSON_CLAIM_MERGE_NOT_FOUND';
  end if;

  if merge_row.status <> 'APPLIED' then
    raise exception 'PERSON_CLAIM_MERGE_NOT_APPLIED';
  end if;

  if not public.is_app_admin(current_user_id) and not exists (
    select 1
    from public.user_team_roles utr
    where utr.user_id = current_user_id
      and utr.team_id = merge_row.team_id
      and utr.role = 'PRESIDENT'
      and utr.revoked_at is null
  ) and not exists (
    select 1
    from public.users u
    join public.team_members tm on tm.person_id = u.person_id
    join public.team_squad_staff_assignments tssa on tssa.team_member_id = tm.id
    join public.team_squads ts on ts.id = tssa.team_squad_id
    where u.id = current_user_id
      and tm.team_id = merge_row.team_id
      and tm.membership_status = 'ACTIVE'
      and ts.team_id = merge_row.team_id
      and ts.status = 'ACTIVE'
      and tssa.role = 'PRESIDENT'
      and tssa.status = 'ACTIVE'
  ) then
    raise exception 'ONLY_TEAM_PRESIDENT_CAN_REVERT_PERSON_CLAIM_MERGE';
  end if;

  for item_record in
    select *
    from public.person_claim_merge_items
    where merge_id = merge_row.id
      and reverted_at is null
      and table_name <> 'person_claim_merges'
    order by
      case
        when operation in ('UPDATE', 'DEACTIVATE') then 1
        when operation = 'DELETE' then 2
        when operation = 'INSERT' then 3
        else 4
      end,
      applied_at desc,
      id desc
    for update
  loop
    affected_count := 0;

    if item_record.operation in ('UPDATE', 'DEACTIVATE') then
      if item_record.old_value is not null and jsonb_typeof(item_record.old_value) = 'object' then
        affected_count := public.person_claim_restore_record_from_json(
          item_record.table_name,
          item_record.record_id,
          item_record.old_value
        );
      else
        affected_count := public.person_claim_restore_column_from_json(
          item_record.table_name,
          item_record.record_id,
          item_record.column_name,
          item_record.old_value
        );
      end if;
    elsif item_record.operation = 'INSERT' then
      affected_count := public.person_claim_delete_record_from_audit(
        item_record.table_name,
        item_record.record_id,
        item_record.record_pk,
        item_record.new_value
      );
    elsif item_record.operation = 'DELETE' then
      affected_count := public.person_claim_insert_record_from_audit(
        item_record.table_name,
        item_record.record_id,
        item_record.old_value
      );
    end if;

    if affected_count > 0 then
      reverted_items := reverted_items + 1;
    else
      skipped_items := skipped_items + 1;
    end if;

    update public.person_claim_merge_items
    set reverted_at = now()
    where id = item_record.id;
  end loop;

  update public.person_claim_merges
  set status = 'REVERTED',
      reverted_at = now(),
      reverted_by_user_id = current_user_id,
      rollback_reason = btrim(p_reason)
  where id = merge_row.id
  returning * into merge_row;

  select *
    into team_row
  from public.teams
  where id = merge_row.team_id;

  select *
    into source_person
  from public.persons
  where id = merge_row.source_person_id;

  if not exists (
    select 1
    from public.notifications n
    where n.recipient_user_id = merge_row.requested_by_user_id
      and n.type = 'TEAM_PERSON_CLAIM_MERGE_REVERTED'
      and n.payload ->> 'person_claim_merge_id' = merge_row.id::text
      and n.status <> 'ARCHIVED'
  ) then
    perform public.create_notification(
      merge_row.requested_by_user_id,
      'TEAM_PERSON_CLAIM_MERGE_REVERTED',
      'Historico desvinculado',
      'A consolidacao de historico com ' || coalesce(source_person.nickname, source_person.full_name, 'uma pessoa') || ' em ' || coalesce(team_row.name, 'um time') || ' foi revertida.',
      '/notifications?person_claim_merge_id=' || merge_row.id::text,
      jsonb_build_object(
        'team_id', merge_row.team_id,
        'team_name', team_row.name,
        'person_claim_request_id', merge_row.claim_request_id,
        'person_claim_merge_id', merge_row.id,
        'source_person_id', merge_row.source_person_id,
        'target_person_id', merge_row.target_person_id,
        'source_person_name', coalesce(source_person.nickname, source_person.full_name),
        'reverted_at', merge_row.reverted_at,
        'reverted_by_user_id', merge_row.reverted_by_user_id,
        'rollback_reason', merge_row.rollback_reason,
        'notification_context', 'TEAM_PERSON_CLAIM_MERGE_REVERTED'
      )
    );
  end if;

  return jsonb_build_object(
    'merge', jsonb_build_object(
      'id', merge_row.id,
      'status', 'REVERTED',
      'reverted_by_user_id', current_user_id
    ),
    'summary', jsonb_build_object(
      'reverted_items', reverted_items,
      'skipped_items', skipped_items
    )
  );
end;
$$;

revoke execute on function public.revert_person_claim_merge(uuid, text)
from public, anon;

grant execute on function public.revert_person_claim_merge(uuid, text)
to authenticated;

insert into public.notifications (
  recipient_user_id,
  type,
  title,
  body,
  action_url,
  payload
)
select
  tjr.requester_user_id,
  'TEAM_JOIN_REQUEST_APPROVED',
  'Solicitacao aprovada',
  'Sua solicitacao para entrar em ' || coalesce(t.name, 'um time') || ' foi aprovada.',
  '/notifications?join_request_id=' || tjr.id::text,
  jsonb_build_object(
    'team_id', tjr.team_id,
    'team_name', t.name,
    'join_request_id', tjr.id,
    'requester_user_id', tjr.requester_user_id,
    'requester_display_name', coalesce(p.nickname, p.full_name, 'Solicitante'),
    'approved_membership_mode', tjr.approved_membership_mode,
    'responded_at', tjr.responded_at,
    'responded_by_user_id', tjr.responded_by_user_id,
    'notification_context', 'TEAM_JOIN_REQUEST_APPROVED'
  )
from public.team_join_requests tjr
join public.teams t on t.id = tjr.team_id
join public.users u on u.id = tjr.requester_user_id
join public.persons p on p.id = u.person_id
where tjr.status = 'APPROVED'
  and not exists (
    select 1
    from public.notifications n
    where n.recipient_user_id = tjr.requester_user_id
      and n.type = 'TEAM_JOIN_REQUEST_APPROVED'
      and n.payload ->> 'join_request_id' = tjr.id::text
      and n.status <> 'ARCHIVED'
  );

insert into public.notifications (
  recipient_user_id,
  type,
  title,
  body,
  action_url,
  payload
)
select
  pcm.requested_by_user_id,
  'TEAM_PERSON_CLAIM_MERGE_REVERTED',
  'Historico desvinculado',
  'A consolidacao de historico com ' || coalesce(p.nickname, p.full_name, 'uma pessoa') || ' em ' || coalesce(t.name, 'um time') || ' foi revertida.',
  '/notifications?person_claim_merge_id=' || pcm.id::text,
  jsonb_build_object(
    'team_id', pcm.team_id,
    'team_name', t.name,
    'person_claim_request_id', pcm.claim_request_id,
    'person_claim_merge_id', pcm.id,
    'source_person_id', pcm.source_person_id,
    'target_person_id', pcm.target_person_id,
    'source_person_name', coalesce(p.nickname, p.full_name),
    'reverted_at', pcm.reverted_at,
    'reverted_by_user_id', pcm.reverted_by_user_id,
    'rollback_reason', pcm.rollback_reason,
    'notification_context', 'TEAM_PERSON_CLAIM_MERGE_REVERTED'
  )
from public.person_claim_merges pcm
join public.teams t on t.id = pcm.team_id
join public.persons p on p.id = pcm.source_person_id
where pcm.status = 'REVERTED'
  and not exists (
    select 1
    from public.notifications n
    where n.recipient_user_id = pcm.requested_by_user_id
      and n.type = 'TEAM_PERSON_CLAIM_MERGE_REVERTED'
      and n.payload ->> 'person_claim_merge_id' = pcm.id::text
      and n.status <> 'ARCHIVED'
  );
