-- Match live events foundation.
-- Creates the factual event layer used by the live match rhythm chart.

do $$
begin
  if not exists (select 1 from pg_type where typname = 'participant_side') then
    create type public.participant_side as enum ('HOME', 'OPPONENT');
  end if;

  if not exists (select 1 from pg_type where typname = 'event_context_side') then
    create type public.event_context_side as enum ('ATTACK', 'DEFENSE');
  end if;

  if not exists (select 1 from pg_type where typname = 'event_completion_stage') then
    create type public.event_completion_stage as enum ('MINIMAL', 'PARTIAL', 'DETAILED', 'REVIEWED');
  end if;

  if not exists (select 1 from pg_type where typname = 'body_part') then
    create type public.body_part as enum ('RIGHT_FOOT', 'LEFT_FOOT', 'HEAD', 'OTHER');
  end if;

  if not exists (select 1 from pg_type where typname = 'shot_outcome') then
    create type public.shot_outcome as enum ('GOAL', 'SAVED', 'OFF_TARGET', 'BLOCKED');
  end if;

  if not exists (select 1 from pg_type where typname = 'save_difficulty') then
    create type public.save_difficulty as enum ('EASY', 'MEDIUM', 'HARD', 'MIRACLE');
  end if;

  if not exists (select 1 from pg_type where typname = 'match_event_time_confidence') then
    create type public.match_event_time_confidence as enum ('HIGH', 'MEDIUM', 'LOW', 'BLIND_WINDOW_ESTIMATED');
  end if;

  if not exists (select 1 from pg_type where typname = 'match_period_phase') then
    create type public.match_period_phase as enum ('FIRST_HALF', 'HALFTIME', 'SECOND_HALF', 'POST_MATCH');
  end if;

  if not exists (select 1 from pg_type where typname = 'match_event_type') then
    create type public.match_event_type as enum (
      'PERIOD_START',
      'PERIOD_END',
      'CLOCK_PAUSE',
      'CLOCK_RESUME',
      'MATCH_END',
      'SHOT',
      'POSSESSION_CHANGE',
      'GOAL',
      'FOUL',
      'PASS',
      'DRIBBLE',
      'SAVE',
      'BLOCK',
      'CARD',
      'TURNOVER',
      'INTERCEPTION',
      'TACKLE',
      'ASSIST'
    );
  end if;
end;
$$;

create table if not exists public.match_opponent_players (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on update cascade on delete restrict,
  local_opponent_id uuid references public.local_opponents(id) on update cascade on delete restrict,
  local_opponent_player_id uuid,
  shirt_number integer not null,
  display_name_snapshot text,
  photo_media_asset_id uuid references public.media_assets(id) on update cascade on delete set null,
  is_starter boolean not null default false,
  removed_at timestamptz,
  removed_by_user_id uuid references public.users(id) on update cascade on delete set null,
  removal_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ck_match_opponent_players_shirt_number_positive check (shirt_number > 0),
  constraint ck_match_opponent_players_display_name_not_blank_when_present check (display_name_snapshot is null or btrim(display_name_snapshot) <> ''),
  constraint ck_match_opponent_players_removal_reason_not_blank_when_present check (removal_reason is null or btrim(removal_reason) <> '')
);

create index if not exists idx_match_opponent_players_match_id on public.match_opponent_players(match_id);
create index if not exists idx_match_opponent_players_local_opponent_id on public.match_opponent_players(local_opponent_id);
create index if not exists idx_match_opponent_players_shirt_number on public.match_opponent_players(match_id, shirt_number);
create unique index if not exists uq_match_opponent_players_match_shirt_number_active
  on public.match_opponent_players(match_id, shirt_number)
  where removed_at is null;

drop trigger if exists trg_match_opponent_players_touch_updated_at on public.match_opponent_players;
create trigger trg_match_opponent_players_touch_updated_at
before update on public.match_opponent_players
for each row execute function public.touch_updated_at();

create table if not exists public.match_events (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on update cascade on delete restrict,
  period_phase public.match_period_phase,
  event_type public.match_event_type not null,
  occurred_at timestamptz,
  clock_second integer,
  event_order integer,
  participant_side public.participant_side not null,
  context_side public.event_context_side,
  time_confidence public.match_event_time_confidence,
  is_time_reviewed boolean not null default false,
  canonicalized_at timestamptz,
  primary_match_player_id uuid references public.match_players(id) on update cascade on delete restrict,
  secondary_match_player_id uuid references public.match_players(id) on update cascade on delete restrict,
  primary_match_opponent_player_id uuid references public.match_opponent_players(id) on update cascade on delete restrict,
  secondary_match_opponent_player_id uuid references public.match_opponent_players(id) on update cascade on delete restrict,
  origin_x numeric,
  origin_y numeric,
  target_x numeric,
  target_y numeric,
  body_part public.body_part,
  shot_outcome public.shot_outcome,
  save_difficulty public.save_difficulty,
  marking_failure_match_player_id uuid references public.match_players(id) on update cascade on delete restrict,
  raw_clock_second integer,
  completion_stage public.event_completion_stage not null default 'MINIMAL',
  is_quick_mode boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_by_user_id uuid references public.users(id) on update cascade on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ck_match_events_clock_second_non_negative check (clock_second is null or clock_second >= 0),
  constraint ck_match_events_raw_clock_second_non_negative check (raw_clock_second is null or raw_clock_second >= 0),
  constraint ck_match_events_event_order_positive check (event_order is null or event_order > 0),
  constraint ck_match_events_origin_x_range check (origin_x is null or (origin_x >= 0 and origin_x <= 100)),
  constraint ck_match_events_origin_y_range check (origin_y is null or (origin_y >= 0 and origin_y <= 100)),
  constraint ck_match_events_target_x_range check (target_x is null or (target_x >= 0 and target_x <= 100)),
  constraint ck_match_events_target_y_range check (target_y is null or (target_y >= 0 and target_y <= 100)),
  constraint ck_match_events_home_actor_consistency check (
    participant_side <> 'HOME'
    or primary_match_opponent_player_id is null
  ),
  constraint ck_match_events_opponent_actor_consistency check (
    participant_side <> 'OPPONENT'
    or primary_match_player_id is null
  )
);

create index if not exists idx_match_events_match_time on public.match_events(match_id, clock_second, event_order);
create index if not exists idx_match_events_match_event_type on public.match_events(match_id, event_type);
create index if not exists idx_match_events_match_participant_side on public.match_events(match_id, participant_side);
create index if not exists idx_match_events_primary_match_player_id on public.match_events(primary_match_player_id);
create index if not exists idx_match_events_primary_match_opponent_player_id on public.match_events(primary_match_opponent_player_id);
create index if not exists idx_match_events_metadata_source on public.match_events((metadata ->> 'source'));

drop trigger if exists trg_match_events_touch_updated_at on public.match_events;
create trigger trg_match_events_touch_updated_at
before update on public.match_events
for each row execute function public.touch_updated_at();

alter table public.match_opponent_players enable row level security;
alter table public.match_events enable row level security;

drop policy if exists "Team members can read match opponent players" on public.match_opponent_players;
create policy "Team members can read match opponent players"
on public.match_opponent_players for select
to authenticated
using (
  exists (
    select 1
    from public.matches m
    where m.id = match_opponent_players.match_id
      and public.is_team_member(m.team_id)
  )
);

drop policy if exists "Team managers can manage match opponent players" on public.match_opponent_players;
create policy "Team managers can manage match opponent players"
on public.match_opponent_players for all
to authenticated
using (
  exists (
    select 1
    from public.matches m
    where m.id = match_opponent_players.match_id
      and public.is_team_manager(m.team_id)
  )
)
with check (
  exists (
    select 1
    from public.matches m
    where m.id = match_opponent_players.match_id
      and public.is_team_manager(m.team_id)
  )
);

drop policy if exists "Team members can read match events" on public.match_events;
create policy "Team members can read match events"
on public.match_events for select
to authenticated
using (
  exists (
    select 1
    from public.matches m
    where m.id = match_events.match_id
      and public.is_team_member(m.team_id)
  )
);

drop policy if exists "Team managers can manage match events" on public.match_events;
create policy "Team managers can manage match events"
on public.match_events for all
to authenticated
using (
  exists (
    select 1
    from public.matches m
    where m.id = match_events.match_id
      and public.is_team_manager(m.team_id)
  )
)
with check (
  exists (
    select 1
    from public.matches m
    where m.id = match_events.match_id
      and public.is_team_manager(m.team_id)
  )
);

create or replace function public.get_match_live_events(p_match_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  match_row public.matches%rowtype;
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

  return jsonb_build_object(
    'current_clock_second',
      coalesce((
        select max(me.clock_second)
        from public.match_events me
        where me.match_id = p_match_id
      ), 0),
    'opponent_players',
      coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'id', mop.id,
            'display_name', mop.display_name_snapshot,
            'shirt_number', mop.shirt_number
          )
          order by mop.shirt_number
        )
        from public.match_opponent_players mop
        where mop.match_id = p_match_id
          and mop.removed_at is null
      ), '[]'::jsonb),
    'events',
      coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'id', me.id,
            'body_part', me.body_part,
            'clock_second', me.clock_second,
            'completion_stage', me.completion_stage,
            'context_side', me.context_side,
            'event_order', me.event_order,
            'event_type', me.event_type,
            'is_quick_mode', me.is_quick_mode,
            'marking_failure_match_player_id', me.marking_failure_match_player_id,
            'metadata', me.metadata,
            'origin_x', me.origin_x,
            'origin_y', me.origin_y,
            'participant_side', me.participant_side,
            'period_phase', me.period_phase,
            'primary_match_opponent_player_id', me.primary_match_opponent_player_id,
            'primary_match_player_id', me.primary_match_player_id,
            'raw_clock_second', me.raw_clock_second,
            'save_difficulty', me.save_difficulty,
            'secondary_match_opponent_player_id', me.secondary_match_opponent_player_id,
            'secondary_match_player_id', me.secondary_match_player_id,
            'shot_outcome', me.shot_outcome,
            'target_x', me.target_x,
            'target_y', me.target_y,
            'time_confidence', me.time_confidence
          )
          order by me.clock_second nulls last, me.event_order nulls last, me.created_at
        )
        from public.match_events me
        where me.match_id = p_match_id
      ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.seed_match_live_events(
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
  opponent_payload jsonb;
  event_payload jsonb;
  opponent_id_by_external_id jsonb := '{}'::jsonb;
  match_player_id_value uuid;
  opponent_player_id_value uuid;
  external_id_value text;
  metadata_value jsonb;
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

  delete from public.match_events
  where match_id = p_match_id
    and metadata ->> 'source' = 'dev_match_live_seed';

  for opponent_payload in
    select value
    from jsonb_array_elements(coalesce(p_payload -> 'opponent_players', '[]'::jsonb))
  loop
    external_id_value := nullif(opponent_payload ->> 'id', '');

    insert into public.match_opponent_players (
      match_id,
      local_opponent_id,
      shirt_number,
      display_name_snapshot
    )
    values (
      p_match_id,
      match_row.local_opponent_id,
      nullif(opponent_payload ->> 'shirt_number', '')::integer,
      nullif(opponent_payload ->> 'display_name', '')
    )
    on conflict (match_id, shirt_number) where removed_at is null
    do update set
      display_name_snapshot = excluded.display_name_snapshot,
      local_opponent_id = excluded.local_opponent_id
    returning id into opponent_player_id_value;

    if external_id_value is not null then
      opponent_id_by_external_id := jsonb_set(
        opponent_id_by_external_id,
        array[external_id_value],
        to_jsonb(opponent_player_id_value::text),
        true
      );
    end if;
  end loop;

  for event_payload in
    select value
    from jsonb_array_elements(coalesce(p_payload -> 'events', '[]'::jsonb))
  loop
    metadata_value := coalesce(event_payload -> 'metadata', '{}'::jsonb)
      || jsonb_build_object('source', 'dev_match_live_seed', 'source_event_id', event_payload ->> 'id');

    match_player_id_value := null;
    opponent_player_id_value := null;

    if nullif(metadata_value ->> 'primary_team_member_id', '') is not null then
      select mp.id
        into match_player_id_value
      from public.match_players mp
      where mp.match_id = p_match_id
        and mp.team_id = match_row.team_id
        and mp.team_member_id = nullif(metadata_value ->> 'primary_team_member_id', '')::uuid
      limit 1;
    end if;

    external_id_value := nullif(event_payload ->> 'primary_match_opponent_player_id', '');

    if external_id_value is not null and opponent_id_by_external_id ? external_id_value then
      opponent_player_id_value := (opponent_id_by_external_id ->> external_id_value)::uuid;
    end if;

    insert into public.match_events (
      match_id,
      period_phase,
      event_type,
      clock_second,
      event_order,
      participant_side,
      context_side,
      time_confidence,
      primary_match_player_id,
      primary_match_opponent_player_id,
      origin_x,
      origin_y,
      target_x,
      target_y,
      body_part,
      shot_outcome,
      save_difficulty,
      raw_clock_second,
      completion_stage,
      is_quick_mode,
      metadata,
      created_by_user_id
    )
    values (
      p_match_id,
      nullif(event_payload ->> 'period_phase', '')::public.match_period_phase,
      nullif(event_payload ->> 'event_type', '')::public.match_event_type,
      nullif(event_payload ->> 'clock_second', '')::integer,
      nullif(event_payload ->> 'event_order', '')::integer,
      nullif(event_payload ->> 'participant_side', '')::public.participant_side,
      nullif(event_payload ->> 'context_side', '')::public.event_context_side,
      nullif(event_payload ->> 'time_confidence', '')::public.match_event_time_confidence,
      match_player_id_value,
      opponent_player_id_value,
      case when event_payload ? 'origin_x' then nullif(event_payload ->> 'origin_x', '')::numeric * 100 else null end,
      case when event_payload ? 'origin_y' then nullif(event_payload ->> 'origin_y', '')::numeric * 100 else null end,
      case when event_payload ? 'target_x' then nullif(event_payload ->> 'target_x', '')::numeric * 100 else null end,
      case when event_payload ? 'target_y' then nullif(event_payload ->> 'target_y', '')::numeric * 100 else null end,
      nullif(event_payload ->> 'body_part', '')::public.body_part,
      nullif(event_payload ->> 'shot_outcome', '')::public.shot_outcome,
      nullif(event_payload ->> 'save_difficulty', '')::public.save_difficulty,
      nullif(event_payload ->> 'raw_clock_second', '')::integer,
      coalesce(nullif(event_payload ->> 'completion_stage', '')::public.event_completion_stage, 'MINIMAL'::public.event_completion_stage),
      coalesce((event_payload ->> 'is_quick_mode')::boolean, false),
      metadata_value,
      auth.uid()
    );
  end loop;

  return public.get_match_live_events(p_match_id);
end;
$$;

revoke execute on function public.get_match_live_events(uuid) from public, anon;
grant execute on function public.get_match_live_events(uuid) to authenticated;

revoke execute on function public.seed_match_live_events(uuid, jsonb) from public, anon;
grant execute on function public.seed_match_live_events(uuid, jsonb) to authenticated;
