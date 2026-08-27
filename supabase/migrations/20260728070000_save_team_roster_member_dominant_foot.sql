alter function public.save_team_roster_member_config(uuid, jsonb)
rename to save_team_roster_member_config_core_20260728_operational_identity;

revoke execute on function public.save_team_roster_member_config_core_20260728_operational_identity(uuid, jsonb)
from public, anon, authenticated;

create or replace function public.save_team_roster_member_config(
  p_team_member_id uuid,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  result_payload jsonb;
  dominant_foot_value text := nullif(btrim(coalesce(p_payload ->> 'dominant_foot', '')), '');
begin
  result_payload := public.save_team_roster_member_config_core_20260728_operational_identity(p_team_member_id, p_payload);

  if p_payload ? 'dominant_foot' then
    update public.players p
    set dominant_foot = case dominant_foot_value
        when 'RIGHT' then 'RIGHT'::public.dominant_foot
        when 'LEFT' then 'LEFT'::public.dominant_foot
        when 'BOTH' then 'AMBIDEXTROUS'::public.dominant_foot
        when 'AMBIDEXTROUS' then 'AMBIDEXTROUS'::public.dominant_foot
        else null
      end,
      updated_at = now()
    from public.team_players tp
    where tp.player_id = p.id
      and tp.team_member_id = p_team_member_id
      and tp.status = 'ACTIVE';
  end if;

  return result_payload;
end;
$$;

revoke execute on function public.save_team_roster_member_config(uuid, jsonb)
from public, anon;

grant execute on function public.save_team_roster_member_config(uuid, jsonb)
to authenticated;

