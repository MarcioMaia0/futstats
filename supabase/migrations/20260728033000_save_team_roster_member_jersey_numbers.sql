alter function public.save_team_roster_member_config(uuid, jsonb)
rename to save_team_roster_member_config_core_20260728;

revoke execute on function public.save_team_roster_member_config_core_20260728(uuid, jsonb)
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
  team_member_row public.team_members%rowtype;
  team_player_row public.team_players%rowtype;
  jersey_entry record;
  jersey_squad_id uuid;
  jersey_number_text text;
  jersey_number smallint;
begin
  result_payload := public.save_team_roster_member_config_core_20260728(p_team_member_id, p_payload);

  if jsonb_typeof(p_payload -> 'jersey_numbers_by_squad_id') = 'object' then
    select * into team_member_row
    from public.team_members
    where id = p_team_member_id;

    select * into team_player_row
    from public.team_players
    where team_member_id = team_member_row.id
      and status = 'ACTIVE'
    order by created_at
    limit 1;

    if team_player_row.id is not null then
      for jersey_entry in
        select key, value
        from jsonb_each(p_payload -> 'jersey_numbers_by_squad_id')
      loop
        jersey_squad_id := jersey_entry.key::uuid;
        jersey_number_text := nullif(btrim(coalesce(jersey_entry.value #>> '{}', '')), '');
        jersey_number := null;

        if jersey_entry.value <> 'null'::jsonb and jersey_number_text is not null then
          if jersey_number_text !~ '^[0-9]+$' then
            raise exception 'TEAM_SQUAD_PLAYER_JERSEY_NUMBER_INVALID'
              using errcode = '23514';
          end if;

          jersey_number := jersey_number_text::smallint;

          if jersey_number <= 0 or jersey_number > 999 then
            raise exception 'TEAM_SQUAD_PLAYER_JERSEY_NUMBER_INVALID'
              using errcode = '23514';
          end if;
        end if;

        if not exists (
          select 1
          from public.team_squad_players tsp
          join public.team_squads ts on ts.id = tsp.team_squad_id
          where tsp.team_player_id = team_player_row.id
            and tsp.team_squad_id = jersey_squad_id
            and tsp.status = 'ACTIVE'
            and ts.team_id = team_member_row.team_id
            and ts.status = 'ACTIVE'
        ) then
          raise exception 'TEAM_SQUAD_PLAYER_JERSEY_SQUAD_INVALID'
            using errcode = '23514';
        end if;

        update public.team_squad_players
        set default_jersey_number = jersey_number,
            updated_at = now()
        where team_player_id = team_player_row.id
          and team_squad_id = jersey_squad_id
          and status = 'ACTIVE';
      end loop;
    end if;
  end if;

  return result_payload;
end;
$$;

revoke execute on function public.save_team_roster_member_config(uuid, jsonb)
from public, anon;

grant execute on function public.save_team_roster_member_config(uuid, jsonb)
to authenticated;
