do $$
begin
  create type public.operational_merge_status as enum (
    'ACTIVE',
    'MERGED',
    'DISABLED'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.person_claim_request_status as enum (
    'PENDING',
    'APPROVED',
    'REJECTED',
    'CANCELLED'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.person_claim_mode as enum (
    'CLAIM_PERSON_ONLY',
    'MERGE_OPERATIONAL_PLAYER'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.person_claim_merge_status as enum (
    'APPLIED',
    'REVERTED'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.person_claim_merge_item_operation as enum (
    'UPDATE',
    'INSERT',
    'DEACTIVATE',
    'DELETE'
  );
exception when duplicate_object then null;
end $$;

alter type public.notification_type add value if not exists 'TEAM_PERSON_CLAIM_REQUEST_CREATED';
alter type public.notification_type add value if not exists 'TEAM_PERSON_CLAIM_REQUEST_APPROVED';
alter type public.notification_type add value if not exists 'TEAM_PERSON_CLAIM_REQUEST_REJECTED';
alter type public.notification_type add value if not exists 'TEAM_PERSON_CLAIM_REQUEST_CANCELLED';

alter table public.persons
  add column if not exists merge_status public.operational_merge_status not null default 'ACTIVE',
  add column if not exists merged_into_person_id uuid references public.persons(id) on update cascade on delete restrict,
  add column if not exists merged_at timestamptz;

alter table public.players
  add column if not exists merge_status public.operational_merge_status not null default 'ACTIVE',
  add column if not exists merged_into_player_id uuid references public.players(id) on update cascade on delete restrict,
  add column if not exists merged_at timestamptz;

alter table public.team_members
  add column if not exists merge_status public.operational_merge_status not null default 'ACTIVE',
  add column if not exists merged_into_team_member_id uuid references public.team_members(id) on update cascade on delete restrict,
  add column if not exists merged_at timestamptz;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'ck_persons_merge_not_self'
      and conrelid = 'public.persons'::regclass
  ) then
    alter table public.persons
    add constraint ck_persons_merge_not_self
    check (merged_into_person_id is null or merged_into_person_id <> id);
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'ck_persons_merged_state_consistency'
      and conrelid = 'public.persons'::regclass
  ) then
    alter table public.persons
    add constraint ck_persons_merged_state_consistency
    check (
      (merge_status = 'MERGED' and merged_into_person_id is not null and merged_at is not null)
      or (merge_status <> 'MERGED')
    );
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'ck_players_merge_not_self'
      and conrelid = 'public.players'::regclass
  ) then
    alter table public.players
    add constraint ck_players_merge_not_self
    check (merged_into_player_id is null or merged_into_player_id <> id);
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'ck_players_merged_state_consistency'
      and conrelid = 'public.players'::regclass
  ) then
    alter table public.players
    add constraint ck_players_merged_state_consistency
    check (
      (merge_status = 'MERGED' and merged_into_player_id is not null and merged_at is not null)
      or (merge_status <> 'MERGED')
    );
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'ck_team_members_merge_not_self'
      and conrelid = 'public.team_members'::regclass
  ) then
    alter table public.team_members
    add constraint ck_team_members_merge_not_self
    check (merged_into_team_member_id is null or merged_into_team_member_id <> id);
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'ck_team_members_merged_state_consistency'
      and conrelid = 'public.team_members'::regclass
  ) then
    alter table public.team_members
    add constraint ck_team_members_merged_state_consistency
    check (
      (merge_status = 'MERGED' and merged_into_team_member_id is not null and merged_at is not null)
      or (merge_status <> 'MERGED')
    );
  end if;
end;
$$;

create index if not exists idx_persons_merge_status
  on public.persons (merge_status);

create index if not exists idx_persons_merged_into_person_id
  on public.persons (merged_into_person_id)
  where merged_into_person_id is not null;

create index if not exists idx_players_merge_status
  on public.players (merge_status);

create index if not exists idx_players_merged_into_player_id
  on public.players (merged_into_player_id)
  where merged_into_player_id is not null;

create index if not exists idx_team_members_merge_status
  on public.team_members (merge_status);

create index if not exists idx_team_members_merged_into_team_member_id
  on public.team_members (merged_into_team_member_id)
  where merged_into_team_member_id is not null;

create table if not exists public.person_claim_requests (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on update cascade on delete restrict,
  requester_user_id uuid not null references public.users(id) on update cascade on delete restrict,
  requester_person_id uuid not null references public.persons(id) on update cascade on delete restrict,
  source_person_id uuid not null references public.persons(id) on update cascade on delete restrict,
  source_player_id uuid references public.players(id) on update cascade on delete restrict,
  source_team_member_id uuid not null references public.team_members(id) on update cascade on delete restrict,
  source_team_player_id uuid references public.team_players(id) on update cascade on delete restrict,
  claim_mode public.person_claim_mode not null,
  status public.person_claim_request_status not null default 'PENDING',
  requested_at timestamptz not null default now(),
  cancelled_at timestamptz,
  cancelled_by_user_id uuid references public.users(id) on update cascade on delete set null,
  resolved_at timestamptz,
  resolved_by_user_id uuid references public.users(id) on update cascade on delete set null,
  rejection_reason text,
  requester_snapshot jsonb not null default '{}'::jsonb,
  source_snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ck_person_claim_requests_not_same_person check (requester_person_id <> source_person_id),
  constraint ck_person_claim_requests_rejection_reason_not_blank check (rejection_reason is null or btrim(rejection_reason) <> ''),
  constraint ck_person_claim_requests_cancelled_consistency check (
    (status = 'CANCELLED' and cancelled_at is not null and cancelled_by_user_id is not null)
    or (status <> 'CANCELLED')
  ),
  constraint ck_person_claim_requests_resolved_consistency check (
    (status in ('APPROVED', 'REJECTED') and resolved_at is not null and resolved_by_user_id is not null)
    or (status not in ('APPROVED', 'REJECTED'))
  ),
  constraint ck_person_claim_requests_pending_consistency check (
    (status = 'PENDING' and cancelled_at is null and resolved_at is null)
    or (status <> 'PENDING')
  )
);

drop trigger if exists trg_person_claim_requests_touch_updated_at on public.person_claim_requests;
create trigger trg_person_claim_requests_touch_updated_at
before update on public.person_claim_requests
for each row execute function public.touch_updated_at();

create unique index if not exists uq_person_claim_requests_pending_source
  on public.person_claim_requests (
    team_id,
    requester_user_id,
    source_person_id,
    coalesce(source_player_id, '00000000-0000-0000-0000-000000000000'::uuid)
  )
  where status = 'PENDING';

create index if not exists idx_person_claim_requests_team_id
  on public.person_claim_requests (team_id);

create index if not exists idx_person_claim_requests_requester_user_id
  on public.person_claim_requests (requester_user_id);

create index if not exists idx_person_claim_requests_source_person_id
  on public.person_claim_requests (source_person_id);

create index if not exists idx_person_claim_requests_status
  on public.person_claim_requests (status);

create table if not exists public.person_claim_request_notifications (
  id uuid primary key default gen_random_uuid(),
  claim_request_id uuid not null references public.person_claim_requests(id) on update cascade on delete cascade,
  notification_id uuid references public.notifications(id) on update cascade on delete set null,
  recipient_user_id uuid not null references public.users(id) on update cascade on delete cascade,
  recipient_role public.team_role,
  created_at timestamptz not null default now(),
  constraint uq_person_claim_request_notifications_recipient unique (claim_request_id, recipient_user_id)
);

create index if not exists idx_person_claim_request_notifications_claim_request_id
  on public.person_claim_request_notifications (claim_request_id);

create index if not exists idx_person_claim_request_notifications_recipient_user_id
  on public.person_claim_request_notifications (recipient_user_id);

create table if not exists public.person_claim_merges (
  id uuid primary key default gen_random_uuid(),
  claim_request_id uuid not null unique references public.person_claim_requests(id) on update cascade on delete restrict,
  team_id uuid not null references public.teams(id) on update cascade on delete restrict,
  source_person_id uuid not null references public.persons(id) on update cascade on delete restrict,
  target_person_id uuid not null references public.persons(id) on update cascade on delete restrict,
  source_player_id uuid references public.players(id) on update cascade on delete restrict,
  target_player_id uuid references public.players(id) on update cascade on delete restrict,
  source_team_member_id uuid not null references public.team_members(id) on update cascade on delete restrict,
  target_team_member_id uuid not null references public.team_members(id) on update cascade on delete restrict,
  requested_by_user_id uuid not null references public.users(id) on update cascade on delete restrict,
  approved_by_user_id uuid not null references public.users(id) on update cascade on delete restrict,
  status public.person_claim_merge_status not null default 'APPLIED',
  created_at timestamptz not null default now(),
  applied_at timestamptz not null default now(),
  reverted_at timestamptz,
  reverted_by_user_id uuid references public.users(id) on update cascade on delete set null,
  rollback_reason text,
  constraint ck_person_claim_merges_not_same_person check (source_person_id <> target_person_id),
  constraint ck_person_claim_merges_not_same_team_member check (source_team_member_id <> target_team_member_id),
  constraint ck_person_claim_merges_reverted_consistency check (
    (status = 'REVERTED' and reverted_at is not null and reverted_by_user_id is not null)
    or (status <> 'REVERTED')
  ),
  constraint ck_person_claim_merges_rollback_reason_not_blank check (rollback_reason is null or btrim(rollback_reason) <> '')
);

create index if not exists idx_person_claim_merges_team_id
  on public.person_claim_merges (team_id);

create index if not exists idx_person_claim_merges_source_person_id
  on public.person_claim_merges (source_person_id);

create index if not exists idx_person_claim_merges_target_person_id
  on public.person_claim_merges (target_person_id);

create index if not exists idx_person_claim_merges_status
  on public.person_claim_merges (status);

create table if not exists public.person_claim_merge_items (
  id uuid primary key default gen_random_uuid(),
  merge_id uuid not null references public.person_claim_merges(id) on update cascade on delete cascade,
  operation public.person_claim_merge_item_operation not null,
  table_name text not null,
  record_id uuid,
  record_pk jsonb not null default '{}'::jsonb,
  column_name text,
  old_value jsonb,
  new_value jsonb,
  applied_at timestamptz not null default now(),
  reverted_at timestamptz,
  constraint ck_person_claim_merge_items_table_name_not_blank check (btrim(table_name) <> ''),
  constraint ck_person_claim_merge_items_column_name_not_blank check (column_name is null or btrim(column_name) <> ''),
  constraint ck_person_claim_merge_items_record_reference check (record_id is not null or record_pk <> '{}'::jsonb)
);

create index if not exists idx_person_claim_merge_items_merge_id
  on public.person_claim_merge_items (merge_id);

create index if not exists idx_person_claim_merge_items_table_record
  on public.person_claim_merge_items (table_name, record_id);

create unique index if not exists uq_team_squad_player_frame_assignments_active_jersey
  on public.team_squad_player_frame_assignments (team_squad_id, frame_type, default_jersey_number)
  where status = 'ACTIVE' and default_jersey_number is not null;

alter table public.person_claim_requests enable row level security;
alter table public.person_claim_request_notifications enable row level security;
alter table public.person_claim_merges enable row level security;
alter table public.person_claim_merge_items enable row level security;

drop policy if exists "Claim request requester and recipients can read" on public.person_claim_requests;
create policy "Claim request requester and recipients can read"
on public.person_claim_requests for select
to authenticated
using (
  requester_user_id = auth.uid()
  or exists (
    select 1
    from public.person_claim_request_notifications pcrn
    where pcrn.claim_request_id = person_claim_requests.id
      and pcrn.recipient_user_id = auth.uid()
  )
);

drop policy if exists "Claim request recipients can read notification links" on public.person_claim_request_notifications;
create policy "Claim request recipients can read notification links"
on public.person_claim_request_notifications for select
to authenticated
using (recipient_user_id = auth.uid());

drop policy if exists "Claim merge participants can read" on public.person_claim_merges;
create policy "Claim merge participants can read"
on public.person_claim_merges for select
to authenticated
using (
  requested_by_user_id = auth.uid()
  or approved_by_user_id = auth.uid()
  or exists (
    select 1
    from public.person_claim_request_notifications pcrn
    where pcrn.claim_request_id = person_claim_merges.claim_request_id
      and pcrn.recipient_user_id = auth.uid()
  )
);

drop policy if exists "Claim merge item participants can read" on public.person_claim_merge_items;
create policy "Claim merge item participants can read"
on public.person_claim_merge_items for select
to authenticated
using (
  exists (
    select 1
    from public.person_claim_merges pcm
    left join public.person_claim_request_notifications pcrn
      on pcrn.claim_request_id = pcm.claim_request_id
      and pcrn.recipient_user_id = auth.uid()
    where pcm.id = person_claim_merge_items.merge_id
      and (
        pcm.requested_by_user_id = auth.uid()
        or pcm.approved_by_user_id = auth.uid()
        or pcrn.id is not null
      )
  )
);
