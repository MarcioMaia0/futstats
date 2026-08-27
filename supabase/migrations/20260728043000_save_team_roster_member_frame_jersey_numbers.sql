alter table public.team_squad_player_frame_assignments
add column if not exists default_jersey_number smallint;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'ck_team_squad_player_frame_assignments_default_jersey_number_positive'
      and conrelid = 'public.team_squad_player_frame_assignments'::regclass
  ) then
    alter table public.team_squad_player_frame_assignments
    add constraint ck_team_squad_player_frame_assignments_default_jersey_number_positive
    check (default_jersey_number is null or default_jersey_number > 0);
  end if;
end;
$$;

update public.team_squad_player_frame_assignments tspfa
set default_jersey_number = tsp.default_jersey_number,
    updated_at = now()
from public.team_squad_players tsp
where tsp.team_squad_id = tspfa.team_squad_id
  and tsp.team_player_id = tspfa.team_player_id
  and tsp.status = 'ACTIVE'
  and tsp.default_jersey_number is not null
  and tspfa.default_jersey_number is null;

alter function public.save_team_roster_member_config(uuid, jsonb)
rename to save_team_roster_member_config_core_20260728_squad_jersey;

revoke execute on function public.save_team_roster_member_config_core_20260728_squad_jersey(uuid, jsonb)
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
  jersey_squad_entry record;
  jersey_frame_entry record;
  jersey_squad_id uuid;
  jersey_frame_type text;
  jersey_number_text text;
  jersey_number smallint;
begin
  result_payload := public.save_team_roster_member_config_core_20260728_squad_jersey(p_team_member_id, p_payload);

  if jsonb_typeof(p_payload -> 'jersey_numbers_by_squad_frame') = 'object' then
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
      for jersey_squad_entry in
        select key, value
        from jsonb_each(p_payload -> 'jersey_numbers_by_squad_frame')
      loop
        jersey_squad_id := jersey_squad_entry.key::uuid;

        if jsonb_typeof(jersey_squad_entry.value) <> 'object' then
          raise exception 'TEAM_SQUAD_PLAYER_FRAME_JERSEY_PAYLOAD_INVALID'
            using errcode = '23514';
        end if;

        for jersey_frame_entry in
          select key, value
          from jsonb_each(jersey_squad_entry.value)
        loop
          jersey_frame_type := nullif(btrim(coalesce(jersey_frame_entry.key, '')), '');
          jersey_number_text := nullif(btrim(coalesce(jersey_frame_entry.value #>> '{}', '')), '');
          jersey_number := null;

          if jersey_frame_type not in ('FIRST_FRAME', 'SECOND_FRAME') then
            raise exception 'TEAM_SQUAD_PLAYER_FRAME_JERSEY_FRAME_INVALID'
              using errcode = '23514';
          end if;

          if jersey_frame_entry.value <> 'null'::jsonb and jersey_number_text is not null then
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
            from public.team_squad_player_frame_assignments tspfa
            join public.team_squads ts on ts.id = tspfa.team_squad_id
            where tspfa.team_player_id = team_player_row.id
              and tspfa.team_squad_id = jersey_squad_id
              and tspfa.frame_type = jersey_frame_type::public.default_frame_type
              and tspfa.status = 'ACTIVE'
              and ts.team_id = team_member_row.team_id
              and ts.status = 'ACTIVE'
          ) then
            raise exception 'TEAM_SQUAD_PLAYER_FRAME_JERSEY_ASSIGNMENT_INVALID'
              using errcode = '23514';
          end if;

          update public.team_squad_player_frame_assignments
          set default_jersey_number = jersey_number,
              updated_at = now()
          where team_player_id = team_player_row.id
            and team_squad_id = jersey_squad_id
            and frame_type = jersey_frame_type::public.default_frame_type
            and status = 'ACTIVE';
        end loop;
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
