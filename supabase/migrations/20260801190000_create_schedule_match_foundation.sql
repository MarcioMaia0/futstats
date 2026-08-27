-- Agenda + match operation foundation.
-- This package creates the canonical bridge between scheduled_matches and matches.
-- It does not implement detailed scout/goals yet; those belong to the next match-operation package.

do $$
begin
  if not exists (select 1 from pg_type where typname = 'scheduled_match_origin_type') then
    create type public.scheduled_match_origin_type as enum ('PLANNED', 'DERIVED_FROM_MATCH');
  end if;

  if not exists (select 1 from pg_type where typname = 'scheduled_match_opponent_type') then
    create type public.scheduled_match_opponent_type as enum ('APP_TEAM', 'LOCAL_OPPONENT');
  end if;

  if not exists (select 1 from pg_type where typname = 'scheduled_match_type') then
    create type public.scheduled_match_type as enum ('FRIENDLY', 'FESTIVAL', 'LEAGUE', 'TOURNAMENT');
  end if;

  if not exists (select 1 from pg_type where typname = 'scheduled_match_age_category') then
    create type public.scheduled_match_age_category as enum ('YOUTH', 'U17', 'U20', 'OPEN', 'O35', 'O40', 'O50', 'O55');
  end if;

  if not exists (select 1 from pg_type where typname = 'scheduled_match_status') then
    create type public.scheduled_match_status as enum ('PLANNED', 'CONFIRMED_INTERNAL', 'RELEASED_TO_TEAM', 'CANCELLED');
  end if;

  if not exists (select 1 from pg_type where typname = 'attendance_response_status') then
    create type public.attendance_response_status as enum ('PENDING', 'GOING', 'NOT_GOING', 'MAYBE', 'GOING_NOT_PLAYING', 'CONFIRMED_NO_SHOW');
  end if;

  if not exists (select 1 from pg_type where typname = 'match_status') then
    create type public.match_status as enum ('DRAFT', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
  end if;

  if not exists (select 1 from pg_type where typname = 'match_operation_phase') then
    create type public.match_operation_phase as enum (
      'READY_TO_START',
      'FIRST_HALF_LIVE',
      'FIRST_HALF_PAUSED',
      'HALFTIME',
      'SECOND_HALF_LIVE',
      'SECOND_HALF_PAUSED',
      'COMPLETED',
      'CANCELLED'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'match_analysis_status') then
    create type public.match_analysis_status as enum ('NOT_STARTED', 'IN_REVIEW', 'FINALIZED');
  end if;

  if not exists (select 1 from pg_type where typname = 'match_opponent_type') then
    create type public.match_opponent_type as enum ('APP_TEAM', 'LOCAL_OPPONENT');
  end if;

  if not exists (select 1 from pg_type where typname = 'match_frame_type') then
    create type public.match_frame_type as enum ('UNIQUE_FRAME', 'SECOND_FRAME', 'FIRST_FRAME');
  end if;
end;
$$;

create or replace function public.get_default_starters_count(p_modality public.sport_modality)
returns integer
language sql
stable
set search_path = public, pg_temp
as $$
  select case p_modality
    when 'FUTSAL'::public.sport_modality then 5
    when 'SOCIETY'::public.sport_modality then 6
    when 'FIELD'::public.sport_modality then 11
    else 5
  end;
$$;

create table if not exists public.local_opponents (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on update cascade on delete restrict,
  name text not null,
  search_name text not null,
  crest_media_id uuid references public.media_assets(id) on update cascade on delete set null,
  contact_name text,
  contact_phone text,
  notes text,
  metadata jsonb not null default '{}'::jsonb,
  created_by_user_id uuid references public.users(id) on update cascade on delete set null,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ck_local_opponents_name_not_blank check (btrim(name) <> ''),
  constraint ck_local_opponents_notes_not_blank_when_present check (notes is null or btrim(notes) <> ''),
  constraint ck_local_opponents_contact_name_not_blank_when_present check (contact_name is null or btrim(contact_name) <> ''),
  constraint ck_local_opponents_contact_phone_not_blank_when_present check (contact_phone is null or btrim(contact_phone) <> '')
);

create index if not exists idx_local_opponents_team_id on public.local_opponents(team_id);
create index if not exists idx_local_opponents_team_search on public.local_opponents(team_id, search_name);
create unique index if not exists uq_local_opponents_team_search_active
  on public.local_opponents(team_id, search_name)
  where archived_at is null;

drop trigger if exists trg_local_opponents_touch_updated_at on public.local_opponents;
create trigger trg_local_opponents_touch_updated_at
before update on public.local_opponents
for each row execute function public.touch_updated_at();

create table if not exists public.scheduled_matches (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on update cascade on delete restrict,
  origin_type public.scheduled_match_origin_type not null default 'PLANNED',
  opponent_type public.scheduled_match_opponent_type not null,
  opponent_team_id uuid references public.teams(id) on update cascade on delete restrict,
  local_opponent_id uuid references public.local_opponents(id) on update cascade on delete restrict,
  opponent_name text not null,
  match_date date not null,
  match_time time not null,
  modality public.sport_modality not null,
  match_type public.scheduled_match_type not null default 'FRIENDLY',
  age_category public.scheduled_match_age_category,
  organization_name text,
  venue_id uuid references public.venues(id) on update cascade on delete restrict,
  venue_name_snapshot text,
  venue_address_snapshot text,
  home_match_capability_snapshot public.home_match_capability,
  match_frame_count integer not null default 1,
  starters_count integer not null,
  status public.scheduled_match_status not null default 'PLANNED',
  team_visibility_at timestamptz,
  publish_match_announcement boolean not null default false,
  announcement_publish_at timestamptz,
  announcement_platforms jsonb,
  created_by_user_id uuid not null references public.users(id) on update cascade on delete restrict,
  confirmed_by_user_id uuid references public.users(id) on update cascade on delete set null,
  confirmed_at timestamptz,
  cancelled_by_user_id uuid references public.users(id) on update cascade on delete set null,
  cancelled_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ck_scheduled_matches_opponent_name_not_blank check (btrim(opponent_name) <> ''),
  constraint ck_scheduled_matches_notes_not_blank_when_present check (notes is null or btrim(notes) <> ''),
  constraint ck_scheduled_matches_organization_name_not_blank_when_present check (organization_name is null or btrim(organization_name) <> ''),
  constraint ck_scheduled_matches_opponent_type_consistency check (
    (opponent_type = 'APP_TEAM' and opponent_team_id is not null and local_opponent_id is null)
    or (opponent_type = 'LOCAL_OPPONENT' and opponent_team_id is null)
  ),
  constraint ck_scheduled_matches_announcement_publish_at_consistency check (
    publish_match_announcement = false or announcement_publish_at is not null
  ),
  constraint ck_scheduled_matches_confirmed_consistency check (
    status not in ('CONFIRMED_INTERNAL', 'RELEASED_TO_TEAM') or confirmed_at is not null
  ),
  constraint ck_scheduled_matches_cancelled_consistency check (
    status <> 'CANCELLED' or cancelled_at is not null
  ),
  constraint ck_scheduled_matches_frame_count_allowed check (match_frame_count in (1, 2)),
  constraint ck_scheduled_matches_starters_count_positive check (starters_count > 0),
  constraint ck_scheduled_matches_visibility_consistency check (
    status not in ('CONFIRMED_INTERNAL', 'RELEASED_TO_TEAM') or team_visibility_at is not null
  )
);

create index if not exists idx_scheduled_matches_team_id on public.scheduled_matches(team_id);
create index if not exists idx_scheduled_matches_team_id_match_date on public.scheduled_matches(team_id, match_date);
create index if not exists idx_scheduled_matches_team_id_status on public.scheduled_matches(team_id, status);
create index if not exists idx_scheduled_matches_team_visibility_at on public.scheduled_matches(team_id, team_visibility_at);
create index if not exists idx_scheduled_matches_origin_type on public.scheduled_matches(origin_type);
create index if not exists idx_scheduled_matches_opponent_team_id on public.scheduled_matches(opponent_team_id);
create index if not exists idx_scheduled_matches_local_opponent_id on public.scheduled_matches(local_opponent_id);

drop trigger if exists trg_scheduled_matches_touch_updated_at on public.scheduled_matches;
create trigger trg_scheduled_matches_touch_updated_at
before update on public.scheduled_matches
for each row execute function public.touch_updated_at();

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on update cascade on delete restrict,
  scheduled_match_id uuid references public.scheduled_matches(id) on update cascade on delete set null,
  opponent_type public.match_opponent_type not null,
  opponent_team_id uuid references public.teams(id) on update cascade on delete restrict,
  local_opponent_id uuid references public.local_opponents(id) on update cascade on delete restrict,
  opponent_name_snapshot text not null,
  venue_id uuid references public.venues(id) on update cascade on delete restrict,
  venue_name_snapshot text,
  venue_address_snapshot text,
  match_date date not null,
  match_time time,
  status public.match_status not null default 'DRAFT',
  operation_phase public.match_operation_phase not null default 'READY_TO_START',
  analysis_status public.match_analysis_status not null default 'NOT_STARTED',
  match_type public.scheduled_match_type not null default 'FRIENDLY',
  modality public.sport_modality not null default 'FUTSAL',
  age_category public.scheduled_match_age_category,
  organization_name text,
  starters_count integer not null,
  frame_type public.match_frame_type not null,
  home_score integer not null default 0,
  opponent_score integer not null default 0,
  started_at timestamptz,
  ended_at timestamptz,
  cancelled_at timestamptz,
  created_by_user_id uuid not null references public.users(id) on update cascade on delete restrict,
  cancelled_by_user_id uuid references public.users(id) on update cascade on delete set null,
  video_url text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ck_matches_opponent_name_snapshot_not_blank check (btrim(opponent_name_snapshot) <> ''),
  constraint ck_matches_notes_not_blank_when_present check (notes is null or btrim(notes) <> ''),
  constraint ck_matches_video_url_not_blank_when_present check (video_url is null or btrim(video_url) <> ''),
  constraint ck_matches_score_non_negative check (home_score >= 0 and opponent_score >= 0),
  constraint ck_matches_starters_count_positive check (starters_count > 0),
  constraint ck_matches_time_order check (started_at is null or ended_at is null or ended_at >= started_at),
  constraint ck_matches_cancelled_time_consistency check (status <> 'CANCELLED' or cancelled_at is not null),
  constraint ck_matches_completed_time_consistency check (status <> 'COMPLETED' or ended_at is not null),
  constraint ck_matches_in_progress_time_consistency check (status <> 'IN_PROGRESS' or started_at is not null),
  constraint ck_matches_operation_phase_vs_status check (
    (operation_phase = 'READY_TO_START' and status = 'DRAFT')
    or (operation_phase in ('FIRST_HALF_LIVE', 'FIRST_HALF_PAUSED', 'HALFTIME', 'SECOND_HALF_LIVE', 'SECOND_HALF_PAUSED') and status = 'IN_PROGRESS')
    or (operation_phase = 'COMPLETED' and status = 'COMPLETED')
    or (operation_phase = 'CANCELLED' and status = 'CANCELLED')
  ),
  constraint ck_matches_opponent_type_consistency check (
    (opponent_type = 'APP_TEAM' and opponent_team_id is not null and local_opponent_id is null)
    or (opponent_type = 'LOCAL_OPPONENT' and opponent_team_id is null)
  )
);

create unique index if not exists uq_matches_scheduled_match_frame
  on public.matches(scheduled_match_id, frame_type)
  where scheduled_match_id is not null;
create index if not exists idx_matches_team_id on public.matches(team_id);
create index if not exists idx_matches_scheduled_match_id on public.matches(scheduled_match_id);
create index if not exists idx_matches_match_date on public.matches(match_date);
create index if not exists idx_matches_team_id_status on public.matches(team_id, status);
create index if not exists idx_matches_team_id_modality on public.matches(team_id, modality);
create index if not exists idx_matches_frame_type on public.matches(frame_type);
create index if not exists idx_matches_analysis_status on public.matches(analysis_status);

drop trigger if exists trg_matches_touch_updated_at on public.matches;
create trigger trg_matches_touch_updated_at
before update on public.matches
for each row execute function public.touch_updated_at();

create table if not exists public.match_attendance_responses (
  id uuid primary key default gen_random_uuid(),
  scheduled_match_id uuid not null references public.scheduled_matches(id) on update cascade on delete cascade,
  team_id uuid not null references public.teams(id) on update cascade on delete restrict,
  team_member_id uuid not null references public.team_members(id) on update cascade on delete restrict,
  response_status public.attendance_response_status not null default 'PENDING',
  notes text,
  responded_by_user_id uuid references public.users(id) on update cascade on delete set null,
  responded_at timestamptz,
  confirmed_no_show_by_user_id uuid references public.users(id) on update cascade on delete set null,
  confirmed_no_show_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ck_match_attendance_responses_notes_not_blank_when_present check (notes is null or btrim(notes) <> ''),
  constraint ck_match_attendance_responses_responded_at_consistency check (
    (response_status = 'PENDING' and responded_at is null)
    or (response_status <> 'PENDING' and responded_at is not null)
  ),
  constraint ck_match_attendance_responses_no_show_actor_consistency check (
    (response_status = 'CONFIRMED_NO_SHOW' and confirmed_no_show_by_user_id is not null and confirmed_no_show_at is not null)
    or response_status <> 'CONFIRMED_NO_SHOW'
  )
);

create unique index if not exists uq_match_attendance_responses_scheduled_match_team_member
  on public.match_attendance_responses(scheduled_match_id, team_member_id);
create index if not exists idx_match_attendance_responses_scheduled_match_id on public.match_attendance_responses(scheduled_match_id);
create index if not exists idx_match_attendance_responses_team_member_id on public.match_attendance_responses(team_member_id);
create index if not exists idx_match_attendance_responses_response_status on public.match_attendance_responses(response_status);
create index if not exists idx_match_attendance_responses_team_id_status on public.match_attendance_responses(team_id, response_status);
create index if not exists idx_match_attendance_responses_scheduled_match_status on public.match_attendance_responses(scheduled_match_id, response_status);

drop trigger if exists trg_match_attendance_responses_touch_updated_at on public.match_attendance_responses;
create trigger trg_match_attendance_responses_touch_updated_at
before update on public.match_attendance_responses
for each row execute function public.touch_updated_at();

alter table public.local_opponents enable row level security;
alter table public.scheduled_matches enable row level security;
alter table public.matches enable row level security;
alter table public.match_attendance_responses enable row level security;

drop policy if exists "Team members can read local opponents" on public.local_opponents;
create policy "Team members can read local opponents"
on public.local_opponents for select
to authenticated
using (public.is_team_member(team_id));

drop policy if exists "Team managers can manage local opponents" on public.local_opponents;
create policy "Team managers can manage local opponents"
on public.local_opponents for all
to authenticated
using (public.is_team_manager(team_id))
with check (public.is_team_manager(team_id));

drop policy if exists "Team members can read scheduled matches" on public.scheduled_matches;
create policy "Team members can read scheduled matches"
on public.scheduled_matches for select
to authenticated
using (public.is_team_member(team_id));

drop policy if exists "Team managers can manage scheduled matches" on public.scheduled_matches;
create policy "Team managers can manage scheduled matches"
on public.scheduled_matches for all
to authenticated
using (public.is_team_manager(team_id))
with check (public.is_team_manager(team_id));

drop policy if exists "Team members can read matches" on public.matches;
create policy "Team members can read matches"
on public.matches for select
to authenticated
using (public.is_team_member(team_id));

drop policy if exists "Team managers can manage matches" on public.matches;
create policy "Team managers can manage matches"
on public.matches for all
to authenticated
using (public.is_team_manager(team_id))
with check (public.is_team_manager(team_id));

drop policy if exists "Team members can read attendance" on public.match_attendance_responses;
create policy "Team members can read attendance"
on public.match_attendance_responses for select
to authenticated
using (public.is_team_member(team_id));

drop policy if exists "Team members can upsert own attendance" on public.match_attendance_responses;
create policy "Team members can upsert own attendance"
on public.match_attendance_responses for all
to authenticated
using (
  exists (
    select 1
    from public.users u
    join public.team_members tm on tm.person_id = u.person_id
    where u.id = auth.uid()
      and tm.id = match_attendance_responses.team_member_id
      and tm.team_id = match_attendance_responses.team_id
      and tm.membership_status = 'ACTIVE'
  )
)
with check (
  exists (
    select 1
    from public.users u
    join public.team_members tm on tm.person_id = u.person_id
    where u.id = auth.uid()
      and tm.id = match_attendance_responses.team_member_id
      and tm.team_id = match_attendance_responses.team_id
      and tm.membership_status = 'ACTIVE'
  )
);

drop policy if exists "Team managers can manage attendance" on public.match_attendance_responses;
create policy "Team managers can manage attendance"
on public.match_attendance_responses for all
to authenticated
using (public.is_team_manager(team_id))
with check (public.is_team_manager(team_id));

create or replace function public.normalize_match_frame_type(p_value text, p_frame_count integer)
returns public.match_frame_type
language plpgsql
stable
set search_path = public, pg_temp
as $$
declare
  normalized text := upper(nullif(btrim(coalesce(p_value, '')), ''));
begin
  if p_frame_count = 1 then
    if normalized is null or normalized in ('UNIQUE_FRAME', 'UNASSIGNED') then
      return 'UNIQUE_FRAME'::public.match_frame_type;
    end if;

    raise exception 'INVALID_FRAME_FOR_SINGLE_FRAME_MATCH'
      using errcode = '23514';
  end if;

  if normalized in ('SECOND_FRAME', 'FIRST_FRAME') then
    return normalized::public.match_frame_type;
  end if;

  raise exception 'INVALID_FRAME_FOR_TWO_FRAME_MATCH'
    using errcode = '23514';
end;
$$;

create or replace function public.resolve_schedule_opponent(
  p_team_id uuid,
  p_opponent jsonb
)
returns table (
  opponent_type public.scheduled_match_opponent_type,
  opponent_team_id uuid,
  local_opponent_id uuid,
  opponent_name text
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  type_value text := upper(nullif(btrim(coalesce(p_opponent ->> 'type', 'LOCAL_OPPONENT')), ''));
  app_team_id_value uuid;
  local_opponent_id_value uuid;
  name_value text := nullif(btrim(coalesce(p_opponent ->> 'name', '')), '');
  crest_media_id_value uuid;
begin
  if type_value = 'APP_TEAM' then
    app_team_id_value := nullif(p_opponent ->> 'opponent_team_id', '')::uuid;

    if app_team_id_value is null then
      raise exception 'OPPONENT_TEAM_REQUIRED'
        using errcode = '23514';
    end if;

    select t.name
      into name_value
    from public.teams t
    where t.id = app_team_id_value;

    if name_value is null then
      raise exception 'OPPONENT_TEAM_NOT_FOUND'
        using errcode = '23503';
    end if;

    opponent_type := 'APP_TEAM';
    opponent_team_id := app_team_id_value;
    local_opponent_id := null;
    opponent_name := name_value;
    return next;
    return;
  end if;

  if type_value <> 'LOCAL_OPPONENT' then
    raise exception 'INVALID_OPPONENT_TYPE'
      using errcode = '23514';
  end if;

  if nullif(p_opponent ->> 'local_opponent_id', '') is not null then
    local_opponent_id_value := (p_opponent ->> 'local_opponent_id')::uuid;

    select lo.name
      into name_value
    from public.local_opponents lo
    where lo.id = local_opponent_id_value
      and lo.team_id = p_team_id
      and lo.archived_at is null;

    if name_value is null then
      raise exception 'LOCAL_OPPONENT_NOT_FOUND'
        using errcode = '23503';
    end if;
  else
    if name_value is null then
      raise exception 'LOCAL_OPPONENT_NAME_REQUIRED'
        using errcode = '23514';
    end if;

    if nullif(p_opponent ->> 'crest_media_id', '') is not null then
      crest_media_id_value := (p_opponent ->> 'crest_media_id')::uuid;
    end if;

    insert into public.local_opponents (
      team_id,
      name,
      search_name,
      crest_media_id,
      contact_name,
      contact_phone,
      notes,
      metadata,
      created_by_user_id
    )
    values (
      p_team_id,
      name_value,
      public.normalize_search_text(name_value),
      crest_media_id_value,
      nullif(btrim(coalesce(p_opponent ->> 'contact_name', '')), ''),
      nullif(btrim(coalesce(p_opponent ->> 'contact_phone', '')), ''),
      nullif(btrim(coalesce(p_opponent ->> 'notes', '')), ''),
      coalesce(p_opponent -> 'metadata', '{}'::jsonb),
      auth.uid()
    )
    on conflict (team_id, search_name) where archived_at is null
    do update set
      name = excluded.name,
      crest_media_id = coalesce(excluded.crest_media_id, public.local_opponents.crest_media_id),
      updated_at = now()
    returning id into local_opponent_id_value;
  end if;

  opponent_type := 'LOCAL_OPPONENT';
  opponent_team_id := null;
  local_opponent_id := local_opponent_id_value;
  opponent_name := name_value;
  return next;
end;
$$;

create or replace function public.create_scheduled_match(
  p_team_id uuid,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  opponent_row record;
  modality_value public.sport_modality;
  match_type_value public.scheduled_match_type := 'FRIENDLY';
  age_category_value public.scheduled_match_age_category;
  status_value public.scheduled_match_status := 'PLANNED';
  frame_count_value integer := 1;
  starters_count_value integer;
  visibility_at_value timestamptz;
  confirmed_at_value timestamptz;
  match_date_value date;
  match_time_value time;
  venue_id_value uuid;
  home_capability_value public.home_match_capability;
  scheduled_row public.scheduled_matches%rowtype;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  if not public.is_team_manager(p_team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED'
      using errcode = '42501';
  end if;

  match_date_value := nullif(p_payload ->> 'match_date', '')::date;
  match_time_value := nullif(p_payload ->> 'match_time', '')::time;
  modality_value := (p_payload ->> 'modality')::public.sport_modality;

  if p_payload ? 'match_type' and nullif(p_payload ->> 'match_type', '') is not null then
    match_type_value := (p_payload ->> 'match_type')::public.scheduled_match_type;
  end if;

  if p_payload ? 'age_category' and nullif(p_payload ->> 'age_category', '') is not null then
    age_category_value := (p_payload ->> 'age_category')::public.scheduled_match_age_category;
  end if;

  if p_payload ? 'match_frame_count' then
    frame_count_value := (p_payload ->> 'match_frame_count')::integer;
  end if;

  if frame_count_value not in (1, 2) then
    raise exception 'INVALID_MATCH_FRAME_COUNT'
      using errcode = '23514';
  end if;

  starters_count_value := coalesce(
    nullif(p_payload ->> 'starters_count', '')::integer,
    public.get_default_starters_count(modality_value)
  );

  if starters_count_value <= 0 then
    raise exception 'INVALID_STARTERS_COUNT'
      using errcode = '23514';
  end if;

  if p_payload ? 'visibility' and nullif(p_payload #>> '{visibility,status}', '') is not null then
    status_value := (p_payload #>> '{visibility,status}')::public.scheduled_match_status;
  elsif p_payload ? 'status' and nullif(p_payload ->> 'status', '') is not null then
    status_value := (p_payload ->> 'status')::public.scheduled_match_status;
  end if;

  visibility_at_value := nullif(coalesce(p_payload #>> '{visibility,team_visibility_at}', p_payload ->> 'team_visibility_at'), '')::timestamptz;

  if status_value in ('CONFIRMED_INTERNAL', 'RELEASED_TO_TEAM') then
    visibility_at_value := coalesce(visibility_at_value, now());
    confirmed_at_value := now();
  end if;

  if nullif(p_payload #>> '{venue,venue_id}', '') is not null then
    venue_id_value := (p_payload #>> '{venue,venue_id}')::uuid;
  elsif nullif(p_payload ->> 'venue_id', '') is not null then
    venue_id_value := (p_payload ->> 'venue_id')::uuid;
  end if;

  select t.home_match_capability
    into home_capability_value
  from public.teams t
  where t.id = p_team_id;

  if home_capability_value is null then
    raise exception 'TEAM_NOT_FOUND'
      using errcode = '23503';
  end if;

  select *
    into opponent_row
  from public.resolve_schedule_opponent(p_team_id, coalesce(p_payload -> 'opponent', '{}'::jsonb));

  insert into public.scheduled_matches (
    team_id,
    origin_type,
    opponent_type,
    opponent_team_id,
    local_opponent_id,
    opponent_name,
    match_date,
    match_time,
    modality,
    match_type,
    age_category,
    organization_name,
    venue_id,
    venue_name_snapshot,
    venue_address_snapshot,
    home_match_capability_snapshot,
    match_frame_count,
    starters_count,
    status,
    team_visibility_at,
    publish_match_announcement,
    announcement_publish_at,
    announcement_platforms,
    created_by_user_id,
    confirmed_by_user_id,
    confirmed_at,
    notes
  )
  values (
    p_team_id,
    'PLANNED',
    opponent_row.opponent_type,
    opponent_row.opponent_team_id,
    opponent_row.local_opponent_id,
    opponent_row.opponent_name,
    match_date_value,
    match_time_value,
    modality_value,
    match_type_value,
    age_category_value,
    nullif(btrim(coalesce(p_payload ->> 'organization_name', '')), ''),
    venue_id_value,
    nullif(btrim(coalesce(p_payload #>> '{venue,name_snapshot}', p_payload ->> 'venue_name_snapshot', '')), ''),
    nullif(btrim(coalesce(p_payload #>> '{venue,address_snapshot}', p_payload ->> 'venue_address_snapshot', '')), ''),
    home_capability_value,
    frame_count_value,
    starters_count_value,
    status_value,
    visibility_at_value,
    coalesce((p_payload #>> '{announcement,publish_match_announcement}')::boolean, false),
    nullif(p_payload #>> '{announcement,announcement_publish_at}', '')::timestamptz,
    coalesce(p_payload #> '{announcement,platforms}', '[]'::jsonb),
    auth.uid(),
    case when confirmed_at_value is null then null else auth.uid() end,
    confirmed_at_value,
    nullif(btrim(coalesce(p_payload ->> 'notes', '')), '')
  )
  returning * into scheduled_row;

  return jsonb_build_object('scheduled_match', to_jsonb(scheduled_row));
end;
$$;

create or replace function public.get_team_scheduled_matches(
  p_team_id uuid,
  p_include_cancelled boolean default false
)
returns jsonb
language sql
security definer
set search_path = public, pg_temp
stable
as $$
  select coalesce(jsonb_agg(to_jsonb(sm) order by sm.match_date asc, sm.match_time asc), '[]'::jsonb)
  from public.scheduled_matches sm
  where sm.team_id = p_team_id
    and public.is_team_member(p_team_id)
    and (p_include_cancelled or sm.status <> 'CANCELLED');
$$;

create or replace function public.update_scheduled_match(
  p_scheduled_match_id uuid,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_row public.scheduled_matches%rowtype;
  opponent_row record;
  modality_value public.sport_modality;
  match_type_value public.scheduled_match_type;
  age_category_value public.scheduled_match_age_category;
  status_value public.scheduled_match_status;
  frame_count_value integer;
  starters_count_value integer;
  visibility_at_value timestamptz;
  venue_id_value uuid;
  updated_row public.scheduled_matches%rowtype;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  select *
    into current_row
  from public.scheduled_matches
  where id = p_scheduled_match_id
  for update;

  if not found then
    raise exception 'SCHEDULED_MATCH_NOT_FOUND'
      using errcode = '23503';
  end if;

  if current_row.status = 'CANCELLED' then
    raise exception 'SCHEDULED_MATCH_CANCELLED'
      using errcode = '23514';
  end if;

  if not public.is_team_manager(current_row.team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED'
      using errcode = '42501';
  end if;

  modality_value := coalesce(nullif(p_payload ->> 'modality', '')::public.sport_modality, current_row.modality);
  match_type_value := coalesce(nullif(p_payload ->> 'match_type', '')::public.scheduled_match_type, current_row.match_type);
  age_category_value := case
    when p_payload ? 'age_category' then nullif(p_payload ->> 'age_category', '')::public.scheduled_match_age_category
    else current_row.age_category
  end;
  status_value := coalesce(
    nullif(coalesce(p_payload #>> '{visibility,status}', p_payload ->> 'status'), '')::public.scheduled_match_status,
    current_row.status
  );
  frame_count_value := coalesce(nullif(p_payload ->> 'match_frame_count', '')::integer, current_row.match_frame_count);

  if frame_count_value not in (1, 2) then
    raise exception 'INVALID_MATCH_FRAME_COUNT'
      using errcode = '23514';
  end if;

  starters_count_value := coalesce(
    nullif(p_payload ->> 'starters_count', '')::integer,
    current_row.starters_count,
    public.get_default_starters_count(modality_value)
  );

  if starters_count_value <= 0 then
    raise exception 'INVALID_STARTERS_COUNT'
      using errcode = '23514';
  end if;

  visibility_at_value := coalesce(
    nullif(coalesce(p_payload #>> '{visibility,team_visibility_at}', p_payload ->> 'team_visibility_at'), '')::timestamptz,
    current_row.team_visibility_at,
    case when status_value in ('CONFIRMED_INTERNAL', 'RELEASED_TO_TEAM') then now() else null end
  );

  if nullif(p_payload #>> '{venue,venue_id}', '') is not null then
    venue_id_value := (p_payload #>> '{venue,venue_id}')::uuid;
  elsif nullif(p_payload ->> 'venue_id', '') is not null then
    venue_id_value := (p_payload ->> 'venue_id')::uuid;
  else
    venue_id_value := current_row.venue_id;
  end if;

  if p_payload ? 'opponent' then
    select *
      into opponent_row
    from public.resolve_schedule_opponent(current_row.team_id, coalesce(p_payload -> 'opponent', '{}'::jsonb));
  else
    select
      current_row.opponent_type as opponent_type,
      current_row.opponent_team_id as opponent_team_id,
      current_row.local_opponent_id as local_opponent_id,
      current_row.opponent_name as opponent_name
      into opponent_row;
  end if;

  update public.scheduled_matches
  set opponent_type = opponent_row.opponent_type,
      opponent_team_id = opponent_row.opponent_team_id,
      local_opponent_id = opponent_row.local_opponent_id,
      opponent_name = opponent_row.opponent_name,
      match_date = coalesce(nullif(p_payload ->> 'match_date', '')::date, match_date),
      match_time = coalesce(nullif(p_payload ->> 'match_time', '')::time, match_time),
      modality = modality_value,
      match_type = match_type_value,
      age_category = age_category_value,
      organization_name = case
        when p_payload ? 'organization_name' then nullif(btrim(coalesce(p_payload ->> 'organization_name', '')), '')
        else organization_name
      end,
      venue_id = venue_id_value,
      venue_name_snapshot = case
        when p_payload ? 'venue' or p_payload ? 'venue_name_snapshot'
          then nullif(btrim(coalesce(p_payload #>> '{venue,name_snapshot}', p_payload ->> 'venue_name_snapshot', '')), '')
        else venue_name_snapshot
      end,
      venue_address_snapshot = case
        when p_payload ? 'venue' or p_payload ? 'venue_address_snapshot'
          then nullif(btrim(coalesce(p_payload #>> '{venue,address_snapshot}', p_payload ->> 'venue_address_snapshot', '')), '')
        else venue_address_snapshot
      end,
      match_frame_count = frame_count_value,
      starters_count = starters_count_value,
      status = status_value,
      team_visibility_at = visibility_at_value,
      publish_match_announcement = case
        when p_payload ? 'announcement' then coalesce((p_payload #>> '{announcement,publish_match_announcement}')::boolean, false)
        else publish_match_announcement
      end,
      announcement_publish_at = case
        when p_payload ? 'announcement' then nullif(p_payload #>> '{announcement,announcement_publish_at}', '')::timestamptz
        else announcement_publish_at
      end,
      announcement_platforms = case
        when p_payload ? 'announcement' then coalesce(p_payload #> '{announcement,platforms}', '[]'::jsonb)
        else announcement_platforms
      end,
      confirmed_by_user_id = case
        when status_value in ('CONFIRMED_INTERNAL', 'RELEASED_TO_TEAM') then coalesce(confirmed_by_user_id, auth.uid())
        else confirmed_by_user_id
      end,
      confirmed_at = case
        when status_value in ('CONFIRMED_INTERNAL', 'RELEASED_TO_TEAM') then coalesce(confirmed_at, now())
        else confirmed_at
      end,
      notes = case
        when p_payload ? 'notes' then nullif(btrim(coalesce(p_payload ->> 'notes', '')), '')
        else notes
      end
  where id = p_scheduled_match_id
  returning * into updated_row;

  update public.matches m
  set starters_count = updated_row.starters_count
  where m.scheduled_match_id = updated_row.id
    and m.status = 'DRAFT';

  return jsonb_build_object('scheduled_match', to_jsonb(updated_row));
end;
$$;

create or replace function public.cancel_scheduled_match(
  p_scheduled_match_id uuid,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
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

  if not public.is_team_manager(scheduled_row.team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED'
      using errcode = '42501';
  end if;

  if scheduled_row.status = 'CANCELLED' then
    return jsonb_build_object('scheduled_match', to_jsonb(scheduled_row));
  end if;

  update public.scheduled_matches
  set status = 'CANCELLED',
      cancelled_by_user_id = auth.uid(),
      cancelled_at = now(),
      notes = coalesce(nullif(btrim(p_reason), ''), notes)
  where id = p_scheduled_match_id
  returning * into scheduled_row;

  return jsonb_build_object('scheduled_match', to_jsonb(scheduled_row));
end;
$$;

create or replace function public.release_scheduled_match(
  p_scheduled_match_id uuid,
  p_payload jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  scheduled_row public.scheduled_matches%rowtype;
  visibility_at_value timestamptz;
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

  if not public.is_team_manager(scheduled_row.team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED'
      using errcode = '42501';
  end if;

  if scheduled_row.status = 'CANCELLED' then
    raise exception 'SCHEDULED_MATCH_CANCELLED'
      using errcode = '23514';
  end if;

  if coalesce((p_payload ->> 'release_now')::boolean, false) then
    visibility_at_value := now();
  else
    visibility_at_value := coalesce(nullif(p_payload ->> 'team_visibility_at', '')::timestamptz, now());
  end if;

  update public.scheduled_matches
  set status = 'RELEASED_TO_TEAM',
      team_visibility_at = visibility_at_value,
      confirmed_by_user_id = coalesce(confirmed_by_user_id, auth.uid()),
      confirmed_at = coalesce(confirmed_at, now())
  where id = p_scheduled_match_id
  returning * into scheduled_row;

  return jsonb_build_object('scheduled_match', to_jsonb(scheduled_row));
end;
$$;

create or replace function public.respond_scheduled_match_attendance(
  p_scheduled_match_id uuid,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  scheduled_row public.scheduled_matches%rowtype;
  member_id_value uuid;
  response_value public.attendance_response_status;
  response_row public.match_attendance_responses%rowtype;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  response_value := (p_payload ->> 'response_status')::public.attendance_response_status;

  if response_value in ('PENDING', 'CONFIRMED_NO_SHOW') then
    raise exception 'INVALID_SELF_ATTENDANCE_STATUS'
      using errcode = '23514';
  end if;

  select *
    into scheduled_row
  from public.scheduled_matches
  where id = p_scheduled_match_id;

  if not found then
    raise exception 'SCHEDULED_MATCH_NOT_FOUND'
      using errcode = '23503';
  end if;

  select tm.id
    into member_id_value
  from public.users u
  join public.team_members tm on tm.person_id = u.person_id
  where u.id = auth.uid()
    and tm.team_id = scheduled_row.team_id
    and tm.membership_status = 'ACTIVE'
  order by tm.created_at asc
  limit 1;

  if member_id_value is null then
    raise exception 'TEAM_MEMBER_REQUIRED'
      using errcode = '42501';
  end if;

  insert into public.match_attendance_responses (
    scheduled_match_id,
    team_id,
    team_member_id,
    response_status,
    notes,
    responded_by_user_id,
    responded_at
  )
  values (
    p_scheduled_match_id,
    scheduled_row.team_id,
    member_id_value,
    response_value,
    nullif(btrim(coalesce(p_payload ->> 'notes', '')), ''),
    auth.uid(),
    now()
  )
  on conflict (scheduled_match_id, team_member_id)
  do update set
    response_status = excluded.response_status,
    notes = excluded.notes,
    responded_by_user_id = excluded.responded_by_user_id,
    responded_at = excluded.responded_at,
    updated_at = now()
  returning * into response_row;

  return jsonb_build_object('attendance_response', to_jsonb(response_row));
end;
$$;

create or replace function public.respond_scheduled_match_attendance_on_behalf(
  p_scheduled_match_id uuid,
  p_team_member_id uuid,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  scheduled_row public.scheduled_matches%rowtype;
  response_value public.attendance_response_status;
  response_row public.match_attendance_responses%rowtype;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  select *
    into scheduled_row
  from public.scheduled_matches
  where id = p_scheduled_match_id;

  if not found then
    raise exception 'SCHEDULED_MATCH_NOT_FOUND'
      using errcode = '23503';
  end if;

  if not public.is_team_manager(scheduled_row.team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED'
      using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.team_members tm
    where tm.id = p_team_member_id
      and tm.team_id = scheduled_row.team_id
      and tm.membership_status = 'ACTIVE'
  ) then
    raise exception 'TEAM_MEMBER_NOT_FOUND'
      using errcode = '23503';
  end if;

  response_value := (p_payload ->> 'response_status')::public.attendance_response_status;

  if response_value in ('PENDING') then
    raise exception 'INVALID_ATTENDANCE_STATUS'
      using errcode = '23514';
  end if;

  insert into public.match_attendance_responses (
    scheduled_match_id,
    team_id,
    team_member_id,
    response_status,
    notes,
    responded_by_user_id,
    responded_at,
    confirmed_no_show_by_user_id,
    confirmed_no_show_at
  )
  values (
    p_scheduled_match_id,
    scheduled_row.team_id,
    p_team_member_id,
    response_value,
    nullif(btrim(coalesce(p_payload ->> 'notes', '')), ''),
    auth.uid(),
    now(),
    case when response_value = 'CONFIRMED_NO_SHOW' then auth.uid() else null end,
    case when response_value = 'CONFIRMED_NO_SHOW' then now() else null end
  )
  on conflict (scheduled_match_id, team_member_id)
  do update set
    response_status = excluded.response_status,
    notes = excluded.notes,
    responded_by_user_id = excluded.responded_by_user_id,
    responded_at = excluded.responded_at,
    confirmed_no_show_by_user_id = excluded.confirmed_no_show_by_user_id,
    confirmed_no_show_at = excluded.confirmed_no_show_at,
    updated_at = now()
  returning * into response_row;

  return jsonb_build_object('attendance_response', to_jsonb(response_row));
end;
$$;

create or replace function public.create_match_from_scheduled_match(
  p_scheduled_match_id uuid,
  p_payload jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  scheduled_row public.scheduled_matches%rowtype;
  frame_value public.match_frame_type;
  match_row public.matches%rowtype;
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

  if not public.is_team_manager(scheduled_row.team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED'
      using errcode = '42501';
  end if;

  if scheduled_row.status = 'CANCELLED' then
    raise exception 'SCHEDULED_MATCH_CANCELLED'
      using errcode = '23514';
  end if;

  frame_value := public.normalize_match_frame_type(p_payload ->> 'frame_type', scheduled_row.match_frame_count);

  insert into public.matches (
    team_id,
    scheduled_match_id,
    opponent_type,
    opponent_team_id,
    local_opponent_id,
    opponent_name_snapshot,
    venue_id,
    venue_name_snapshot,
    venue_address_snapshot,
    match_date,
    match_time,
    status,
    operation_phase,
    analysis_status,
    match_type,
    modality,
    age_category,
    organization_name,
    starters_count,
    frame_type,
    created_by_user_id,
    notes
  )
  values (
    scheduled_row.team_id,
    scheduled_row.id,
    scheduled_row.opponent_type::text::public.match_opponent_type,
    scheduled_row.opponent_team_id,
    scheduled_row.local_opponent_id,
    scheduled_row.opponent_name,
    scheduled_row.venue_id,
    scheduled_row.venue_name_snapshot,
    scheduled_row.venue_address_snapshot,
    scheduled_row.match_date,
    scheduled_row.match_time,
    'DRAFT',
    'READY_TO_START',
    'NOT_STARTED',
    scheduled_row.match_type,
    scheduled_row.modality,
    scheduled_row.age_category,
    scheduled_row.organization_name,
    scheduled_row.starters_count,
    frame_value,
    auth.uid(),
    nullif(btrim(coalesce(p_payload ->> 'notes', '')), '')
  )
  returning * into match_row;

  return jsonb_build_object('match', to_jsonb(match_row));
end;
$$;

create or replace function public.create_direct_match(
  p_team_id uuid,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  opponent_row record;
  modality_value public.sport_modality;
  match_type_value public.scheduled_match_type := 'FRIENDLY';
  age_category_value public.scheduled_match_age_category;
  frame_count_value integer := 1;
  frame_value public.match_frame_type;
  starters_count_value integer;
  match_date_value date;
  match_time_value time;
  venue_id_value uuid;
  scheduled_row public.scheduled_matches%rowtype;
  match_row public.matches%rowtype;
  derive_schedule_value boolean := true;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  if not public.is_team_manager(p_team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED'
      using errcode = '42501';
  end if;

  match_date_value := nullif(p_payload ->> 'match_date', '')::date;
  match_time_value := nullif(p_payload ->> 'match_time', '')::time;
  modality_value := (p_payload ->> 'modality')::public.sport_modality;

  if p_payload ? 'match_type' and nullif(p_payload ->> 'match_type', '') is not null then
    match_type_value := (p_payload ->> 'match_type')::public.scheduled_match_type;
  end if;

  if p_payload ? 'age_category' and nullif(p_payload ->> 'age_category', '') is not null then
    age_category_value := (p_payload ->> 'age_category')::public.scheduled_match_age_category;
  end if;

  if p_payload ? 'match_frame_count' then
    frame_count_value := (p_payload ->> 'match_frame_count')::integer;
  end if;

  starters_count_value := coalesce(
    nullif(p_payload ->> 'starters_count', '')::integer,
    public.get_default_starters_count(modality_value)
  );

  frame_value := public.normalize_match_frame_type(p_payload ->> 'frame_type', frame_count_value);

  if p_payload ? 'derive_schedule' then
    derive_schedule_value := coalesce((p_payload ->> 'derive_schedule')::boolean, true);
  end if;

  if nullif(p_payload #>> '{venue,venue_id}', '') is not null then
    venue_id_value := (p_payload #>> '{venue,venue_id}')::uuid;
  elsif nullif(p_payload ->> 'venue_id', '') is not null then
    venue_id_value := (p_payload ->> 'venue_id')::uuid;
  end if;

  select *
    into opponent_row
  from public.resolve_schedule_opponent(p_team_id, coalesce(p_payload -> 'opponent', '{}'::jsonb));

  if derive_schedule_value then
    insert into public.scheduled_matches (
      team_id,
      origin_type,
      opponent_type,
      opponent_team_id,
      local_opponent_id,
      opponent_name,
      match_date,
      match_time,
      modality,
      match_type,
      age_category,
      organization_name,
      venue_id,
      venue_name_snapshot,
      venue_address_snapshot,
      home_match_capability_snapshot,
      match_frame_count,
      starters_count,
      status,
      team_visibility_at,
      created_by_user_id,
      confirmed_by_user_id,
      confirmed_at,
      notes
    )
    select
      p_team_id,
      'DERIVED_FROM_MATCH',
      opponent_row.opponent_type,
      opponent_row.opponent_team_id,
      opponent_row.local_opponent_id,
      opponent_row.opponent_name,
      match_date_value,
      coalesce(match_time_value, now()::time),
      modality_value,
      match_type_value,
      age_category_value,
      nullif(btrim(coalesce(p_payload ->> 'organization_name', '')), ''),
      venue_id_value,
      nullif(btrim(coalesce(p_payload #>> '{venue,name_snapshot}', p_payload ->> 'venue_name_snapshot', '')), ''),
      nullif(btrim(coalesce(p_payload #>> '{venue,address_snapshot}', p_payload ->> 'venue_address_snapshot', '')), ''),
      t.home_match_capability,
      frame_count_value,
      starters_count_value,
      'RELEASED_TO_TEAM',
      now(),
      auth.uid(),
      auth.uid(),
      now(),
      nullif(btrim(coalesce(p_payload ->> 'notes', '')), '')
    from public.teams t
    where t.id = p_team_id
    returning * into scheduled_row;
  end if;

  insert into public.matches (
    team_id,
    scheduled_match_id,
    opponent_type,
    opponent_team_id,
    local_opponent_id,
    opponent_name_snapshot,
    venue_id,
    venue_name_snapshot,
    venue_address_snapshot,
    match_date,
    match_time,
    status,
    operation_phase,
    analysis_status,
    match_type,
    modality,
    age_category,
    organization_name,
    starters_count,
    frame_type,
    home_score,
    opponent_score,
    created_by_user_id,
    notes
  )
  values (
    p_team_id,
    scheduled_row.id,
    opponent_row.opponent_type::text::public.match_opponent_type,
    opponent_row.opponent_team_id,
    opponent_row.local_opponent_id,
    opponent_row.opponent_name,
    venue_id_value,
    nullif(btrim(coalesce(p_payload #>> '{venue,name_snapshot}', p_payload ->> 'venue_name_snapshot', '')), ''),
    nullif(btrim(coalesce(p_payload #>> '{venue,address_snapshot}', p_payload ->> 'venue_address_snapshot', '')), ''),
    match_date_value,
    match_time_value,
    'DRAFT',
    'READY_TO_START',
    'NOT_STARTED',
    match_type_value,
    modality_value,
    age_category_value,
    nullif(btrim(coalesce(p_payload ->> 'organization_name', '')), ''),
    starters_count_value,
    frame_value,
    coalesce(nullif(p_payload ->> 'home_score', '')::integer, 0),
    coalesce(nullif(p_payload ->> 'opponent_score', '')::integer, 0),
    auth.uid(),
    nullif(btrim(coalesce(p_payload ->> 'notes', '')), '')
  )
  returning * into match_row;

  return jsonb_build_object(
    'match', to_jsonb(match_row),
    'scheduled_match', case when scheduled_row.id is null then null else to_jsonb(scheduled_row) end
  );
end;
$$;

create or replace function public.cancel_match(
  p_match_id uuid,
  p_reason text default null
)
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

  if match_row.status = 'COMPLETED' then
    raise exception 'MATCH_ALREADY_COMPLETED'
      using errcode = '23514';
  end if;

  if match_row.status = 'CANCELLED' then
    return jsonb_build_object('match', to_jsonb(match_row));
  end if;

  update public.matches
  set status = 'CANCELLED',
      operation_phase = 'CANCELLED',
      cancelled_at = now(),
      cancelled_by_user_id = auth.uid(),
      notes = coalesce(nullif(btrim(p_reason), ''), notes)
  where id = p_match_id
  returning * into match_row;

  return jsonb_build_object('match', to_jsonb(match_row));
end;
$$;

create or replace function public.finish_match(
  p_match_id uuid
)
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

  if match_row.status = 'CANCELLED' then
    raise exception 'MATCH_CANCELLED'
      using errcode = '23514';
  end if;

  if match_row.status = 'COMPLETED' then
    return jsonb_build_object('match', to_jsonb(match_row));
  end if;

  update public.matches
  set status = 'COMPLETED',
      operation_phase = 'COMPLETED',
      ended_at = now(),
      analysis_status = coalesce(analysis_status, 'NOT_STARTED')
  where id = p_match_id
  returning * into match_row;

  return jsonb_build_object('match', to_jsonb(match_row));
end;
$$;

revoke execute on function public.get_default_starters_count(public.sport_modality) from public, anon;
grant execute on function public.get_default_starters_count(public.sport_modality) to authenticated;

revoke execute on function public.normalize_match_frame_type(text, integer) from public, anon;
grant execute on function public.normalize_match_frame_type(text, integer) to authenticated;

revoke execute on function public.resolve_schedule_opponent(uuid, jsonb) from public, anon, authenticated;

revoke execute on function public.create_scheduled_match(uuid, jsonb) from public, anon;
grant execute on function public.create_scheduled_match(uuid, jsonb) to authenticated;

revoke execute on function public.get_team_scheduled_matches(uuid, boolean) from public, anon;
grant execute on function public.get_team_scheduled_matches(uuid, boolean) to authenticated;

revoke execute on function public.update_scheduled_match(uuid, jsonb) from public, anon;
grant execute on function public.update_scheduled_match(uuid, jsonb) to authenticated;

revoke execute on function public.cancel_scheduled_match(uuid, text) from public, anon;
grant execute on function public.cancel_scheduled_match(uuid, text) to authenticated;

revoke execute on function public.release_scheduled_match(uuid, jsonb) from public, anon;
grant execute on function public.release_scheduled_match(uuid, jsonb) to authenticated;

revoke execute on function public.respond_scheduled_match_attendance(uuid, jsonb) from public, anon;
grant execute on function public.respond_scheduled_match_attendance(uuid, jsonb) to authenticated;

revoke execute on function public.respond_scheduled_match_attendance_on_behalf(uuid, uuid, jsonb) from public, anon;
grant execute on function public.respond_scheduled_match_attendance_on_behalf(uuid, uuid, jsonb) to authenticated;

revoke execute on function public.create_match_from_scheduled_match(uuid, jsonb) from public, anon;
grant execute on function public.create_match_from_scheduled_match(uuid, jsonb) to authenticated;

revoke execute on function public.create_direct_match(uuid, jsonb) from public, anon;
grant execute on function public.create_direct_match(uuid, jsonb) to authenticated;

revoke execute on function public.cancel_match(uuid, text) from public, anon;
grant execute on function public.cancel_match(uuid, text) to authenticated;

revoke execute on function public.finish_match(uuid) from public, anon;
grant execute on function public.finish_match(uuid) to authenticated;
