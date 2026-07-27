create or replace function public.approve_team_join_request(
  p_request_id uuid,
  p_approved_membership_mode public.approved_membership_mode
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  return public.approve_team_join_request(
    p_request_id,
    p_approved_membership_mode,
    '{}'::jsonb
  );
end;
$$;

revoke execute on function public.approve_team_join_request(uuid, public.approved_membership_mode)
  from public, anon;

grant execute on function public.approve_team_join_request(uuid, public.approved_membership_mode)
  to authenticated;
