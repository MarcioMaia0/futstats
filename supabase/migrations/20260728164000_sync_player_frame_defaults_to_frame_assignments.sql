create or replace function public.sync_team_player_frame_default_to_assignments()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  active_team_player_id uuid;
begin
  if new.default_frame_type not in ('FIRST_FRAME', 'SECOND_FRAME') then
    return new;
  end if;

  for active_team_player_id in
    select tp.id
    from public.team_players tp
    join public.team_members tm on tm.id = tp.team_member_id
    where tp.player_id = new.player_id
      and tp.status = 'ACTIVE'
      and tm.team_id = new.team_id
      and tm.membership_status = 'ACTIVE'
  loop
    insert into public.team_squad_player_frame_assignments (
      team_squad_id,
      team_player_id,
      frame_type,
      status,
      joined_at,
      created_by_user_id
    )
    select
      tsp.team_squad_id,
      active_team_player_id,
      new.default_frame_type,
      'ACTIVE',
      now(),
      new.created_by_user_id
    from public.team_squad_players tsp
    join public.team_squads ts on ts.id = tsp.team_squad_id
    where tsp.team_player_id = active_team_player_id
      and tsp.status = 'ACTIVE'
      and ts.team_id = new.team_id
      and ts.modality = new.modality
      and ts.status = 'ACTIVE'
      and not exists (
        select 1
        from public.team_squad_player_frame_assignments tspfa
        where tspfa.team_squad_id = tsp.team_squad_id
          and tspfa.team_player_id = active_team_player_id
          and tspfa.frame_type = new.default_frame_type
          and tspfa.status = 'ACTIVE'
      );
  end loop;

  return new;
end;
$$;

drop trigger if exists trg_team_player_frame_defaults_sync_assignments
on public.team_player_frame_defaults;

create trigger trg_team_player_frame_defaults_sync_assignments
after insert or update of default_frame_type
on public.team_player_frame_defaults
for each row
execute function public.sync_team_player_frame_default_to_assignments();

insert into public.team_squad_player_frame_assignments (
  team_squad_id,
  team_player_id,
  frame_type,
  status,
  joined_at,
  created_by_user_id
)
select
  tsp.team_squad_id,
  tp.id,
  tpfd.default_frame_type,
  'ACTIVE',
  coalesce(tsp.joined_at, now()),
  tpfd.created_by_user_id
from public.team_player_frame_defaults tpfd
join public.team_players tp on tp.player_id = tpfd.player_id
join public.team_members tm on tm.id = tp.team_member_id
join public.team_squad_players tsp on tsp.team_player_id = tp.id
join public.team_squads ts on ts.id = tsp.team_squad_id
where tp.status = 'ACTIVE'
  and tm.team_id = tpfd.team_id
  and tm.membership_status = 'ACTIVE'
  and tsp.status = 'ACTIVE'
  and ts.team_id = tpfd.team_id
  and ts.modality = tpfd.modality
  and ts.status = 'ACTIVE'
  and tpfd.default_frame_type in ('FIRST_FRAME', 'SECOND_FRAME')
  and not exists (
    select 1
    from public.team_squad_player_frame_assignments tspfa
    where tspfa.team_squad_id = tsp.team_squad_id
      and tspfa.team_player_id = tp.id
      and tspfa.frame_type = tpfd.default_frame_type
      and tspfa.status = 'ACTIVE'
  );
