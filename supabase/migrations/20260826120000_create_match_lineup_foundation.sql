-- Match lineup foundation.
-- Creates the factual lineup tables used after pre-match selection.

do $$
begin
  if not exists (select 1 from pg_type where typname = 'staff_role') then
    create type public.staff_role as enum ('HEAD_COACH');
  end if;
end;
$$;

create table if not exists public.match_players (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on update cascade on delete restrict,
  team_id uuid not null references public.teams(id) on update cascade on delete restrict,
  team_member_id uuid references public.team_members(id) on update cascade on delete set null,
  player_id uuid not null references public.players(id) on update cascade on delete restrict,
  shirt_number integer not null,
  is_starter boolean not null default false,
  is_goalkeeper boolean not null default false,
  is_team_player boolean not null default true,
  initial_court_x numeric(6, 3),
  initial_court_y numeric(6, 3),
  removed_at timestamptz,
  removed_by_user_id uuid references public.users(id) on update cascade on delete set null,
  removal_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ck_match_players_shirt_number_positive check (shirt_number > 0),
  constraint ck_match_players_initial_court_x_range check (initial_court_x is null or (initial_court_x >= 0 and initial_court_x <= 100)),
  constraint ck_match_players_initial_court_y_range check (initial_court_y is null or (initial_court_y >= 0 and initial_court_y <= 100)),
  constraint ck_match_players_starter_position_consistency check (
    is_starter = false or (initial_court_x is not null and initial_court_y is not null)
  ),
  constraint ck_match_players_removal_reason_not_blank_when_present check (removal_reason is null or btrim(removal_reason) <> '')
);

create unique index if not exists uq_match_players_match_team_player_active
  on public.match_players(match_id, team_id, player_id)
  where removed_at is null;

create unique index if not exists uq_match_players_match_team_shirt_number_active
  on public.match_players(match_id, team_id, shirt_number)
  where removed_at is null;

create index if not exists idx_match_players_match_id on public.match_players(match_id);
create index if not exists idx_match_players_team_id on public.match_players(team_id);
create index if not exists idx_match_players_team_member_id on public.match_players(team_member_id);
create index if not exists idx_match_players_player_id on public.match_players(player_id);
create index if not exists idx_match_players_match_id_team_id on public.match_players(match_id, team_id);
create index if not exists idx_match_players_match_id_is_starter on public.match_players(match_id, is_starter);

drop trigger if exists trg_match_players_touch_updated_at on public.match_players;
create trigger trg_match_players_touch_updated_at
before update on public.match_players
for each row execute function public.touch_updated_at();

create table if not exists public.match_players_positions (
  id uuid primary key default gen_random_uuid(),
  match_player_id uuid not null references public.match_players(id) on update cascade on delete restrict,
  modality_position_id uuid not null references public.modality_positions(id) on update cascade on delete restrict,
  is_initial boolean not null default true,
  court_x numeric(6, 3),
  court_y numeric(6, 3),
  created_at timestamptz not null default now(),
  constraint ck_match_players_positions_court_x_range check (court_x is null or (court_x >= 0 and court_x <= 100)),
  constraint ck_match_players_positions_court_y_range check (court_y is null or (court_y >= 0 and court_y <= 100))
);

create unique index if not exists uq_match_players_positions_match_player_modality_position
  on public.match_players_positions(match_player_id, modality_position_id);

create index if not exists idx_match_players_positions_match_player_id on public.match_players_positions(match_player_id);
create index if not exists idx_match_players_positions_modality_position_id on public.match_players_positions(modality_position_id);

create table if not exists public.match_staff (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on update cascade on delete restrict,
  team_id uuid not null references public.teams(id) on update cascade on delete restrict,
  person_id uuid not null references public.persons(id) on update cascade on delete restrict,
  staff_role public.staff_role not null,
  created_from_default boolean not null default false,
  created_by_user_id uuid references public.users(id) on update cascade on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ck_match_staff_notes_not_blank_when_present check (notes is null or btrim(notes) <> '')
);

create unique index if not exists uq_match_staff_match_team_role
  on public.match_staff(match_id, team_id, staff_role);

create index if not exists idx_match_staff_match_id on public.match_staff(match_id);
create index if not exists idx_match_staff_team_id on public.match_staff(team_id);
create index if not exists idx_match_staff_person_id on public.match_staff(person_id);
create index if not exists idx_match_staff_staff_role on public.match_staff(staff_role);

drop trigger if exists trg_match_staff_touch_updated_at on public.match_staff;
create trigger trg_match_staff_touch_updated_at
before update on public.match_staff
for each row execute function public.touch_updated_at();

alter table public.match_players enable row level security;
alter table public.match_players_positions enable row level security;
alter table public.match_staff enable row level security;

drop policy if exists "Team members can read match players" on public.match_players;
create policy "Team members can read match players"
on public.match_players for select
to authenticated
using (public.is_team_member(team_id));

drop policy if exists "Team managers can manage match players" on public.match_players;
create policy "Team managers can manage match players"
on public.match_players for all
to authenticated
using (public.is_team_manager(team_id))
with check (public.is_team_manager(team_id));

drop policy if exists "Team members can read match player positions" on public.match_players_positions;
create policy "Team members can read match player positions"
on public.match_players_positions for select
to authenticated
using (
  exists (
    select 1
    from public.match_players mp
    where mp.id = match_players_positions.match_player_id
      and public.is_team_member(mp.team_id)
  )
);

drop policy if exists "Team managers can manage match player positions" on public.match_players_positions;
create policy "Team managers can manage match player positions"
on public.match_players_positions for all
to authenticated
using (
  exists (
    select 1
    from public.match_players mp
    where mp.id = match_players_positions.match_player_id
      and public.is_team_manager(mp.team_id)
  )
)
with check (
  exists (
    select 1
    from public.match_players mp
    where mp.id = match_players_positions.match_player_id
      and public.is_team_manager(mp.team_id)
  )
);

drop policy if exists "Team members can read match staff" on public.match_staff;
create policy "Team members can read match staff"
on public.match_staff for select
to authenticated
using (public.is_team_member(team_id));

drop policy if exists "Team managers can manage match staff" on public.match_staff;
create policy "Team managers can manage match staff"
on public.match_staff for all
to authenticated
using (public.is_team_manager(team_id))
with check (public.is_team_manager(team_id));

create or replace function public.ensure_match_from_scheduled_match(
  p_scheduled_match_id uuid,
  p_payload jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  frame_value public.match_frame_type;
  match_row public.matches%rowtype;
  scheduled_row public.scheduled_matches%rowtype;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  select *
    into scheduled_row
  from public.scheduled_matches
  where id = p_scheduled_match_id
  for update;

  if not found then
    raise exception 'SCHEDULED_MATCH_NOT_FOUND'
      using errcode = '23503';
  end if;

  frame_value := public.normalize_match_frame_type(p_payload ->> 'frame_type', scheduled_row.match_frame_count);

  select *
    into match_row
  from public.matches
  where scheduled_match_id = p_scheduled_match_id
    and frame_type = frame_value
  limit 1;

  if found then
    return jsonb_build_object('match', to_jsonb(match_row));
  end if;

  return public.create_match_from_scheduled_match(p_scheduled_match_id, p_payload);
end;
$$;

create or replace function public.get_match_lineup(
  p_match_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  match_row public.matches%rowtype;
  related_players jsonb;
  confirmed_coach_person_id_value uuid;
  confirmed_coach_name_value text;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  select *
    into match_row
  from public.matches
  where id = p_match_id;

  if not found then
    raise exception 'MATCH_NOT_FOUND'
      using errcode = '23503';
  end if;

  if not public.is_team_member(match_row.team_id) then
    raise exception 'TEAM_MEMBER_REQUIRED'
      using errcode = '42501';
  end if;

  select ms.person_id, coalesce(u.display_name, p.nickname, p.full_name)
    into confirmed_coach_person_id_value, confirmed_coach_name_value
  from public.match_staff ms
  join public.persons p on p.id = ms.person_id
  left join public.users u on u.person_id = p.id
  where ms.match_id = p_match_id
    and ms.team_id = match_row.team_id
    and ms.staff_role = 'HEAD_COACH'
  order by ms.updated_at desc
  limit 1;

  select coalesce(jsonb_agg(player_payload order by is_starter desc, display_name asc), '[]'::jsonb)
    into related_players
  from (
    select
      mp.is_starter,
      coalesce(u.display_name, pe.nickname, pe.full_name, 'Atleta') as display_name,
      jsonb_build_object(
        'match_player_id', mp.id,
        'team_member_id', mp.team_member_id,
        'player_id', mp.player_id,
        'person_id', pe.id,
        'display_name', coalesce(u.display_name, pe.nickname, pe.full_name, 'Atleta'),
        'avatar_url', coalesce(u.avatar_url, ma.public_url),
        'shirt_number', mp.shirt_number,
        'is_starter', mp.is_starter,
        'is_team_player', mp.is_team_player,
        'is_goalkeeper', mp.is_goalkeeper,
        'initial_position', case
          when mp.initial_court_x is null or mp.initial_court_y is null then null
          else jsonb_build_object('x', mp.initial_court_x, 'y', mp.initial_court_y)
        end,
        'position_labels', coalesce((
          select jsonb_agg(mpos.label order by mpos.sort_order nulls last, mpos.label)
          from public.match_players_positions mpp
          join public.modality_positions mpos on mpos.id = mpp.modality_position_id
          where mpp.match_player_id = mp.id
        ), '[]'::jsonb),
        'initial_positions', coalesce((
          select jsonb_agg(jsonb_build_object(
            'modality_position_id', mpos.id,
            'position_code', mpos.code,
            'label', mpos.label,
            'x', coalesce(mpp.court_x, mp.initial_court_x),
            'y', coalesce(mpp.court_y, mp.initial_court_y)
          ) order by mpos.sort_order nulls last, mpos.label)
          from public.match_players_positions mpp
          join public.modality_positions mpos on mpos.id = mpp.modality_position_id
          where mpp.match_player_id = mp.id
        ), '[]'::jsonb)
      ) as player_payload
    from public.match_players mp
    join public.players pl on pl.id = mp.player_id
    join public.persons pe on pe.id = pl.person_id
    left join public.users u on u.person_id = pe.id
    left join public.media_assets ma on ma.id = pe.avatar_media_id
    where mp.match_id = p_match_id
      and mp.team_id = match_row.team_id
      and mp.removed_at is null
  ) lineup_rows;

  return jsonb_build_object(
    'match', to_jsonb(match_row),
    'lineup_draft', jsonb_build_object(
      'is_complete', exists (
        select 1
        from public.match_players mp
        where mp.match_id = p_match_id
          and mp.team_id = match_row.team_id
          and mp.is_goalkeeper = true
          and mp.is_starter = true
          and mp.removed_at is null
      ),
      'goalkeeper_match_player_id', (
        select mp.id
        from public.match_players mp
        where mp.match_id = p_match_id
          and mp.team_id = match_row.team_id
          and mp.is_goalkeeper = true
          and mp.is_starter = true
          and mp.removed_at is null
        limit 1
      ),
      'confirmed_coach_person_id', confirmed_coach_person_id_value
    ),
    'related_players', related_players,
    'available_players', '[]'::jsonb,
    'coach_context', jsonb_build_object(
      'confirmed_coach_person_id', confirmed_coach_person_id_value,
      'confirmed_coach_name', confirmed_coach_name_value,
      'preconfigured_coach_person_id', null,
      'preconfigured_coach_name', null,
      'is_confirmed_from_default', false
    ),
    'opponent_summary', jsonb_build_object(
      'name', match_row.opponent_name_snapshot,
      'crest_url', null
    )
  );
end;
$$;

create or replace function public.save_match_lineup(
  p_match_id uuid,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  match_row public.matches%rowtype;
  players_payload jsonb := coalesce(p_payload -> 'players', '[]'::jsonb);
  player_payload jsonb;
  player_id_value uuid;
  team_member_id_value uuid;
  match_player_id_value uuid;
  shirt_number_value integer;
  starters_count_value integer;
  starters_payload_count integer;
  goalkeeper_payload_count integer;
  is_starter_value boolean;
  is_goalkeeper_value boolean;
  is_team_player_value boolean;
  court_x_value numeric;
  court_y_value numeric;
  position_code_value text;
  modality_position_id_value uuid;
  confirmed_coach_person_id_value uuid;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  select *
    into match_row
  from public.matches
  where id = p_match_id
  for update;

  if not found then
    raise exception 'MATCH_NOT_FOUND'
      using errcode = '23503';
  end if;

  if not public.is_team_manager(match_row.team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED'
      using errcode = '42501';
  end if;

  if match_row.status in ('COMPLETED', 'CANCELLED') then
    raise exception 'MATCH_NOT_EDITABLE'
      using errcode = '23514';
  end if;

  if match_row.operation_phase <> 'READY_TO_START' then
    raise exception 'INITIAL_LINEUP_LOCKED'
      using errcode = '23514';
  end if;

  if jsonb_typeof(players_payload) <> 'array' then
    raise exception 'INVALID_PLAYERS_PAYLOAD'
      using errcode = '22023';
  end if;

  starters_count_value := coalesce(nullif(p_payload ->> 'starters_count', '')::integer, match_row.starters_count);

  if starters_count_value <= 0 then
    raise exception 'INVALID_STARTERS_COUNT'
      using errcode = '23514';
  end if;

  if match_row.modality = 'FUTSAL' and starters_count_value <> 5 then
    raise exception 'INVALID_FUTSAL_STARTERS_COUNT'
      using errcode = '23514';
  end if;

  if match_row.modality = 'FIELD' and starters_count_value <> 11 then
    raise exception 'INVALID_FIELD_STARTERS_COUNT'
      using errcode = '23514';
  end if;

  if match_row.modality = 'SOCIETY' and starters_count_value not in (6, 7) then
    raise exception 'INVALID_SOCIETY_STARTERS_COUNT'
      using errcode = '23514';
  end if;

  select count(*)
    into starters_payload_count
  from jsonb_array_elements(players_payload) item
  where coalesce((item ->> 'is_starter')::boolean, false);

  if jsonb_array_length(players_payload) < starters_count_value then
    raise exception 'NOT_ENOUGH_RELATED_PLAYERS'
      using errcode = '23514';
  end if;

  if starters_payload_count <> starters_count_value then
    raise exception 'INVALID_STARTERS_COUNT'
      using errcode = '23514';
  end if;

  select count(*)
    into goalkeeper_payload_count
  from jsonb_array_elements(players_payload) item
  where coalesce((item ->> 'is_starter')::boolean, false)
    and coalesce((item ->> 'is_goalkeeper')::boolean, false);

  if goalkeeper_payload_count <> 1 then
    raise exception 'INVALID_GOALKEEPER_COUNT'
      using errcode = '23514';
  end if;

  delete from public.match_players_positions mpp
  using public.match_players mp
  where mpp.match_player_id = mp.id
    and mp.match_id = p_match_id
    and mp.team_id = match_row.team_id;

  delete from public.match_staff
  where match_id = p_match_id
    and team_id = match_row.team_id
    and staff_role = 'HEAD_COACH';

  delete from public.match_players
  where match_id = p_match_id
    and team_id = match_row.team_id;

  for player_payload in
    select value
    from jsonb_array_elements(players_payload)
  loop
    player_id_value := nullif(player_payload ->> 'player_id', '')::uuid;
    team_member_id_value := nullif(player_payload ->> 'team_member_id', '')::uuid;
    shirt_number_value := nullif(player_payload ->> 'shirt_number', '')::integer;
    is_starter_value := coalesce((player_payload ->> 'is_starter')::boolean, false);
    is_goalkeeper_value := coalesce((player_payload ->> 'is_goalkeeper')::boolean, false);
    is_team_player_value := coalesce((player_payload ->> 'is_team_player')::boolean, true);
    court_x_value := nullif(player_payload #>> '{initial_position,x}', '')::numeric;
    court_y_value := nullif(player_payload #>> '{initial_position,y}', '')::numeric;

    if player_id_value is null then
      raise exception 'PLAYER_REQUIRED'
        using errcode = '23502';
    end if;

    if shirt_number_value is null or shirt_number_value <= 0 then
      raise exception 'SHIRT_NUMBER_REQUIRED'
        using errcode = '23514';
    end if;

    if is_starter_value and (court_x_value is null or court_y_value is null) then
      raise exception 'STARTER_INITIAL_POSITION_REQUIRED'
        using errcode = '23514';
    end if;

    if is_team_player_value then
      select tm.id
        into team_member_id_value
      from public.team_players tp
      join public.team_members tm on tm.id = tp.team_member_id
      where tp.player_id = player_id_value
        and tm.team_id = match_row.team_id
        and tm.membership_status = 'ACTIVE'
        and tp.status = 'ACTIVE'
        and (team_member_id_value is null or tm.id = team_member_id_value)
      order by tm.joined_at nulls last, tm.created_at
      limit 1;

      if team_member_id_value is null then
        raise exception 'TEAM_PLAYER_NOT_FOUND'
          using errcode = '23503';
      end if;
    elsif not exists (select 1 from public.players where id = player_id_value) then
      raise exception 'PLAYER_NOT_FOUND'
        using errcode = '23503';
    end if;

    insert into public.match_players (
      match_id,
      team_id,
      team_member_id,
      player_id,
      shirt_number,
      is_starter,
      is_goalkeeper,
      is_team_player,
      initial_court_x,
      initial_court_y
    )
    values (
      p_match_id,
      match_row.team_id,
      team_member_id_value,
      player_id_value,
      shirt_number_value,
      is_starter_value,
      is_goalkeeper_value,
      is_team_player_value,
      case when is_starter_value then court_x_value else null end,
      case when is_starter_value then court_y_value else null end
    )
    returning id into match_player_id_value;

    for position_code_value in
      select distinct value
      from (
        select jsonb_array_elements_text(
          case
            when jsonb_typeof(player_payload -> 'position_codes') = 'array' then player_payload -> 'position_codes'
            else '[]'::jsonb
          end
        ) as value
        union all
        select 'GOALKEEPER'
        where is_goalkeeper_value
      ) position_codes
      where nullif(btrim(value), '') is not null
    loop
      select id
        into modality_position_id_value
      from public.modality_positions
      where modality = match_row.modality
        and code = position_code_value
        and is_active = true
      limit 1;

      if modality_position_id_value is null then
        if position_code_value = 'GOALKEEPER' then
          raise exception 'GOALKEEPER_POSITION_NOT_FOUND'
            using errcode = '23503';
        end if;

        continue;
      end if;

      insert into public.match_players_positions (
        match_player_id,
        modality_position_id,
        is_initial,
        court_x,
        court_y
      )
      values (
        match_player_id_value,
        modality_position_id_value,
        true,
        case when is_starter_value then court_x_value else null end,
        case when is_starter_value then court_y_value else null end
      )
      on conflict (match_player_id, modality_position_id) do nothing;
    end loop;
  end loop;

  confirmed_coach_person_id_value := nullif(p_payload ->> 'confirmed_coach_person_id', '')::uuid;

  if confirmed_coach_person_id_value is not null then
    insert into public.match_staff (
      match_id,
      team_id,
      person_id,
      staff_role,
      created_from_default,
      created_by_user_id
    )
    values (
      p_match_id,
      match_row.team_id,
      confirmed_coach_person_id_value,
      'HEAD_COACH',
      coalesce((p_payload ->> 'coach_created_from_default')::boolean, false),
      auth.uid()
    );
  end if;

  if starters_count_value <> match_row.starters_count then
    update public.matches
    set starters_count = starters_count_value
    where id = p_match_id
    returning * into match_row;

    update public.scheduled_matches
    set starters_count = starters_count_value
    where id = match_row.scheduled_match_id;
  end if;

  return public.get_match_lineup(p_match_id);
end;
$$;

revoke execute on function public.ensure_match_from_scheduled_match(uuid, jsonb) from public, anon;
grant execute on function public.ensure_match_from_scheduled_match(uuid, jsonb) to authenticated;

revoke execute on function public.get_match_lineup(uuid) from public, anon;
grant execute on function public.get_match_lineup(uuid) to authenticated;

revoke execute on function public.save_match_lineup(uuid, jsonb) from public, anon;
grant execute on function public.save_match_lineup(uuid, jsonb) to authenticated;
