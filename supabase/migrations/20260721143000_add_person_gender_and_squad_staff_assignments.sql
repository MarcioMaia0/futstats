do $$
begin
  if not exists (select 1 from pg_type where typnamespace = 'public'::regnamespace and typname = 'person_gender') then
    create type public.person_gender as enum (
      'MALE',
      'FEMALE',
      'NON_BINARY',
      'NOT_INFORMED'
    );
  end if;

  if not exists (select 1 from pg_type where typnamespace = 'public'::regnamespace and typname = 'team_squad_staff_assignment_status') then
    create type public.team_squad_staff_assignment_status as enum (
      'ACTIVE',
      'INACTIVE',
      'LEFT',
      'REMOVED'
    );
  end if;
end;
$$;

alter table public.persons
  add column if not exists gender public.person_gender;

create index if not exists idx_persons_gender
  on public.persons (gender);

create or replace function public.ensure_team_squad_player_same_team()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  squad_team_id uuid;
  squad_gender public.team_squad_gender_category;
  player_team_id uuid;
  player_person_gender public.person_gender;
begin
  select ts.team_id, ts.gender_category
    into squad_team_id, squad_gender
  from public.team_squads ts
  where ts.id = new.team_squad_id;

  select tm.team_id, p.gender
    into player_team_id, player_person_gender
  from public.team_players tp
  join public.team_members tm on tm.id = tp.team_member_id
  join public.players pl on pl.id = tp.player_id
  join public.persons p on p.id = pl.person_id
  where tp.id = new.team_player_id;

  if squad_team_id is null or player_team_id is null or squad_team_id <> player_team_id then
    raise exception 'TEAM_SQUAD_PLAYER_TEAM_MISMATCH';
  end if;

  if squad_gender not in ('MALE', 'FEMALE') then
    raise exception 'TEAM_SQUAD_PLAYER_REQUIRES_BINARY_SQUAD_GENDER';
  end if;

  if player_person_gender is null or player_person_gender::text <> squad_gender::text then
    raise exception 'TEAM_SQUAD_PLAYER_PERSON_GENDER_MISMATCH';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_team_squad_players_same_team on public.team_squad_players;
create trigger trg_team_squad_players_same_team
before insert or update on public.team_squad_players
for each row execute function public.ensure_team_squad_player_same_team();

create table if not exists public.team_squad_staff_assignments (
  id uuid primary key default gen_random_uuid(),
  team_squad_id uuid not null references public.team_squads(id) on update cascade on delete cascade,
  team_member_id uuid not null references public.team_members(id) on update cascade on delete cascade,
  role public.team_role not null,
  status public.team_squad_staff_assignment_status not null default 'ACTIVE',
  assigned_at timestamptz,
  ended_at timestamptz,
  created_by_user_id uuid references public.users(id) on update cascade on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ck_team_squad_staff_assignments_ended_at_after_assigned_at check (assigned_at is null or ended_at is null or ended_at >= assigned_at)
);

drop trigger if exists trg_team_squad_staff_assignments_touch_updated_at on public.team_squad_staff_assignments;
create trigger trg_team_squad_staff_assignments_touch_updated_at
before update on public.team_squad_staff_assignments
for each row execute function public.touch_updated_at();

create unique index if not exists uq_team_squad_staff_assignments_active_squad_member_role
  on public.team_squad_staff_assignments (team_squad_id, team_member_id, role)
  where status = 'ACTIVE';

create index if not exists idx_team_squad_staff_assignments_team_squad_id
  on public.team_squad_staff_assignments (team_squad_id);

create index if not exists idx_team_squad_staff_assignments_team_member_id
  on public.team_squad_staff_assignments (team_member_id);

create index if not exists idx_team_squad_staff_assignments_role
  on public.team_squad_staff_assignments (role);

create index if not exists idx_team_squad_staff_assignments_status
  on public.team_squad_staff_assignments (status);

create or replace function public.ensure_team_squad_staff_assignment_same_team()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  squad_team_id uuid;
  member_team_id uuid;
begin
  select ts.team_id into squad_team_id
  from public.team_squads ts
  where ts.id = new.team_squad_id;

  select tm.team_id into member_team_id
  from public.team_members tm
  where tm.id = new.team_member_id;

  if squad_team_id is null or member_team_id is null or squad_team_id <> member_team_id then
    raise exception 'TEAM_SQUAD_STAFF_ASSIGNMENT_TEAM_MISMATCH';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_team_squad_staff_assignments_same_team on public.team_squad_staff_assignments;
create trigger trg_team_squad_staff_assignments_same_team
before insert or update on public.team_squad_staff_assignments
for each row execute function public.ensure_team_squad_staff_assignment_same_team();

alter table public.team_squad_staff_assignments enable row level security;

drop policy if exists "Team members can read team squad staff assignments" on public.team_squad_staff_assignments;
create policy "Team members can read team squad staff assignments"
on public.team_squad_staff_assignments for select
to authenticated
using (
  exists (
    select 1
    from public.team_squads ts
    where ts.id = team_squad_staff_assignments.team_squad_id
      and (
        public.is_team_member(ts.team_id)
        or public.is_team_manager(ts.team_id)
      )
  )
);

drop policy if exists "Team managers can manage team squad staff assignments" on public.team_squad_staff_assignments;
create policy "Team managers can manage team squad staff assignments"
on public.team_squad_staff_assignments for all
to authenticated
using (
  exists (
    select 1
    from public.team_squads ts
    where ts.id = team_squad_staff_assignments.team_squad_id
      and public.is_team_manager(ts.team_id)
  )
)
with check (
  exists (
    select 1
    from public.team_squads ts
    where ts.id = team_squad_staff_assignments.team_squad_id
      and public.is_team_manager(ts.team_id)
  )
);
