create table if not exists public.user_push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on update cascade on delete cascade,
  provider text not null,
  token text not null,
  platform text not null,
  device_id text,
  app_version text,
  enabled boolean not null default true,
  last_seen_at timestamptz not null default now(),
  disabled_at timestamptz,
  disabled_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ck_user_push_tokens_provider check (provider in ('EXPO')),
  constraint ck_user_push_tokens_platform check (platform in ('IOS', 'ANDROID', 'WEB', 'UNKNOWN')),
  constraint ck_user_push_tokens_token_not_blank check (btrim(token) <> ''),
  constraint ck_user_push_tokens_device_id_not_blank_when_present check (device_id is null or btrim(device_id) <> ''),
  constraint ck_user_push_tokens_app_version_not_blank_when_present check (app_version is null or btrim(app_version) <> ''),
  constraint ck_user_push_tokens_disabled_consistency check (
    (enabled = true and disabled_at is null)
    or (enabled = false)
  ),
  constraint uq_user_push_tokens_provider_token unique (provider, token)
);

drop trigger if exists trg_user_push_tokens_touch_updated_at on public.user_push_tokens;
create trigger trg_user_push_tokens_touch_updated_at
before update on public.user_push_tokens
for each row execute function public.touch_updated_at();

create index if not exists idx_user_push_tokens_user_enabled
  on public.user_push_tokens (user_id, enabled);

create index if not exists idx_user_push_tokens_last_seen_at
  on public.user_push_tokens (last_seen_at desc);

alter table public.user_push_tokens enable row level security;

drop policy if exists "Users can read their push tokens" on public.user_push_tokens;
create policy "Users can read their push tokens"
on public.user_push_tokens for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "Users can insert their push tokens" on public.user_push_tokens;
create policy "Users can insert their push tokens"
on public.user_push_tokens for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "Users can update their push tokens" on public.user_push_tokens;
create policy "Users can update their push tokens"
on public.user_push_tokens for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create table if not exists public.notification_push_outbox (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid not null references public.notifications(id) on update cascade on delete cascade,
  recipient_user_id uuid not null references public.users(id) on update cascade on delete cascade,
  provider text not null default 'EXPO',
  status text not null default 'PENDING',
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  last_attempt_at timestamptz,
  locked_at timestamptz,
  sent_at timestamptz,
  error_code text,
  error_message text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ck_notification_push_outbox_provider check (provider in ('EXPO')),
  constraint ck_notification_push_outbox_status check (status in ('PENDING', 'PROCESSING', 'SENT', 'FAILED', 'SKIPPED')),
  constraint ck_notification_push_outbox_attempts_non_negative check (attempts >= 0),
  constraint ck_notification_push_outbox_error_code_not_blank_when_present check (error_code is null or btrim(error_code) <> ''),
  constraint ck_notification_push_outbox_error_message_not_blank_when_present check (error_message is null or btrim(error_message) <> ''),
  constraint uq_notification_push_outbox_notification_provider unique (notification_id, provider)
);

drop trigger if exists trg_notification_push_outbox_touch_updated_at on public.notification_push_outbox;
create trigger trg_notification_push_outbox_touch_updated_at
before update on public.notification_push_outbox
for each row execute function public.touch_updated_at();

create index if not exists idx_notification_push_outbox_pending
  on public.notification_push_outbox (status, next_attempt_at, created_at)
  where status in ('PENDING', 'FAILED');

create index if not exists idx_notification_push_outbox_recipient
  on public.notification_push_outbox (recipient_user_id, created_at desc);

alter table public.notification_push_outbox enable row level security;

create or replace function public.upsert_my_push_token(
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  provider_value text := upper(nullif(btrim(coalesce(p_payload ->> 'provider', 'EXPO')), ''));
  token_value text := nullif(btrim(coalesce(p_payload ->> 'token', '')), '');
  platform_value text := upper(nullif(btrim(coalesce(p_payload ->> 'platform', 'UNKNOWN')), ''));
  push_token_row public.user_push_tokens%rowtype;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;

  if token_value is null then
    raise exception 'PUSH_TOKEN_REQUIRED' using errcode = '22023';
  end if;

  if provider_value is null then
    provider_value := 'EXPO';
  end if;

  if platform_value is null or platform_value not in ('IOS', 'ANDROID', 'WEB', 'UNKNOWN') then
    platform_value := 'UNKNOWN';
  end if;

  if provider_value not in ('EXPO') then
    raise exception 'UNSUPPORTED_PUSH_PROVIDER' using errcode = '22023';
  end if;

  insert into public.user_push_tokens (
    user_id,
    provider,
    token,
    platform,
    device_id,
    app_version,
    enabled,
    last_seen_at,
    disabled_at,
    disabled_reason
  )
  values (
    auth.uid(),
    provider_value,
    token_value,
    platform_value,
    nullif(btrim(coalesce(p_payload ->> 'device_id', '')), ''),
    nullif(btrim(coalesce(p_payload ->> 'app_version', '')), ''),
    true,
    now(),
    null,
    null
  )
  on conflict (provider, token)
  do update set
    user_id = excluded.user_id,
    platform = excluded.platform,
    device_id = excluded.device_id,
    app_version = excluded.app_version,
    enabled = true,
    last_seen_at = now(),
    disabled_at = null,
    disabled_reason = null,
    updated_at = now()
  returning * into push_token_row;

  return jsonb_build_object(
    'push_token_id', push_token_row.id,
    'enabled', push_token_row.enabled,
    'provider', push_token_row.provider,
    'platform', push_token_row.platform
  );
end;
$$;

create or replace function public.disable_my_push_token(
  p_token text,
  p_reason text default 'USER_DISABLED'
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  disabled_count integer := 0;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;

  update public.user_push_tokens
  set enabled = false,
      disabled_at = now(),
      disabled_reason = nullif(btrim(coalesce(p_reason, 'USER_DISABLED')), ''),
      updated_at = now()
  where user_id = auth.uid()
    and token = nullif(btrim(coalesce(p_token, '')), '');

  get diagnostics disabled_count = row_count;

  return jsonb_build_object('disabled_count', disabled_count);
end;
$$;

create or replace function public.enqueue_notification_push(
  p_notification_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  notification_row public.notifications%rowtype;
  outbox_id uuid;
begin
  select *
    into notification_row
  from public.notifications
  where id = p_notification_id;

  if not found then
    raise exception 'NOTIFICATION_NOT_FOUND' using errcode = '23503';
  end if;

  insert into public.notification_push_outbox (
    notification_id,
    recipient_user_id,
    provider,
    payload
  )
  values (
    notification_row.id,
    notification_row.recipient_user_id,
    'EXPO',
    jsonb_build_object(
      'notification_id', notification_row.id,
      'type', notification_row.type,
      'action_url', notification_row.action_url
    ) || coalesce(notification_row.payload, '{}'::jsonb)
  )
  on conflict (notification_id, provider)
  do update set
    recipient_user_id = excluded.recipient_user_id,
    payload = excluded.payload,
    updated_at = now()
  returning id into outbox_id;

  return outbox_id;
end;
$$;

create or replace function public.create_notification(
  p_recipient_user_id uuid,
  p_type public.notification_type,
  p_title text,
  p_body text default null,
  p_action_url text default null,
  p_payload jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  notification_id uuid;
begin
  insert into public.notifications (
    recipient_user_id,
    type,
    title,
    body,
    action_url,
    payload
  )
  values (
    p_recipient_user_id,
    p_type,
    btrim(p_title),
    nullif(btrim(coalesce(p_body, '')), ''),
    nullif(btrim(coalesce(p_action_url, '')), ''),
    coalesce(p_payload, '{}'::jsonb)
  )
  returning id into notification_id;

  perform public.enqueue_notification_push(notification_id);

  return notification_id;
end;
$$;

create or replace function public.claim_notification_push_outbox(
  p_limit integer default 50
)
returns table (
  outbox_id uuid,
  notification_id uuid,
  recipient_user_id uuid,
  notification_type text,
  title text,
  body text,
  action_url text,
  notification_payload jsonb,
  outbox_payload jsonb,
  tokens jsonb,
  attempts integer
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  return query
  with candidates as (
    select npo.id
    from public.notification_push_outbox npo
    where npo.status in ('PENDING', 'FAILED')
      and npo.next_attempt_at <= now()
      and npo.attempts < 5
    order by npo.created_at
    for update skip locked
    limit greatest(1, least(coalesce(p_limit, 50), 100))
  ),
  claimed as (
    update public.notification_push_outbox npo
    set status = 'PROCESSING',
        attempts = npo.attempts + 1,
        last_attempt_at = now(),
        locked_at = now(),
        updated_at = now()
    from candidates
    where npo.id = candidates.id
    returning npo.*
  )
  select
    claimed.id as outbox_id,
    n.id as notification_id,
    n.recipient_user_id,
    n.type::text as notification_type,
    n.title,
    n.body,
    n.action_url,
    n.payload as notification_payload,
    claimed.payload as outbox_payload,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', upt.id,
            'provider', upt.provider,
            'token', upt.token,
            'platform', upt.platform
          )
          order by upt.last_seen_at desc
        )
        from public.user_push_tokens upt
        where upt.user_id = n.recipient_user_id
          and upt.provider = claimed.provider
          and upt.enabled = true
      ),
      '[]'::jsonb
    ) as tokens,
    claimed.attempts
  from claimed
  join public.notifications n
    on n.id = claimed.notification_id
  order by claimed.created_at;
end;
$$;

create or replace function public.complete_notification_push_outbox(
  p_outbox_id uuid,
  p_status text,
  p_error_code text default null,
  p_error_message text default null,
  p_next_attempt_at timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  normalized_status text := upper(nullif(btrim(coalesce(p_status, '')), ''));
  outbox_row public.notification_push_outbox%rowtype;
begin
  if normalized_status not in ('SENT', 'FAILED', 'SKIPPED') then
    raise exception 'INVALID_PUSH_OUTBOX_STATUS' using errcode = '22023';
  end if;

  update public.notification_push_outbox
  set status = normalized_status,
      sent_at = case when normalized_status = 'SENT' then now() else sent_at end,
      locked_at = null,
      error_code = nullif(btrim(coalesce(p_error_code, '')), ''),
      error_message = nullif(btrim(coalesce(p_error_message, '')), ''),
      next_attempt_at = case
        when normalized_status = 'FAILED' then coalesce(p_next_attempt_at, now() + interval '15 minutes')
        else next_attempt_at
      end,
      updated_at = now()
  where id = p_outbox_id
  returning * into outbox_row;

  if outbox_row.id is null then
    raise exception 'PUSH_OUTBOX_NOT_FOUND' using errcode = '23503';
  end if;

  return jsonb_build_object(
    'outbox_id', outbox_row.id,
    'status', outbox_row.status,
    'attempts', outbox_row.attempts
  );
end;
$$;

create or replace function public.disable_push_tokens(
  p_provider text,
  p_tokens text[],
  p_reason text default 'PROVIDER_REJECTED'
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  disabled_count integer := 0;
begin
  update public.user_push_tokens
  set enabled = false,
      disabled_at = now(),
      disabled_reason = nullif(btrim(coalesce(p_reason, 'PROVIDER_REJECTED')), ''),
      updated_at = now()
  where provider = upper(nullif(btrim(coalesce(p_provider, 'EXPO')), ''))
    and token = any(coalesce(p_tokens, array[]::text[]));

  get diagnostics disabled_count = row_count;

  return jsonb_build_object('disabled_count', disabled_count);
end;
$$;

create or replace function public.send_scheduled_match_attendance_reminders(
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
  scope_value text := 'PENDING_AND_MAYBE';
  inserted_count integer := 0;
  target record;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;

  select *
    into scheduled_row
  from public.scheduled_matches
  where id = p_scheduled_match_id
  for update;

  if not found then
    raise exception 'SCHEDULED_MATCH_NOT_FOUND' using errcode = '23503';
  end if;

  if not public.is_team_manager(scheduled_row.team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED' using errcode = '42501';
  end if;

  if scheduled_row.status = 'CANCELLED' then
    raise exception 'SCHEDULED_MATCH_CANCELLED' using errcode = '23514';
  end if;

  scope_value := coalesce(nullif(p_payload ->> 'scope', ''), scope_value);

  if scope_value not in ('PENDING_ONLY', 'PENDING_AND_MAYBE', 'ALL_NOT_CONFIRMED') then
    raise exception 'INVALID_ATTENDANCE_REMINDER_SCOPE' using errcode = '22023';
  end if;

  for target in
    with eligible as (
      select distinct eligible_members.team_member_id
      from (
        select tp.team_member_id
        from public.team_squads ts
        join public.team_squad_players tsp
          on tsp.team_squad_id = ts.id
         and tsp.status = 'ACTIVE'
        join public.team_players tp
          on tp.id = tsp.team_player_id
         and tp.status = 'ACTIVE'
        where ts.team_id = scheduled_row.team_id
          and ts.status = 'ACTIVE'
          and ts.modality = scheduled_row.modality
          and ts.age_category = scheduled_row.age_category
          and ts.gender_category = scheduled_row.gender_category
        union
        select tssa.team_member_id
        from public.team_squads ts
        join public.team_squad_staff_assignments tssa
          on tssa.team_squad_id = ts.id
         and tssa.status = 'ACTIVE'
        where ts.team_id = scheduled_row.team_id
          and ts.status = 'ACTIVE'
          and ts.modality = scheduled_row.modality
          and ts.age_category = scheduled_row.age_category
          and ts.gender_category = scheduled_row.gender_category
      ) eligible_members
    )
    select
      u.id as recipient_user_id,
      tm.id as team_member_id,
      coalesce(mar.response_status, 'PENDING'::public.attendance_response_status) as response_status
    from eligible e
    join public.team_members tm
      on tm.id = e.team_member_id
     and tm.membership_status = 'ACTIVE'
     and tm.merge_status = 'ACTIVE'
    join public.users u
      on u.person_id = tm.person_id
    left join public.match_attendance_responses mar
      on mar.scheduled_match_id = scheduled_row.id
     and mar.team_member_id = tm.id
    where (
      scope_value = 'ALL_NOT_CONFIRMED'
      and coalesce(mar.response_status, 'PENDING'::public.attendance_response_status) <> 'GOING'
    )
    or (
      scope_value = 'PENDING_AND_MAYBE'
      and coalesce(mar.response_status, 'PENDING'::public.attendance_response_status) in ('PENDING', 'MAYBE')
    )
    or (
      scope_value = 'PENDING_ONLY'
      and coalesce(mar.response_status, 'PENDING'::public.attendance_response_status) = 'PENDING'
    )
  loop
    perform public.create_notification(
      target.recipient_user_id,
      'MATCH_REMINDER'::public.notification_type,
      'Confirme sua presenca',
      'Responda sua presenca para ' || scheduled_row.opponent_name || ' em ' || to_char(scheduled_row.match_date, 'DD/MM/YYYY') || ' as ' || to_char(scheduled_row.match_time, 'HH24:MI') || '.',
      '/team-schedule?scheduled_match_id=' || scheduled_row.id::text,
      jsonb_build_object(
        'scheduled_match_id', scheduled_row.id,
        'team_id', scheduled_row.team_id,
        'team_member_id', target.team_member_id,
        'opponent_name', scheduled_row.opponent_name,
        'match_date', scheduled_row.match_date,
        'match_time', scheduled_row.match_time,
        'scope', scope_value,
        'response_status', target.response_status,
        'notification_context', 'MATCH_REMINDER'
      )
    );

    inserted_count := inserted_count + 1;
  end loop;

  return jsonb_build_object(
    'scheduled_match_id', scheduled_row.id,
    'scope', scope_value,
    'notifications_created', inserted_count
  );
end;
$$;

revoke execute on function public.upsert_my_push_token(jsonb) from public, anon;
grant execute on function public.upsert_my_push_token(jsonb) to authenticated;

revoke execute on function public.disable_my_push_token(text, text) from public, anon;
grant execute on function public.disable_my_push_token(text, text) to authenticated;

revoke execute on function public.enqueue_notification_push(uuid) from public, anon, authenticated;
grant execute on function public.enqueue_notification_push(uuid) to service_role;

revoke execute on function public.create_notification(uuid, public.notification_type, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.create_notification(uuid, public.notification_type, text, text, text, jsonb) to service_role;

revoke execute on function public.claim_notification_push_outbox(integer) from public, anon, authenticated;
grant execute on function public.claim_notification_push_outbox(integer) to service_role;

revoke execute on function public.complete_notification_push_outbox(uuid, text, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.complete_notification_push_outbox(uuid, text, text, text, timestamptz) to service_role;

revoke execute on function public.disable_push_tokens(text, text[], text) from public, anon, authenticated;
grant execute on function public.disable_push_tokens(text, text[], text) to service_role;

revoke execute on function public.send_scheduled_match_attendance_reminders(uuid, jsonb) from public, anon;
grant execute on function public.send_scheduled_match_attendance_reminders(uuid, jsonb) to authenticated;
