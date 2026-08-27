do $$
declare
  fn text;
  patched_fn text;
begin
  select pg_get_functiondef('public.approve_person_claim_request(uuid)'::regprocedure)
  into fn;

  patched_fn := replace(
    fn,
    $old$
  source_snapshot := jsonb_build_object(
    'person_id', source_person.id,
    'display_name', coalesce(source_person.nickname, source_person.full_name),
    'full_name', source_person.full_name,
    'nickname', source_person.nickname
  );

  requester_snapshot := jsonb_build_object(
    'person_id', target_person.id,
    'display_name', coalesce(target_person.nickname, target_person.full_name),
    'full_name', target_person.full_name,
    'nickname', target_person.nickname
  );

  insert into public.notifications (
    user_id,
    team_id,
    notification_type,
    title,
    body,
    action_url,
    metadata,
    read_at
  )
  values (
    claim_request.requester_user_id,
    claim_request.team_id,
    'PERSON_CLAIM_RESOLVED',
    'Consolidacao aprovada',
    'Sua solicitacao de consolidacao de historico com ' || coalesce(source_person.nickname, source_person.full_name, 'uma pessoa') || ' foi aprovada.',
    '/profile/requests?person_claim_request_id=' || claim_request.id::text,
    jsonb_build_object(
      'person_claim_request_id', claim_request.id,
      'status', claim_request.status,
      'source_person', source_snapshot,
      'requester_person', requester_snapshot,
      'resolved_by_user_id', auth.uid()
    ),
    null
  );

  update public.notifications n
  set read_at = coalesce(n.read_at, now()),
      metadata = coalesce(n.metadata, '{}'::jsonb) || jsonb_build_object(
        'person_claim_request_status', claim_request.status,
        'person_claim_request_resolved_at', claim_request.resolved_at,
        'person_claim_request_resolved_by_user_id', claim_request.resolved_by_user_id
      )
  where exists (
    select 1
    from public.person_claim_request_notifications pcrn
    where pcrn.claim_request_id = claim_request.id
      and pcrn.notification_id = n.id
  );

$old$,
    $new$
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
      'source_person', source_snapshot,
      'requester_person', requester_snapshot,
      'resolved_by_user_id', auth.uid(),
      'notification_context', 'TEAM_PERSON_CLAIM_REQUEST_APPROVED'
    )
  );

  update public.notifications n
  set status = case when n.status = 'UNREAD' then 'READ' else n.status end,
      read_at = coalesce(n.read_at, now()),
      payload = coalesce(n.payload, '{}'::jsonb) || jsonb_build_object(
        'person_claim_request_status', claim_request.status,
        'person_claim_request_resolved_at', claim_request.resolved_at,
        'person_claim_request_resolved_by_user_id', claim_request.resolved_by_user_id
      ),
      updated_at = now()
  from public.person_claim_request_notifications pcrn
  where pcrn.claim_request_id = claim_request.id
    and pcrn.notification_id = n.id
    and n.status <> 'ARCHIVED';

$new$
  );

  if patched_fn = fn then
    raise exception 'APPROVE_PERSON_CLAIM_NOTIFICATION_BLOCK_NOT_FOUND';
  end if;

  execute patched_fn;
end;
$$;
