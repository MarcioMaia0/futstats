create or replace function public.get_team_join_request_queue(
  p_team_id uuid,
  p_status public.team_join_request_status default 'PENDING'
)
returns jsonb
language plpgsql
security definer
set search_path = public
stable
as $$
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if not public.is_team_manager(p_team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED';
  end if;

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', jr.id,
        'team_id', jr.team_id,
        'requester_user_id', jr.requester_user_id,
        'status', jr.status,
        'source_context', jr.source_context,
        'requested_at', jr.requested_at,
        'responded_at', jr.responded_at,
        'responded_by_user_id', jr.responded_by_user_id,
        'approved_membership_mode', jr.approved_membership_mode,
        'rejection_reason', jr.rejection_reason,
        'requester', jsonb_build_object(
          'person_id', requester_user.person_id,
          'display_name', coalesce(nullif(btrim(coalesce(requester_user.display_name, '')), ''), requester_person.nickname),
          'full_name', requester_person.full_name,
          'nickname', requester_person.nickname,
          'avatar_url', requester_user.avatar_url,
          'gender', requester_person.gender,
          'has_player', exists (
            select 1 from public.players pl where pl.person_id = requester_user.person_id
          )
        ),
        'responder', case
          when responder_user.id is null then null
          else jsonb_build_object(
            'user_id', responder_user.id,
            'display_name', coalesce(nullif(btrim(coalesce(responder_user.display_name, '')), ''), responder_person.nickname),
            'full_name', responder_person.full_name,
            'nickname', responder_person.nickname
          )
        end
      )
      order by jr.requested_at desc
    )
    from public.team_join_requests jr
    join public.users requester_user on requester_user.id = jr.requester_user_id
    join public.persons requester_person on requester_person.id = requester_user.person_id
    left join public.users responder_user on responder_user.id = jr.responded_by_user_id
    left join public.persons responder_person on responder_person.id = responder_user.person_id
    where jr.team_id = p_team_id
      and jr.status = p_status
  ), '[]'::jsonb);
end;
$$;

revoke execute on function public.get_team_join_request_queue(uuid, public.team_join_request_status) from public, anon;
grant execute on function public.get_team_join_request_queue(uuid, public.team_join_request_status) to authenticated;
