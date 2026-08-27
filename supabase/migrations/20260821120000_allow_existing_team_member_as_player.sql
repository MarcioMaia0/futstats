alter function public.save_team_roster_member_config(uuid, jsonb)
rename to save_team_roster_member_config_core_20260821_existing_member_player;

revoke execute on function public.save_team_roster_member_config_core_20260821_existing_member_player(uuid, jsonb)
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
  add_as_player_value boolean := coalesce((p_payload ->> 'add_as_player')::boolean, false);
  dominant_foot_value text := nullif(btrim(coalesce(p_payload ->> 'dominant_foot', '')), '');
  result_payload jsonb;
  team_member_row public.team_members%rowtype;
  person_row public.persons%rowtype;
  player_row public.players%rowtype;
  team_player_row public.team_players%rowtype;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  select * into team_member_row
  from public.team_members
  where id = p_team_member_id;

  if not found then
    raise exception 'TEAM_MEMBER_NOT_FOUND'
      using errcode = '23514';
  end if;

  if not public.is_team_manager(team_member_row.team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED'
      using errcode = '42501';
  end if;

  if add_as_player_value then
    select * into person_row
    from public.persons
    where id = team_member_row.person_id;

    if not found then
      raise exception 'PERSON_NOT_FOUND'
        using errcode = '23514';
    end if;

    insert into public.players (
      person_id,
      dominant_foot
    )
    values (
      person_row.id,
      case dominant_foot_value
        when 'RIGHT' then 'RIGHT'::public.dominant_foot
        when 'LEFT' then 'LEFT'::public.dominant_foot
        when 'BOTH' then 'AMBIDEXTROUS'::public.dominant_foot
        when 'AMBIDEXTROUS' then 'AMBIDEXTROUS'::public.dominant_foot
        else null
      end
    )
    on conflict (person_id)
    do update set person_id = excluded.person_id
    returning * into player_row;

    select * into team_player_row
    from public.team_players
    where team_member_id = team_member_row.id
      and status = 'ACTIVE'
    order by created_at
    limit 1;

    if team_player_row.id is null then
      insert into public.team_players (
        team_member_id,
        player_id,
        status,
        joined_at
      )
      values (
        team_member_row.id,
        player_row.id,
        'ACTIVE',
        now()
      )
      returning * into team_player_row;
    end if;
  end if;

  result_payload := public.save_team_roster_member_config_core_20260821_existing_member_player(p_team_member_id, p_payload);

  return result_payload;
end;
$$;

revoke execute on function public.save_team_roster_member_config(uuid, jsonb)
from public, anon;

grant execute on function public.save_team_roster_member_config(uuid, jsonb)
to authenticated;
