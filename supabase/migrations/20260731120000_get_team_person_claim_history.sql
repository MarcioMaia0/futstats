create or replace function public.can_manage_team_history_consolidations(
  p_team_id uuid,
  p_user_id uuid default auth.uid()
)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(public.is_app_admin(p_user_id), false)
    or exists (
      select 1
      from public.user_team_roles utr
      where utr.user_id = p_user_id
        and utr.team_id = p_team_id
        and utr.role = 'PRESIDENT'
        and utr.revoked_at is null
    )
    or exists (
      select 1
      from public.users u
      join public.team_members tm on tm.person_id = u.person_id
      join public.team_squad_staff_assignments tssa on tssa.team_member_id = tm.id
      join public.team_squads ts on ts.id = tssa.team_squad_id
      where u.id = p_user_id
        and tm.team_id = p_team_id
        and tm.membership_status = 'ACTIVE'
        and ts.team_id = p_team_id
        and ts.status = 'ACTIVE'
        and tssa.role = 'PRESIDENT'
        and tssa.status = 'ACTIVE'
    );
$$;

revoke execute on function public.can_manage_team_history_consolidations(uuid, uuid)
from public, anon;
grant execute on function public.can_manage_team_history_consolidations(uuid, uuid)
to authenticated;

create or replace function public.get_team_person_claim_history(
  p_team_id uuid
)
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  with authorized as (
    select public.can_manage_team_history_consolidations(p_team_id, auth.uid()) as can_read
  ),
  requests as (
    select pcr.id,
           pcr.team_id,
           pcr.claim_mode,
           pcr.status,
           pcr.requested_at,
           pcr.cancelled_at,
           pcr.resolved_at,
           pcr.rejection_reason,
           pcr.requester_snapshot,
           pcr.source_snapshot,
           pcr.resolved_by_user_id,
           pcr.cancelled_by_user_id,
           pcm.id as merge_id,
           pcm.status as merge_status,
           pcm.applied_at,
           pcm.reverted_at,
           pcm.rollback_reason,
           resolver.display_name as resolved_by_name,
           canceller.display_name as cancelled_by_name,
           reverter.display_name as reverted_by_name,
           coalesce(item_counts.total_items, 0) as merge_item_count
    from public.person_claim_requests pcr
    left join public.person_claim_merges pcm on pcm.claim_request_id = pcr.id
    left join public.users resolver on resolver.id = pcr.resolved_by_user_id
    left join public.users canceller on canceller.id = pcr.cancelled_by_user_id
    left join public.users reverter on reverter.id = pcm.reverted_by_user_id
    left join lateral (
      select count(*)::integer as total_items
      from public.person_claim_merge_items pcmi
      where pcmi.merge_id = pcm.id
    ) item_counts on true
    where pcr.team_id = p_team_id
      and (select can_read from authorized)
  )
  select case
    when not authorized.can_read then
      jsonb_build_object('items', '[]'::jsonb, 'can_manage', false)
    else
      jsonb_build_object(
        'can_manage', true,
        'items',
        coalesce(
          jsonb_agg(
            jsonb_build_object(
              'id', requests.id,
              'team_id', requests.team_id,
              'claim_mode', requests.claim_mode,
              'status', requests.status,
              'requested_at', requests.requested_at,
              'cancelled_at', requests.cancelled_at,
              'resolved_at', requests.resolved_at,
              'rejection_reason', requests.rejection_reason,
              'requester_snapshot', requests.requester_snapshot,
              'source_snapshot', requests.source_snapshot,
              'resolved_by_name', requests.resolved_by_name,
              'cancelled_by_name', requests.cancelled_by_name,
              'merge_id', requests.merge_id,
              'merge_status', requests.merge_status,
              'applied_at', requests.applied_at,
              'reverted_at', requests.reverted_at,
              'reverted_by_name', requests.reverted_by_name,
              'rollback_reason', requests.rollback_reason,
              'merge_item_count', requests.merge_item_count
            )
            order by coalesce(requests.resolved_at, requests.cancelled_at, requests.requested_at) desc
          ) filter (where requests.id is not null),
          '[]'::jsonb
        )
      )
  end
  from authorized
  left join requests on true
  group by authorized.can_read;
$$;

revoke execute on function public.get_team_person_claim_history(uuid)
from public, anon;
grant execute on function public.get_team_person_claim_history(uuid)
to authenticated;
