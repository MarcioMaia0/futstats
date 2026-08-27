alter type public.notification_type add value if not exists 'TEAM_PRESIDENCY_ELECTION_OPENED';
alter type public.notification_type add value if not exists 'TEAM_PRESIDENCY_ELECTION_APPROVED';

do $$
begin
  if not exists (select 1 from pg_type where typnamespace = 'public'::regnamespace and typname = 'team_presidency_election_status') then
    create type public.team_presidency_election_status as enum (
      'PENDING',
      'APPROVED',
      'REJECTED',
      'CANCELLED',
      'EXPIRED'
    );
  end if;

  if not exists (select 1 from pg_type where typnamespace = 'public'::regnamespace and typname = 'team_presidency_election_vote') then
    create type public.team_presidency_election_vote as enum (
      'ACCEPTED',
      'REJECTED'
    );
  end if;
end;
$$;

create table if not exists public.team_presidency_elections (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on update cascade on delete cascade,
  candidate_team_member_id uuid not null references public.team_members(id) on update cascade on delete cascade,
  created_by_team_member_id uuid not null references public.team_members(id) on update cascade on delete cascade,
  status public.team_presidency_election_status not null default 'PENDING',
  opened_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '3 days'),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ck_team_presidency_elections_distinct_members check (candidate_team_member_id <> created_by_team_member_id),
  constraint ck_team_presidency_elections_expires_after_opened check (expires_at > opened_at),
  constraint ck_team_presidency_elections_resolved_status check (
    (status in ('APPROVED', 'REJECTED', 'CANCELLED', 'EXPIRED') and resolved_at is not null)
    or (status = 'PENDING' and resolved_at is null)
  )
);

drop trigger if exists trg_team_presidency_elections_touch_updated_at on public.team_presidency_elections;
create trigger trg_team_presidency_elections_touch_updated_at
before update on public.team_presidency_elections
for each row execute function public.touch_updated_at();

create unique index if not exists uq_team_presidency_elections_one_pending_per_team
  on public.team_presidency_elections (team_id)
  where status = 'PENDING';

create index if not exists idx_team_presidency_elections_team_id
  on public.team_presidency_elections (team_id);

create index if not exists idx_team_presidency_elections_candidate_team_member_id
  on public.team_presidency_elections (candidate_team_member_id);

create index if not exists idx_team_presidency_elections_created_by_team_member_id
  on public.team_presidency_elections (created_by_team_member_id);

create index if not exists idx_team_presidency_elections_status_expires_at
  on public.team_presidency_elections (status, expires_at);

create table if not exists public.team_presidency_election_votes (
  id uuid primary key default gen_random_uuid(),
  election_id uuid not null references public.team_presidency_elections(id) on update cascade on delete cascade,
  voter_team_member_id uuid not null references public.team_members(id) on update cascade on delete cascade,
  vote public.team_presidency_election_vote not null,
  voted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_team_presidency_election_votes_touch_updated_at on public.team_presidency_election_votes;
create trigger trg_team_presidency_election_votes_touch_updated_at
before update on public.team_presidency_election_votes
for each row execute function public.touch_updated_at();

create unique index if not exists uq_team_presidency_election_votes_election_voter
  on public.team_presidency_election_votes (election_id, voter_team_member_id);

create index if not exists idx_team_presidency_election_votes_election_id
  on public.team_presidency_election_votes (election_id);

create index if not exists idx_team_presidency_election_votes_voter_team_member_id
  on public.team_presidency_election_votes (voter_team_member_id);

create or replace function public.is_active_director_team_member(
  p_team_member_id uuid,
  p_team_id uuid
)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.team_members tm
    join public.users u on u.person_id = tm.person_id and u.deleted_at is null
    join public.user_team_roles utr on utr.user_id = u.id
      and utr.team_id = tm.team_id
      and utr.role = 'DIRECTOR'
      and utr.revoked_at is null
    where tm.id = p_team_member_id
      and tm.team_id = p_team_id
      and tm.membership_status = 'ACTIVE'
  );
$$;

create or replace function public.ensure_team_presidency_election_valid()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  candidate_team_id uuid;
  creator_team_id uuid;
begin
  select tm.team_id into candidate_team_id
  from public.team_members tm
  where tm.id = new.candidate_team_member_id
    and tm.membership_status = 'ACTIVE';

  select tm.team_id into creator_team_id
  from public.team_members tm
  where tm.id = new.created_by_team_member_id
    and tm.membership_status = 'ACTIVE';

  if candidate_team_id is null or creator_team_id is null or candidate_team_id <> new.team_id or creator_team_id <> new.team_id then
    raise exception 'TEAM_PRESIDENCY_ELECTION_MEMBER_TEAM_MISMATCH';
  end if;

  if not public.is_active_director_team_member(new.candidate_team_member_id, new.team_id) then
    raise exception 'TEAM_PRESIDENCY_ELECTION_CANDIDATE_DIRECTOR_REQUIRED';
  end if;

  if not public.is_active_director_team_member(new.created_by_team_member_id, new.team_id) then
    raise exception 'TEAM_PRESIDENCY_ELECTION_CREATOR_DIRECTOR_REQUIRED';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_team_presidency_elections_valid on public.team_presidency_elections;
create trigger trg_team_presidency_elections_valid
before insert or update of team_id, candidate_team_member_id, created_by_team_member_id
on public.team_presidency_elections
for each row execute function public.ensure_team_presidency_election_valid();

create or replace function public.ensure_team_presidency_election_vote_valid()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  election_row public.team_presidency_elections%rowtype;
  voter_team_id uuid;
begin
  select * into election_row
  from public.team_presidency_elections
  where id = new.election_id;

  if election_row.id is null then
    raise exception 'TEAM_PRESIDENCY_ELECTION_NOT_FOUND';
  end if;

  if election_row.status <> 'PENDING' then
    raise exception 'TEAM_PRESIDENCY_ELECTION_NOT_PENDING';
  end if;

  if election_row.expires_at <= now() then
    raise exception 'TEAM_PRESIDENCY_ELECTION_EXPIRED';
  end if;

  if new.voter_team_member_id = election_row.candidate_team_member_id then
    raise exception 'TEAM_PRESIDENCY_ELECTION_CANDIDATE_CANNOT_VOTE';
  end if;

  select tm.team_id into voter_team_id
  from public.team_members tm
  where tm.id = new.voter_team_member_id
    and tm.membership_status = 'ACTIVE';

  if voter_team_id is null or voter_team_id <> election_row.team_id then
    raise exception 'TEAM_PRESIDENCY_ELECTION_VOTER_TEAM_MISMATCH';
  end if;

  if not public.is_active_director_team_member(new.voter_team_member_id, election_row.team_id) then
    raise exception 'TEAM_PRESIDENCY_ELECTION_VOTER_DIRECTOR_REQUIRED';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_team_presidency_election_votes_valid on public.team_presidency_election_votes;
create trigger trg_team_presidency_election_votes_valid
before insert or update of election_id, voter_team_member_id, vote
on public.team_presidency_election_votes
for each row execute function public.ensure_team_presidency_election_vote_valid();

alter table public.team_presidency_elections enable row level security;
alter table public.team_presidency_election_votes enable row level security;

drop policy if exists "Team members can read team presidency elections" on public.team_presidency_elections;
create policy "Team members can read team presidency elections"
on public.team_presidency_elections for select
to authenticated
using (
  public.is_team_member(team_id)
  or public.is_team_manager(team_id)
);

drop policy if exists "Team directors can manage team presidency elections" on public.team_presidency_elections;
create policy "Team directors can manage team presidency elections"
on public.team_presidency_elections for all
to authenticated
using (public.is_team_manager(team_id))
with check (public.is_team_manager(team_id));

drop policy if exists "Team members can read team presidency election votes" on public.team_presidency_election_votes;
create policy "Team members can read team presidency election votes"
on public.team_presidency_election_votes for select
to authenticated
using (
  exists (
    select 1
    from public.team_presidency_elections tpe
    where tpe.id = team_presidency_election_votes.election_id
      and (
        public.is_team_member(tpe.team_id)
        or public.is_team_manager(tpe.team_id)
      )
  )
);

drop policy if exists "Team directors can manage team presidency election votes" on public.team_presidency_election_votes;
create policy "Team directors can manage team presidency election votes"
on public.team_presidency_election_votes for all
to authenticated
using (
  exists (
    select 1
    from public.team_presidency_elections tpe
    where tpe.id = team_presidency_election_votes.election_id
      and public.is_team_manager(tpe.team_id)
  )
)
with check (
  exists (
    select 1
    from public.team_presidency_elections tpe
    where tpe.id = team_presidency_election_votes.election_id
      and public.is_team_manager(tpe.team_id)
  )
);

revoke execute on function public.is_active_director_team_member(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.ensure_team_presidency_election_valid() from public, anon, authenticated;
revoke execute on function public.ensure_team_presidency_election_vote_valid() from public, anon, authenticated;
