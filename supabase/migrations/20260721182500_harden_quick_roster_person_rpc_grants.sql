revoke execute on function public.create_team_roster_quick_person(uuid, jsonb)
  from public, anon;

grant execute on function public.create_team_roster_quick_person(uuid, jsonb)
  to authenticated;
