-- Evolves scheduled matches into a per-team agenda feed.
-- Key changes:
-- - scheduled/match age categories now reuse team_squad_age_category.
-- - scheduled/matches carry gender_category.
-- - APP_TEAM schedules get a counterpart row for the opponent team.
-- - get_team_scheduled_matches now returns UI-ready schedule card aggregates.

create or replace function public.normalize_schedule_age_category(p_value text)
returns public.team_squad_age_category
language sql
stable
set search_path = public, pg_temp
as $$
  select case nullif(btrim(coalesce(p_value, '')), '')
    when null then null
    when 'OPEN' then 'ADULT'::public.team_squad_age_category
    when 'YOUTH' then 'SUB_17'::public.team_squad_age_category
    when 'U17' then 'SUB_17'::public.team_squad_age_category
    when 'U20' then 'SUB_20'::public.team_squad_age_category
    when 'O35' then 'ADULT'::public.team_squad_age_category
    when 'O40' then 'ADULT'::public.team_squad_age_category
    when 'O50' then 'ADULT'::public.team_squad_age_category
    when 'O55' then 'ADULT'::public.team_squad_age_category
    else p_value::public.team_squad_age_category
  end;
$$;

revoke execute on function public.normalize_schedule_age_category(text) from public, anon, authenticated;

create or replace function public.resolve_schedule_gender_category(
  p_team_id uuid,
  p_modality public.sport_modality,
  p_age_category public.team_squad_age_category,
  p_payload jsonb
)
returns public.team_squad_gender_category
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  payload_gender public.team_squad_gender_category;
  inferred_gender public.team_squad_gender_category;
begin
  if p_payload ? 'gender_category' and nullif(p_payload ->> 'gender_category', '') is not null then
    payload_gender := (p_payload ->> 'gender_category')::public.team_squad_gender_category;
    return payload_gender;
  end if;

  select ts.gender_category
    into inferred_gender
  from public.team_squads ts
  where ts.team_id = p_team_id
    and ts.status = 'ACTIVE'
    and ts.modality = p_modality
    and (p_age_category is null or ts.age_category = p_age_category)
  order by case ts.gender_category
    when 'MALE' then 1
    when 'FEMALE' then 2
    when 'MIXED' then 3
    else 4
  end, ts.display_order, ts.created_at
  limit 1;

  return coalesce(inferred_gender, 'NOT_APPLICABLE'::public.team_squad_gender_category);
end;
$$;

revoke execute on function public.resolve_schedule_gender_category(uuid, public.sport_modality, public.team_squad_age_category, jsonb) from public, anon, authenticated;

alter table public.scheduled_matches
  add column if not exists schedule_group_id uuid,
  add column if not exists counterpart_scheduled_match_id uuid,
  add column if not exists gender_category public.team_squad_gender_category;

alter table public.matches
  add column if not exists gender_category public.team_squad_gender_category;

update public.scheduled_matches
set schedule_group_id = coalesce(schedule_group_id, gen_random_uuid())
where schedule_group_id is null;

alter table public.scheduled_matches
  alter column schedule_group_id set not null;

alter table public.scheduled_matches
  alter column schedule_group_id set default gen_random_uuid();

alter table public.scheduled_matches
  alter column age_category type public.team_squad_age_category
  using public.normalize_schedule_age_category(age_category::text);

alter table public.matches
  alter column age_category type public.team_squad_age_category
  using public.normalize_schedule_age_category(age_category::text);

update public.scheduled_matches sm
set age_category = coalesce(sm.age_category, 'ADULT'::public.team_squad_age_category),
    gender_category = coalesce(
      sm.gender_category,
      public.resolve_schedule_gender_category(
        sm.team_id,
        sm.modality,
        coalesce(sm.age_category, 'ADULT'::public.team_squad_age_category),
        '{}'::jsonb
      )
    )
where sm.age_category is null
   or sm.gender_category is null;

update public.matches m
set age_category = coalesce(m.age_category, sm.age_category, 'ADULT'::public.team_squad_age_category),
    gender_category = coalesce(
      m.gender_category,
      sm.gender_category,
      public.resolve_schedule_gender_category(
        m.team_id,
        m.modality,
        coalesce(m.age_category, sm.age_category, 'ADULT'::public.team_squad_age_category),
        '{}'::jsonb
      )
    )
from public.scheduled_matches sm
where m.scheduled_match_id = sm.id
  and (m.age_category is null or m.gender_category is null);

update public.matches m
set age_category = coalesce(m.age_category, 'ADULT'::public.team_squad_age_category),
    gender_category = coalesce(
      m.gender_category,
      public.resolve_schedule_gender_category(
        m.team_id,
        m.modality,
        coalesce(m.age_category, 'ADULT'::public.team_squad_age_category),
        '{}'::jsonb
      )
    )
where m.scheduled_match_id is null
  and (m.age_category is null or m.gender_category is null);

alter table public.scheduled_matches
  alter column age_category set not null,
  alter column gender_category set not null;

alter table public.matches
  alter column age_category set not null,
  alter column gender_category set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'scheduled_matches_counterpart_scheduled_match_id_fkey'
      and conrelid = 'public.scheduled_matches'::regclass
  ) then
    alter table public.scheduled_matches
      add constraint scheduled_matches_counterpart_scheduled_match_id_fkey
      foreign key (counterpart_scheduled_match_id)
      references public.scheduled_matches(id)
      on update cascade
      on delete set null;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'ck_scheduled_matches_counterpart_not_self'
      and conrelid = 'public.scheduled_matches'::regclass
  ) then
    alter table public.scheduled_matches
      add constraint ck_scheduled_matches_counterpart_not_self
      check (counterpart_scheduled_match_id is null or counterpart_scheduled_match_id <> id);
  end if;
end;
$$;

create index if not exists idx_scheduled_matches_schedule_group_id
  on public.scheduled_matches(schedule_group_id);

create index if not exists idx_scheduled_matches_counterpart_id
  on public.scheduled_matches(counterpart_scheduled_match_id);

create index if not exists idx_scheduled_matches_team_context
  on public.scheduled_matches(team_id, modality, age_category, gender_category, match_date);

create unique index if not exists uq_scheduled_matches_counterpart_id
  on public.scheduled_matches(counterpart_scheduled_match_id)
  where counterpart_scheduled_match_id is not null;

create or replace function public.sync_scheduled_match_counterpart(p_scheduled_match_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  source_row public.scheduled_matches%rowtype;
  mirror_row public.scheduled_matches%rowtype;
  source_team public.teams%rowtype;
  opponent_team public.teams%rowtype;
  group_id_value uuid;
begin
  select *
    into source_row
  from public.scheduled_matches
  where id = p_scheduled_match_id
  for update;

  if not found then
    return null;
  end if;

  if source_row.opponent_type <> 'APP_TEAM' or source_row.opponent_team_id is null then
    return null;
  end if;

  select *
    into source_team
  from public.teams
  where id = source_row.team_id;

  select *
    into opponent_team
  from public.teams
  where id = source_row.opponent_team_id;

  if source_team.id is null or opponent_team.id is null then
    return null;
  end if;

  group_id_value := coalesce(source_row.schedule_group_id, gen_random_uuid());

  if source_row.counterpart_scheduled_match_id is not null then
    select *
      into mirror_row
    from public.scheduled_matches
    where id = source_row.counterpart_scheduled_match_id
    for update;
  end if;

  if mirror_row.id is null then
    insert into public.scheduled_matches (
      team_id,
      schedule_group_id,
      counterpart_scheduled_match_id,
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
      gender_category,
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
      cancelled_by_user_id,
      cancelled_at,
      notes
    )
    values (
      source_row.opponent_team_id,
      group_id_value,
      source_row.id,
      source_row.origin_type,
      'APP_TEAM',
      source_row.team_id,
      null,
      source_team.name,
      source_row.match_date,
      source_row.match_time,
      source_row.modality,
      source_row.match_type,
      source_row.age_category,
      source_row.gender_category,
      source_row.organization_name,
      source_row.venue_id,
      source_row.venue_name_snapshot,
      source_row.venue_address_snapshot,
      opponent_team.home_match_capability,
      source_row.match_frame_count,
      source_row.starters_count,
      source_row.status,
      source_row.team_visibility_at,
      source_row.publish_match_announcement,
      source_row.announcement_publish_at,
      source_row.announcement_platforms,
      source_row.created_by_user_id,
      source_row.confirmed_by_user_id,
      source_row.confirmed_at,
      source_row.cancelled_by_user_id,
      source_row.cancelled_at,
      source_row.notes
    )
    returning * into mirror_row;
  else
    update public.scheduled_matches
    set team_id = source_row.opponent_team_id,
        schedule_group_id = group_id_value,
        counterpart_scheduled_match_id = source_row.id,
        origin_type = source_row.origin_type,
        opponent_type = 'APP_TEAM',
        opponent_team_id = source_row.team_id,
        local_opponent_id = null,
        opponent_name = source_team.name,
        match_date = source_row.match_date,
        match_time = source_row.match_time,
        modality = source_row.modality,
        match_type = source_row.match_type,
        age_category = source_row.age_category,
        gender_category = source_row.gender_category,
        organization_name = source_row.organization_name,
        venue_id = source_row.venue_id,
        venue_name_snapshot = source_row.venue_name_snapshot,
        venue_address_snapshot = source_row.venue_address_snapshot,
        home_match_capability_snapshot = opponent_team.home_match_capability,
        match_frame_count = source_row.match_frame_count,
        starters_count = source_row.starters_count,
        status = source_row.status,
        team_visibility_at = source_row.team_visibility_at,
        publish_match_announcement = source_row.publish_match_announcement,
        announcement_publish_at = source_row.announcement_publish_at,
        announcement_platforms = source_row.announcement_platforms,
        confirmed_by_user_id = source_row.confirmed_by_user_id,
        confirmed_at = source_row.confirmed_at,
        cancelled_by_user_id = source_row.cancelled_by_user_id,
        cancelled_at = source_row.cancelled_at,
        notes = source_row.notes
    where id = mirror_row.id
    returning * into mirror_row;
  end if;

  update public.scheduled_matches
  set schedule_group_id = group_id_value,
      counterpart_scheduled_match_id = mirror_row.id
  where id = source_row.id;

  return mirror_row.id;
end;
$$;

revoke execute on function public.sync_scheduled_match_counterpart(uuid) from public, anon, authenticated;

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
  age_category_value public.team_squad_age_category;
  gender_category_value public.team_squad_gender_category;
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
  counterpart_id_value uuid;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  if not public.is_team_manager(p_team_id) then raise exception 'TEAM_MANAGER_REQUIRED' using errcode = '42501'; end if;

  match_date_value := nullif(p_payload ->> 'match_date', '')::date;
  match_time_value := nullif(p_payload ->> 'match_time', '')::time;
  modality_value := (p_payload ->> 'modality')::public.sport_modality;

  if p_payload ? 'match_type' and nullif(p_payload ->> 'match_type', '') is not null then
    match_type_value := (p_payload ->> 'match_type')::public.scheduled_match_type;
  end if;

  if p_payload ? 'age_category' and nullif(p_payload ->> 'age_category', '') is not null then
    age_category_value := public.normalize_schedule_age_category(p_payload ->> 'age_category');
  else
    age_category_value := 'ADULT';
  end if;

  gender_category_value := public.resolve_schedule_gender_category(p_team_id, modality_value, age_category_value, p_payload);

  if p_payload ? 'match_frame_count' then frame_count_value := (p_payload ->> 'match_frame_count')::integer; end if;
  if frame_count_value not in (1, 2) then raise exception 'INVALID_MATCH_FRAME_COUNT' using errcode = '23514'; end if;

  starters_count_value := coalesce(nullif(p_payload ->> 'starters_count', '')::integer, public.get_default_starters_count(modality_value));
  if starters_count_value <= 0 then raise exception 'INVALID_STARTERS_COUNT' using errcode = '23514'; end if;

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

  if nullif(p_payload #>> '{venue,venue_id}', '') is not null then venue_id_value := (p_payload #>> '{venue,venue_id}')::uuid;
  elsif nullif(p_payload ->> 'venue_id', '') is not null then venue_id_value := (p_payload ->> 'venue_id')::uuid; end if;

  select t.home_match_capability into home_capability_value from public.teams t where t.id = p_team_id;
  if home_capability_value is null then raise exception 'TEAM_NOT_FOUND' using errcode = '23503'; end if;

  select * into opponent_row from public.resolve_schedule_opponent(p_team_id, coalesce(p_payload -> 'opponent', '{}'::jsonb));

  insert into public.scheduled_matches (
    team_id, origin_type, opponent_type, opponent_team_id, local_opponent_id, opponent_name,
    match_date, match_time, modality, match_type, age_category, gender_category, organization_name,
    venue_id, venue_name_snapshot, venue_address_snapshot, home_match_capability_snapshot,
    match_frame_count, starters_count, status, team_visibility_at, publish_match_announcement,
    announcement_publish_at, announcement_platforms, created_by_user_id, confirmed_by_user_id,
    confirmed_at, notes
  ) values (
    p_team_id, 'PLANNED', opponent_row.opponent_type, opponent_row.opponent_team_id, opponent_row.local_opponent_id, opponent_row.opponent_name,
    match_date_value, match_time_value, modality_value, match_type_value, age_category_value, gender_category_value,
    nullif(btrim(coalesce(p_payload ->> 'organization_name', '')), ''), venue_id_value,
    nullif(btrim(coalesce(p_payload #>> '{venue,name_snapshot}', p_payload ->> 'venue_name_snapshot', '')), ''),
    nullif(btrim(coalesce(p_payload #>> '{venue,address_snapshot}', p_payload ->> 'venue_address_snapshot', '')), ''),
    home_capability_value, frame_count_value, starters_count_value, status_value, visibility_at_value,
    coalesce((p_payload #>> '{announcement,publish_match_announcement}')::boolean, false),
    nullif(p_payload #>> '{announcement,announcement_publish_at}', '')::timestamptz,
    coalesce(p_payload #> '{announcement,platforms}', '[]'::jsonb),
    auth.uid(), case when confirmed_at_value is null then null else auth.uid() end,
    confirmed_at_value, nullif(btrim(coalesce(p_payload ->> 'notes', '')), '')
  ) returning * into scheduled_row;

  counterpart_id_value := public.sync_scheduled_match_counterpart(scheduled_row.id);

  select * into scheduled_row from public.scheduled_matches where id = scheduled_row.id;
  return jsonb_build_object(
    'scheduled_match', to_jsonb(scheduled_row),
    'counterpart_scheduled_match_id', counterpart_id_value
  );
end;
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
  age_category_value public.team_squad_age_category;
  gender_category_value public.team_squad_gender_category;
  status_value public.scheduled_match_status;
  frame_count_value integer;
  starters_count_value integer;
  visibility_at_value timestamptz;
  venue_id_value uuid;
  updated_row public.scheduled_matches%rowtype;
  counterpart_id_value uuid;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;

  select * into current_row from public.scheduled_matches where id = p_scheduled_match_id for update;
  if not found then raise exception 'SCHEDULED_MATCH_NOT_FOUND' using errcode = '23503'; end if;
  if current_row.status = 'CANCELLED' then raise exception 'SCHEDULED_MATCH_CANCELLED' using errcode = '23514'; end if;
  if not public.is_team_manager(current_row.team_id) then raise exception 'TEAM_MANAGER_REQUIRED' using errcode = '42501'; end if;

  modality_value := coalesce(nullif(p_payload ->> 'modality', '')::public.sport_modality, current_row.modality);
  match_type_value := coalesce(nullif(p_payload ->> 'match_type', '')::public.scheduled_match_type, current_row.match_type);
  age_category_value := case
    when p_payload ? 'age_category' then coalesce(public.normalize_schedule_age_category(p_payload ->> 'age_category'), current_row.age_category)
    else current_row.age_category
  end;
  gender_category_value := case
    when p_payload ? 'gender_category' then (p_payload ->> 'gender_category')::public.team_squad_gender_category
    else current_row.gender_category
  end;
  status_value := coalesce(nullif(coalesce(p_payload #>> '{visibility,status}', p_payload ->> 'status'), '')::public.scheduled_match_status, current_row.status);
  frame_count_value := coalesce(nullif(p_payload ->> 'match_frame_count', '')::integer, current_row.match_frame_count);
  if frame_count_value not in (1, 2) then raise exception 'INVALID_MATCH_FRAME_COUNT' using errcode = '23514'; end if;

  starters_count_value := coalesce(nullif(p_payload ->> 'starters_count', '')::integer, current_row.starters_count, public.get_default_starters_count(modality_value));
  if starters_count_value <= 0 then raise exception 'INVALID_STARTERS_COUNT' using errcode = '23514'; end if;

  visibility_at_value := coalesce(
    nullif(coalesce(p_payload #>> '{visibility,team_visibility_at}', p_payload ->> 'team_visibility_at'), '')::timestamptz,
    current_row.team_visibility_at,
    case when status_value in ('CONFIRMED_INTERNAL', 'RELEASED_TO_TEAM') then now() else null end
  );

  if nullif(p_payload #>> '{venue,venue_id}', '') is not null then venue_id_value := (p_payload #>> '{venue,venue_id}')::uuid;
  elsif nullif(p_payload ->> 'venue_id', '') is not null then venue_id_value := (p_payload ->> 'venue_id')::uuid;
  else venue_id_value := current_row.venue_id; end if;

  if p_payload ? 'opponent' then
    select * into opponent_row from public.resolve_schedule_opponent(current_row.team_id, coalesce(p_payload -> 'opponent', '{}'::jsonb));
  else
    select current_row.opponent_type as opponent_type, current_row.opponent_team_id as opponent_team_id, current_row.local_opponent_id as local_opponent_id, current_row.opponent_name as opponent_name into opponent_row;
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
      gender_category = gender_category_value,
      organization_name = case when p_payload ? 'organization_name' then nullif(btrim(coalesce(p_payload ->> 'organization_name', '')), '') else organization_name end,
      venue_id = venue_id_value,
      venue_name_snapshot = case when p_payload ? 'venue' or p_payload ? 'venue_name_snapshot' then nullif(btrim(coalesce(p_payload #>> '{venue,name_snapshot}', p_payload ->> 'venue_name_snapshot', '')), '') else venue_name_snapshot end,
      venue_address_snapshot = case when p_payload ? 'venue' or p_payload ? 'venue_address_snapshot' then nullif(btrim(coalesce(p_payload #>> '{venue,address_snapshot}', p_payload ->> 'venue_address_snapshot', '')), '') else venue_address_snapshot end,
      match_frame_count = frame_count_value,
      starters_count = starters_count_value,
      status = status_value,
      team_visibility_at = visibility_at_value,
      publish_match_announcement = case when p_payload ? 'announcement' then coalesce((p_payload #>> '{announcement,publish_match_announcement}')::boolean, false) else publish_match_announcement end,
      announcement_publish_at = case when p_payload ? 'announcement' then nullif(p_payload #>> '{announcement,announcement_publish_at}', '')::timestamptz else announcement_publish_at end,
      announcement_platforms = case when p_payload ? 'announcement' then coalesce(p_payload #> '{announcement,platforms}', '[]'::jsonb) else announcement_platforms end,
      confirmed_by_user_id = case when status_value in ('CONFIRMED_INTERNAL', 'RELEASED_TO_TEAM') then coalesce(confirmed_by_user_id, auth.uid()) else confirmed_by_user_id end,
      confirmed_at = case when status_value in ('CONFIRMED_INTERNAL', 'RELEASED_TO_TEAM') then coalesce(confirmed_at, now()) else confirmed_at end,
      notes = case when p_payload ? 'notes' then nullif(btrim(coalesce(p_payload ->> 'notes', '')), '') else notes end
  where id = p_scheduled_match_id
  returning * into updated_row;

  counterpart_id_value := public.sync_scheduled_match_counterpart(updated_row.id);

  update public.matches m
  set starters_count = updated_row.starters_count,
      match_date = updated_row.match_date,
      match_time = updated_row.match_time,
      match_type = updated_row.match_type,
      modality = updated_row.modality,
      age_category = updated_row.age_category,
      gender_category = updated_row.gender_category,
      venue_id = updated_row.venue_id,
      venue_name_snapshot = updated_row.venue_name_snapshot,
      venue_address_snapshot = updated_row.venue_address_snapshot,
      organization_name = updated_row.organization_name
  where m.scheduled_match_id in (updated_row.id, counterpart_id_value)
    and m.status = 'DRAFT';

  select * into updated_row from public.scheduled_matches where id = updated_row.id;
  return jsonb_build_object('scheduled_match', to_jsonb(updated_row), 'counterpart_scheduled_match_id', counterpart_id_value);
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
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;

  select * into scheduled_row from public.scheduled_matches where id = p_scheduled_match_id for update;
  if not found then raise exception 'SCHEDULED_MATCH_NOT_FOUND' using errcode = '23503'; end if;
  if not public.is_team_manager(scheduled_row.team_id) then raise exception 'TEAM_MANAGER_REQUIRED' using errcode = '42501'; end if;

  if scheduled_row.status <> 'CANCELLED' then
    update public.scheduled_matches
    set status = 'CANCELLED',
        cancelled_by_user_id = auth.uid(),
        cancelled_at = now(),
        notes = coalesce(nullif(btrim(p_reason), ''), notes)
    where id = scheduled_row.id
       or id = scheduled_row.counterpart_scheduled_match_id;

    select * into scheduled_row from public.scheduled_matches where id = p_scheduled_match_id;
  end if;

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
  counterpart_id_value uuid;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  select * into scheduled_row from public.scheduled_matches where id = p_scheduled_match_id for update;
  if not found then raise exception 'SCHEDULED_MATCH_NOT_FOUND' using errcode = '23503'; end if;
  if not public.is_team_manager(scheduled_row.team_id) then raise exception 'TEAM_MANAGER_REQUIRED' using errcode = '42501'; end if;
  if scheduled_row.status = 'CANCELLED' then raise exception 'SCHEDULED_MATCH_CANCELLED' using errcode = '23514'; end if;

  if coalesce((p_payload ->> 'release_now')::boolean, false) then visibility_at_value := now();
  else visibility_at_value := coalesce(nullif(p_payload ->> 'team_visibility_at', '')::timestamptz, now()); end if;

  update public.scheduled_matches
  set status = 'RELEASED_TO_TEAM',
      team_visibility_at = visibility_at_value,
      confirmed_by_user_id = coalesce(confirmed_by_user_id, auth.uid()),
      confirmed_at = coalesce(confirmed_at, now())
  where id = p_scheduled_match_id
  returning * into scheduled_row;

  counterpart_id_value := public.sync_scheduled_match_counterpart(scheduled_row.id);

  select * into scheduled_row from public.scheduled_matches where id = scheduled_row.id;
  return jsonb_build_object('scheduled_match', to_jsonb(scheduled_row), 'counterpart_scheduled_match_id', counterpart_id_value);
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
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  select * into scheduled_row from public.scheduled_matches where id = p_scheduled_match_id for update;
  if not found then raise exception 'SCHEDULED_MATCH_NOT_FOUND' using errcode = '23503'; end if;
  if not public.is_team_manager(scheduled_row.team_id) then raise exception 'TEAM_MANAGER_REQUIRED' using errcode = '42501'; end if;
  if scheduled_row.status = 'CANCELLED' then raise exception 'SCHEDULED_MATCH_CANCELLED' using errcode = '23514'; end if;

  frame_value := public.normalize_match_frame_type(p_payload ->> 'frame_type', scheduled_row.match_frame_count);

  insert into public.matches (
    team_id, scheduled_match_id, opponent_type, opponent_team_id, local_opponent_id, opponent_name_snapshot,
    venue_id, venue_name_snapshot, venue_address_snapshot, match_date, match_time, status, operation_phase,
    analysis_status, match_type, modality, age_category, gender_category, organization_name, starters_count,
    frame_type, created_by_user_id, notes
  ) values (
    scheduled_row.team_id, scheduled_row.id, scheduled_row.opponent_type::text::public.match_opponent_type,
    scheduled_row.opponent_team_id, scheduled_row.local_opponent_id, scheduled_row.opponent_name,
    scheduled_row.venue_id, scheduled_row.venue_name_snapshot, scheduled_row.venue_address_snapshot,
    scheduled_row.match_date, scheduled_row.match_time, 'DRAFT', 'READY_TO_START', 'NOT_STARTED',
    scheduled_row.match_type, scheduled_row.modality, scheduled_row.age_category, scheduled_row.gender_category,
    scheduled_row.organization_name, scheduled_row.starters_count, frame_value, auth.uid(),
    nullif(btrim(coalesce(p_payload ->> 'notes', '')), '')
  ) returning * into match_row;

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
  age_category_value public.team_squad_age_category;
  gender_category_value public.team_squad_gender_category;
  frame_count_value integer := 1;
  frame_value public.match_frame_type;
  starters_count_value integer;
  match_date_value date;
  match_time_value time;
  venue_id_value uuid;
  scheduled_row public.scheduled_matches%rowtype;
  match_row public.matches%rowtype;
  derive_schedule_value boolean := true;
  counterpart_id_value uuid;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  if not public.is_team_manager(p_team_id) then raise exception 'TEAM_MANAGER_REQUIRED' using errcode = '42501'; end if;

  match_date_value := nullif(p_payload ->> 'match_date', '')::date;
  match_time_value := nullif(p_payload ->> 'match_time', '')::time;
  modality_value := (p_payload ->> 'modality')::public.sport_modality;
  if p_payload ? 'match_type' and nullif(p_payload ->> 'match_type', '') is not null then match_type_value := (p_payload ->> 'match_type')::public.scheduled_match_type; end if;
  age_category_value := coalesce(public.normalize_schedule_age_category(p_payload ->> 'age_category'), 'ADULT');
  gender_category_value := public.resolve_schedule_gender_category(p_team_id, modality_value, age_category_value, p_payload);
  if p_payload ? 'match_frame_count' then frame_count_value := (p_payload ->> 'match_frame_count')::integer; end if;

  starters_count_value := coalesce(nullif(p_payload ->> 'starters_count', '')::integer, public.get_default_starters_count(modality_value));
  frame_value := public.normalize_match_frame_type(p_payload ->> 'frame_type', frame_count_value);
  if p_payload ? 'derive_schedule' then derive_schedule_value := coalesce((p_payload ->> 'derive_schedule')::boolean, true); end if;

  if nullif(p_payload #>> '{venue,venue_id}', '') is not null then venue_id_value := (p_payload #>> '{venue,venue_id}')::uuid;
  elsif nullif(p_payload ->> 'venue_id', '') is not null then venue_id_value := (p_payload ->> 'venue_id')::uuid; end if;

  select * into opponent_row from public.resolve_schedule_opponent(p_team_id, coalesce(p_payload -> 'opponent', '{}'::jsonb));

  if derive_schedule_value then
    insert into public.scheduled_matches (
      team_id, origin_type, opponent_type, opponent_team_id, local_opponent_id, opponent_name,
      match_date, match_time, modality, match_type, age_category, gender_category, organization_name,
      venue_id, venue_name_snapshot, venue_address_snapshot, home_match_capability_snapshot,
      match_frame_count, starters_count, status, team_visibility_at, created_by_user_id,
      confirmed_by_user_id, confirmed_at, notes
    )
    select p_team_id, 'DERIVED_FROM_MATCH', opponent_row.opponent_type, opponent_row.opponent_team_id,
      opponent_row.local_opponent_id, opponent_row.opponent_name, match_date_value,
      coalesce(match_time_value, now()::time), modality_value, match_type_value, age_category_value,
      gender_category_value, nullif(btrim(coalesce(p_payload ->> 'organization_name', '')), ''),
      venue_id_value,
      nullif(btrim(coalesce(p_payload #>> '{venue,name_snapshot}', p_payload ->> 'venue_name_snapshot', '')), ''),
      nullif(btrim(coalesce(p_payload #>> '{venue,address_snapshot}', p_payload ->> 'venue_address_snapshot', '')), ''),
      t.home_match_capability, frame_count_value, starters_count_value, 'RELEASED_TO_TEAM', now(),
      auth.uid(), auth.uid(), now(), nullif(btrim(coalesce(p_payload ->> 'notes', '')), '')
    from public.teams t where t.id = p_team_id
    returning * into scheduled_row;

    counterpart_id_value := public.sync_scheduled_match_counterpart(scheduled_row.id);
    select * into scheduled_row from public.scheduled_matches where id = scheduled_row.id;
  end if;

  insert into public.matches (
    team_id, scheduled_match_id, opponent_type, opponent_team_id, local_opponent_id, opponent_name_snapshot,
    venue_id, venue_name_snapshot, venue_address_snapshot, match_date, match_time, status, operation_phase,
    analysis_status, match_type, modality, age_category, gender_category, organization_name, starters_count,
    frame_type, home_score, opponent_score, created_by_user_id, notes
  ) values (
    p_team_id, scheduled_row.id, opponent_row.opponent_type::text::public.match_opponent_type,
    opponent_row.opponent_team_id, opponent_row.local_opponent_id, opponent_row.opponent_name,
    venue_id_value, nullif(btrim(coalesce(p_payload #>> '{venue,name_snapshot}', p_payload ->> 'venue_name_snapshot', '')), ''),
    nullif(btrim(coalesce(p_payload #>> '{venue,address_snapshot}', p_payload ->> 'venue_address_snapshot', '')), ''),
    match_date_value, match_time_value, 'DRAFT', 'READY_TO_START', 'NOT_STARTED', match_type_value,
    modality_value, age_category_value, gender_category_value,
    nullif(btrim(coalesce(p_payload ->> 'organization_name', '')), ''), starters_count_value,
    frame_value, coalesce(nullif(p_payload ->> 'home_score', '')::integer, 0),
    coalesce(nullif(p_payload ->> 'opponent_score', '')::integer, 0), auth.uid(),
    nullif(btrim(coalesce(p_payload ->> 'notes', '')), '')
  ) returning * into match_row;

  return jsonb_build_object(
    'match', to_jsonb(match_row),
    'scheduled_match', case when scheduled_row.id is null then null else to_jsonb(scheduled_row) end,
    'counterpart_scheduled_match_id', counterpart_id_value
  );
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
  with visible_schedules as (
    select sm.*
    from public.scheduled_matches sm
    where sm.team_id = p_team_id
      and public.is_team_member(p_team_id)
      and (p_include_cancelled or sm.status <> 'CANCELLED')
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'scheduled_match', to_jsonb(sm),
        'home_team_summary', jsonb_build_object(
          'id', home_team.id,
          'name', home_team.name,
          'slug', home_team.slug,
          'crest_media_id', home_team.crest_media_id,
          'crest_url', home_media.public_url
        ),
        'opponent_summary', jsonb_build_object(
          'type', sm.opponent_type,
          'team_id', opponent_team.id,
          'local_opponent_id', sm.local_opponent_id,
          'name', coalesce(opponent_team.name, sm.opponent_name),
          'slug', opponent_team.slug,
          'crest_media_id', opponent_team.crest_media_id,
          'crest_url', opponent_media.public_url
        ),
        'venue_summary', jsonb_build_object(
          'venue_id', sm.venue_id,
          'name', sm.venue_name_snapshot,
          'address', sm.venue_address_snapshot
        ),
        'attendance_summary', coalesce(attendance.summary, jsonb_build_object(
          'going', 0,
          'maybe', 0,
          'not_going', 0,
          'going_not_playing', 0,
          'pending', 0,
          'eligible', 0
        )),
        'attendance_groups', coalesce(attendance.groups, jsonb_build_object(
          'going', '[]'::jsonb,
          'maybe', '[]'::jsonb,
          'not_going', '[]'::jsonb,
          'going_not_playing', '[]'::jsonb,
          'pending', '[]'::jsonb
        )),
        'linked_matches', coalesce(linked.matches, '[]'::jsonb)
      )
      order by sm.match_date asc, sm.match_time asc, sm.created_at asc
    ),
    '[]'::jsonb
  )
  from visible_schedules sm
  join public.teams home_team on home_team.id = sm.team_id
  left join public.media_assets home_media on home_media.id = home_team.crest_media_id
  left join public.teams opponent_team on opponent_team.id = sm.opponent_team_id
  left join public.media_assets opponent_media on opponent_media.id = opponent_team.crest_media_id
  left join lateral (
    with eligible as (
      select distinct eligible_members.team_member_id
      from (
        select tp.team_member_id
        from public.team_squads ts
        join public.team_squad_players tsp on tsp.team_squad_id = ts.id and tsp.status = 'ACTIVE'
        join public.team_players tp on tp.id = tsp.team_player_id and tp.status = 'ACTIVE'
        where ts.team_id = sm.team_id
          and ts.status = 'ACTIVE'
          and ts.modality = sm.modality
          and ts.age_category = sm.age_category
          and ts.gender_category = sm.gender_category
        union
        select tssa.team_member_id
        from public.team_squads ts
        join public.team_squad_staff_assignments tssa on tssa.team_squad_id = ts.id and tssa.status = 'ACTIVE'
        where ts.team_id = sm.team_id
          and ts.status = 'ACTIVE'
          and ts.modality = sm.modality
          and ts.age_category = sm.age_category
          and ts.gender_category = sm.gender_category
      ) eligible_members
    ),
    rows as (
      select
        tm.id as team_member_id,
        p.id as person_id,
        p.full_name,
        p.nickname,
        avatar.public_url as avatar_url,
        coalesce(mar.response_status, 'PENDING'::public.attendance_response_status) as response_status,
        mar.responded_at
      from eligible e
      join public.team_members tm on tm.id = e.team_member_id
      join public.persons p on p.id = tm.person_id
      left join public.media_assets avatar on avatar.id = p.avatar_media_id
      left join public.match_attendance_responses mar
        on mar.scheduled_match_id = sm.id
       and mar.team_member_id = tm.id
      where tm.membership_status = 'ACTIVE'
        and tm.merge_status = 'ACTIVE'
    ),
    packed as (
      select
        response_status,
        jsonb_agg(
          jsonb_build_object(
            'team_member_id', team_member_id,
            'person_id', person_id,
            'full_name', full_name,
            'nickname', nickname,
            'avatar_url', avatar_url,
            'responded_at', responded_at
          )
          order by full_name
        ) as members,
        count(*) as member_count
      from rows
      group by response_status
    )
    select
      jsonb_build_object(
        'going', coalesce(sum(member_count) filter (where response_status = 'GOING'), 0),
        'maybe', coalesce(sum(member_count) filter (where response_status = 'MAYBE'), 0),
        'not_going', coalesce(sum(member_count) filter (where response_status in ('NOT_GOING', 'CONFIRMED_NO_SHOW')), 0),
        'going_not_playing', coalesce(sum(member_count) filter (where response_status = 'GOING_NOT_PLAYING'), 0),
        'pending', coalesce(sum(member_count) filter (where response_status = 'PENDING'), 0),
        'eligible', coalesce(sum(member_count), 0)
      ) as summary,
      jsonb_build_object(
        'going', coalesce((select members from packed where response_status = 'GOING'), '[]'::jsonb),
        'maybe', coalesce((select members from packed where response_status = 'MAYBE'), '[]'::jsonb),
        'not_going', coalesce((
          select jsonb_agg(member)
          from (
            select jsonb_array_elements(members) as member
            from packed
            where response_status in ('NOT_GOING', 'CONFIRMED_NO_SHOW')
          ) not_going_rows
        ), '[]'::jsonb),
        'going_not_playing', coalesce((select members from packed where response_status = 'GOING_NOT_PLAYING'), '[]'::jsonb),
        'pending', coalesce((select members from packed where response_status = 'PENDING'), '[]'::jsonb)
      ) as groups
    from packed
  ) attendance on true
  left join lateral (
    select jsonb_agg(to_jsonb(m) order by m.created_at asc) as matches
    from public.matches m
    where m.scheduled_match_id = sm.id
  ) linked on true;
$$;

do $$
declare
  schedule_record record;
begin
  for schedule_record in
    select id
    from public.scheduled_matches
    where opponent_type = 'APP_TEAM'
      and opponent_team_id is not null
      and counterpart_scheduled_match_id is null
  loop
    perform public.sync_scheduled_match_counterpart(schedule_record.id);
  end loop;
end;
$$;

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

revoke execute on function public.create_match_from_scheduled_match(uuid, jsonb) from public, anon;
grant execute on function public.create_match_from_scheduled_match(uuid, jsonb) to authenticated;

revoke execute on function public.create_direct_match(uuid, jsonb) from public, anon;
grant execute on function public.create_direct_match(uuid, jsonb) to authenticated;
