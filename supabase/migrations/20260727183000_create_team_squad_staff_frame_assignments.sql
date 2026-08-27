do $$
begin
  if not exists (select 1 from pg_type where typnamespace = 'public'::regnamespace and typname = 'team_squad_staff_function') then
    create type public.team_squad_staff_function as enum (
      'HEAD_COACH',
      'ASSISTANT_COACH',
      'PHYSICAL_TRAINER',
      'GOALKEEPER_COACH',
      'ANALYST',
      'MEDICAL',
      'OTHER'
    );
  end if;
end;
$$;

create table if not exists public.team_squad_staff_frame_assignments (
  id uuid primary key default gen_random_uuid(),
  team_squad_id uuid not null references public.team_squads(id) on update cascade on delete cascade,
  team_member_id uuid not null references public.team_members(id) on update cascade on delete cascade,
  role public.team_role not null default 'COMMITTEE',
  staff_function public.team_squad_staff_function not null,
  frame_type public.default_frame_type not null,
  status public.team_squad_staff_assignment_status not null default 'ACTIVE',
  assigned_at timestamptz,
  ended_at timestamptz,
  created_by_user_id uuid references public.users(id) on update cascade on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ck_team_squad_staff_frame_assignments_committee_role check (role = 'COMMITTEE'),
  constraint ck_team_squad_staff_frame_assignments_frame_type check (frame_type in ('FIRST_FRAME', 'SECOND_FRAME')),
  constraint ck_team_squad_staff_frame_assignments_ended_at_after_assigned_at check (assigned_at is null or ended_at is null or ended_at >= assigned_at)
);

drop trigger if exists trg_team_squad_staff_frame_assignments_touch_updated_at on public.team_squad_staff_frame_assignments;
create trigger trg_team_squad_staff_frame_assignments_touch_updated_at
before update on public.team_squad_staff_frame_assignments
for each row execute function public.touch_updated_at();

create unique index if not exists uq_team_squad_staff_frame_assignments_active_context
  on public.team_squad_staff_frame_assignments (team_squad_id, team_member_id, role, staff_function, frame_type)
  where status = 'ACTIVE';

create index if not exists idx_team_squad_staff_frame_assignments_team_squad_id
  on public.team_squad_staff_frame_assignments (team_squad_id);

create index if not exists idx_team_squad_staff_frame_assignments_team_member_id
  on public.team_squad_staff_frame_assignments (team_member_id);

create index if not exists idx_team_squad_staff_frame_assignments_function
  on public.team_squad_staff_frame_assignments (staff_function);

create index if not exists idx_team_squad_staff_frame_assignments_frame_type
  on public.team_squad_staff_frame_assignments (frame_type);

create index if not exists idx_team_squad_staff_frame_assignments_status
  on public.team_squad_staff_frame_assignments (status);

create or replace function public.ensure_team_squad_staff_frame_assignment_same_team()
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
    raise exception 'TEAM_SQUAD_STAFF_FRAME_ASSIGNMENT_TEAM_MISMATCH';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_team_squad_staff_frame_assignments_same_team on public.team_squad_staff_frame_assignments;
create trigger trg_team_squad_staff_frame_assignments_same_team
before insert or update of team_squad_id, team_member_id on public.team_squad_staff_frame_assignments
for each row execute function public.ensure_team_squad_staff_frame_assignment_same_team();

alter table public.team_squad_staff_frame_assignments enable row level security;

drop policy if exists "Team members can read team squad staff frame assignments" on public.team_squad_staff_frame_assignments;
create policy "Team members can read team squad staff frame assignments"
on public.team_squad_staff_frame_assignments for select
to authenticated
using (
  exists (
    select 1
    from public.team_squads ts
    where ts.id = team_squad_staff_frame_assignments.team_squad_id
      and (
        public.is_team_member(ts.team_id)
        or public.is_team_manager(ts.team_id)
      )
  )
);

drop policy if exists "Team managers can manage team squad staff frame assignments" on public.team_squad_staff_frame_assignments;
create policy "Team managers can manage team squad staff frame assignments"
on public.team_squad_staff_frame_assignments for all
to authenticated
using (
  exists (
    select 1
    from public.team_squads ts
    where ts.id = team_squad_staff_frame_assignments.team_squad_id
      and public.is_team_manager(ts.team_id)
  )
)
with check (
  exists (
    select 1
    from public.team_squads ts
    where ts.id = team_squad_staff_frame_assignments.team_squad_id
      and public.is_team_manager(ts.team_id)
  )
);

revoke execute on function public.ensure_team_squad_staff_frame_assignment_same_team()
  from public, anon, authenticated;
