create or replace function public.ensure_app_admin_person_claim_recipient(
  p_claim_request_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid;
begin
  current_user_id := auth.uid();

  if current_user_id is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if not public.is_app_admin(current_user_id) then
    return;
  end if;

  insert into public.person_claim_request_notifications (
    claim_request_id,
    recipient_user_id,
    recipient_role
  )
  select pcr.id,
         current_user_id,
         'PRESIDENT'::public.team_role
  from public.person_claim_requests pcr
  where pcr.id = p_claim_request_id
  on conflict (claim_request_id, recipient_user_id) do nothing;
end;
$$;

do $$
begin
  if to_regprocedure('public.approve_person_claim_request_impl(uuid)') is null
     and to_regprocedure('public.approve_person_claim_request(uuid)') is not null then
    execute 'alter function public.approve_person_claim_request(uuid) rename to approve_person_claim_request_impl';
  end if;

  if to_regprocedure('public.reject_person_claim_request_impl(uuid, text)') is null
     and to_regprocedure('public.reject_person_claim_request(uuid, text)') is not null then
    execute 'alter function public.reject_person_claim_request(uuid, text) rename to reject_person_claim_request_impl';
  end if;
end;
$$;

do $$
begin
  if to_regprocedure('public.approve_person_claim_request_impl(uuid)') is not null then
    execute 'revoke execute on function public.approve_person_claim_request_impl(uuid) from public, anon, authenticated';
  end if;

  if to_regprocedure('public.reject_person_claim_request_impl(uuid, text)') is not null then
    execute 'revoke execute on function public.reject_person_claim_request_impl(uuid, text) from public, anon, authenticated';
  end if;
end;
$$;

create or replace function public.approve_person_claim_request(
  p_claim_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.ensure_app_admin_person_claim_recipient(p_claim_request_id);
  return public.approve_person_claim_request_impl(p_claim_request_id);
end;
$$;

create or replace function public.reject_person_claim_request(
  p_claim_request_id uuid,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.ensure_app_admin_person_claim_recipient(p_claim_request_id);
  return public.reject_person_claim_request_impl(p_claim_request_id, p_reason);
end;
$$;

create or replace function public.get_received_person_claim_requests(
  p_status public.person_claim_request_status default null
)
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  with visible_claims as (
    select pcr.id,
           pcr.team_id,
           pcr.requester_user_id,
           pcr.requester_person_id,
           pcr.source_person_id,
           pcr.source_player_id,
           pcr.source_team_member_id,
           pcr.source_team_player_id,
           pcr.claim_mode,
           pcr.status,
           pcr.requested_at,
           pcr.cancelled_at,
           pcr.cancelled_by_user_id,
           pcr.resolved_at,
           pcr.resolved_by_user_id,
           pcr.rejection_reason,
           pcr.requester_snapshot,
           pcr.source_snapshot,
           pcr.created_at,
           pcr.updated_at,
           pcrn.notification_id,
           pcrn.recipient_role
    from public.person_claim_request_notifications pcrn
    join public.person_claim_requests pcr on pcr.id = pcrn.claim_request_id
    where pcrn.recipient_user_id = auth.uid()

    union all

    select pcr.id,
           pcr.team_id,
           pcr.requester_user_id,
           pcr.requester_person_id,
           pcr.source_person_id,
           pcr.source_player_id,
           pcr.source_team_member_id,
           pcr.source_team_player_id,
           pcr.claim_mode,
           pcr.status,
           pcr.requested_at,
           pcr.cancelled_at,
           pcr.cancelled_by_user_id,
           pcr.resolved_at,
           pcr.resolved_by_user_id,
           pcr.rejection_reason,
           pcr.requester_snapshot,
           pcr.source_snapshot,
           pcr.created_at,
           pcr.updated_at,
           null::uuid as notification_id,
           null::public.team_role as recipient_role
    from public.person_claim_requests pcr
    where public.is_app_admin(auth.uid())
      and not exists (
        select 1
        from public.person_claim_request_notifications pcrn
        where pcrn.claim_request_id = pcr.id
          and pcrn.recipient_user_id = auth.uid()
      )
  )
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', vc.id,
      'team_id', vc.team_id,
      'team_name', t.name,
      'status', vc.status,
      'claim_mode', vc.claim_mode,
      'requested_at', vc.requested_at,
      'cancelled_at', vc.cancelled_at,
      'resolved_at', vc.resolved_at,
      'resolved_by_user_id', vc.resolved_by_user_id,
      'rejection_reason', vc.rejection_reason,
      'requester_snapshot', vc.requester_snapshot,
      'source_snapshot', vc.source_snapshot,
      'notification_id', vc.notification_id,
      'recipient_role', vc.recipient_role
    )
    order by vc.requested_at desc
  ), '[]'::jsonb)
  from visible_claims vc
  join public.teams t on t.id = vc.team_id
  where p_status is null or vc.status = p_status;
$$;

create or replace function public.get_person_claim_request_detail(
  p_claim_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  can_read boolean;
  result_payload jsonb;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select exists (
    select 1
    from public.person_claim_requests pcr
    where pcr.id = p_claim_request_id
      and (
        public.is_app_admin(auth.uid())
        or pcr.requester_user_id = auth.uid()
        or exists (
          select 1
          from public.person_claim_request_notifications pcrn
          where pcrn.claim_request_id = pcr.id
            and pcrn.recipient_user_id = auth.uid()
        )
      )
  ) into can_read;

  if not can_read then
    raise exception 'PERSON_CLAIM_REQUEST_NOT_FOUND';
  end if;

  select jsonb_build_object(
    'id', pcr.id,
    'team_id', pcr.team_id,
    'team_name', t.name,
    'status', pcr.status,
    'claim_mode', pcr.claim_mode,
    'requested_at', pcr.requested_at,
    'cancelled_at', pcr.cancelled_at,
    'cancelled_by_user_id', pcr.cancelled_by_user_id,
    'resolved_at', pcr.resolved_at,
    'resolved_by_user_id', pcr.resolved_by_user_id,
    'rejection_reason', pcr.rejection_reason,
    'requester_snapshot', pcr.requester_snapshot,
    'source_snapshot', pcr.source_snapshot,
    'source_person_id', pcr.source_person_id,
    'source_player_id', pcr.source_player_id,
    'source_team_member_id', pcr.source_team_member_id,
    'source_team_player_id', pcr.source_team_player_id,
    'can_cancel', pcr.status = 'PENDING' and pcr.requester_user_id = auth.uid(),
    'can_reject', pcr.status = 'PENDING' and (
      public.is_app_admin(auth.uid())
      or exists (
        select 1
        from public.person_claim_request_notifications pcrn
        where pcrn.claim_request_id = pcr.id
          and pcrn.recipient_user_id = auth.uid()
      )
    )
  ) into result_payload
  from public.person_claim_requests pcr
  join public.teams t on t.id = pcr.team_id
  where pcr.id = p_claim_request_id;

  return result_payload;
end;
$$;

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
    order by applied_at desc, id desc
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
  where id = merge_row.id;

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

revoke execute on function public.ensure_app_admin_person_claim_recipient(uuid)
from public, anon, authenticated;

revoke execute on function public.approve_person_claim_request(uuid)
from public, anon;
grant execute on function public.approve_person_claim_request(uuid)
to authenticated;

revoke execute on function public.reject_person_claim_request(uuid, text)
from public, anon;
grant execute on function public.reject_person_claim_request(uuid, text)
to authenticated;

revoke execute on function public.get_received_person_claim_requests(public.person_claim_request_status)
from public, anon;
grant execute on function public.get_received_person_claim_requests(public.person_claim_request_status)
to authenticated;

revoke execute on function public.get_person_claim_request_detail(uuid)
from public, anon;
grant execute on function public.get_person_claim_request_detail(uuid)
to authenticated;

revoke execute on function public.revert_person_claim_merge(uuid, text)
from public, anon;
grant execute on function public.revert_person_claim_merge(uuid, text)
to authenticated;
