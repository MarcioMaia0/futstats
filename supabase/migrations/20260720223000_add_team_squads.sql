do $$
begin
  if not exists (select 1 from pg_type where typnamespace = 'public'::regnamespace and typname = 'team_squad_age_category') then
    create type public.team_squad_age_category as enum (
      'SUB_07',
      'SUB_09',
      'SUB_10',
      'SUB_11',
      'SUB_12',
      'SUB_13',
      'SUB_15',
      'SUB_17',
      'SUB_20',
      'ADULT',
      'OPEN'
    );
  end if;

  if not exists (select 1 from pg_type where typnamespace = 'public'::regnamespace and typname = 'team_squad_gender_category') then
    create type public.team_squad_gender_category as enum (
      'MALE',
      'FEMALE',
      'MIXED',
      'NOT_APPLICABLE'
    );
  end if;

  if not exists (select 1 from pg_type where typnamespace = 'public'::regnamespace and typname = 'team_squad_status') then
    create type public.team_squad_status as enum (
      'ACTIVE',
      'INACTIVE',
      'ARCHIVED'
    );
  end if;

  if not exists (select 1 from pg_type where typnamespace = 'public'::regnamespace and typname = 'team_squad_player_status') then
    create type public.team_squad_player_status as enum (
      'ACTIVE',
      'INACTIVE',
      'LEFT',
      'REMOVED'
    );
  end if;
end;
$$;

create table if not exists public.team_squads (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on update cascade on delete cascade,
  name text not null,
  modality public.sport_modality not null,
  age_category public.team_squad_age_category not null default 'OPEN',
  gender_category public.team_squad_gender_category not null default 'NOT_APPLICABLE',
  status public.team_squad_status not null default 'ACTIVE',
  display_order integer not null default 0,
  created_by_user_id uuid references public.users(id) on update cascade on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ck_team_squads_name_not_blank check (btrim(name) <> ''),
  constraint ck_team_squads_display_order_non_negative check (display_order >= 0)
);

drop trigger if exists trg_team_squads_touch_updated_at on public.team_squads;
create trigger trg_team_squads_touch_updated_at
before update on public.team_squads
for each row execute function public.touch_updated_at();

create unique index if not exists uq_team_squads_active_context
  on public.team_squads (team_id, modality, age_category, gender_category)
  where status = 'ACTIVE';

create index if not exists idx_team_squads_team_id
  on public.team_squads (team_id);

create index if not exists idx_team_squads_team_id_modality
  on public.team_squads (team_id, modality);

create index if not exists idx_team_squads_status
  on public.team_squads (status);

create table if not exists public.team_squad_players (
  id uuid primary key default gen_random_uuid(),
  team_squad_id uuid not null references public.team_squads(id) on update cascade on delete cascade,
  team_player_id uuid not null references public.team_players(id) on update cascade on delete cascade,
  status public.team_squad_player_status not null default 'ACTIVE',
  joined_at timestamptz,
  left_at timestamptz,
  default_jersey_number smallint,
  created_by_user_id uuid references public.users(id) on update cascade on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ck_team_squad_players_left_at_after_joined_at check (joined_at is null or left_at is null or left_at >= joined_at),
  constraint ck_team_squad_players_default_jersey_number_positive check (default_jersey_number is null or default_jersey_number > 0)
);

drop trigger if exists trg_team_squad_players_touch_updated_at on public.team_squad_players;
create trigger trg_team_squad_players_touch_updated_at
before update on public.team_squad_players
for each row execute function public.touch_updated_at();

create unique index if not exists uq_team_squad_players_active_squad_player
  on public.team_squad_players (team_squad_id, team_player_id)
  where status = 'ACTIVE';

create index if not exists idx_team_squad_players_team_squad_id
  on public.team_squad_players (team_squad_id);

create index if not exists idx_team_squad_players_team_player_id
  on public.team_squad_players (team_player_id);

create index if not exists idx_team_squad_players_status
  on public.team_squad_players (status);

create or replace function public.ensure_team_squad_player_same_team()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  squad_team_id uuid;
  player_team_id uuid;
begin
  select ts.team_id into squad_team_id
  from public.team_squads ts
  where ts.id = new.team_squad_id;

  select tm.team_id into player_team_id
  from public.team_players tp
  join public.team_members tm on tm.id = tp.team_member_id
  where tp.id = new.team_player_id;

  if squad_team_id is null or player_team_id is null or squad_team_id <> player_team_id then
    raise exception 'TEAM_SQUAD_PLAYER_TEAM_MISMATCH';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_team_squad_players_same_team on public.team_squad_players;
create trigger trg_team_squad_players_same_team
before insert or update of team_squad_id, team_player_id on public.team_squad_players
for each row execute function public.ensure_team_squad_player_same_team();

alter table public.team_squads enable row level security;
alter table public.team_squad_players enable row level security;

drop policy if exists "Team members can read team squads" on public.team_squads;
create policy "Team members can read team squads"
on public.team_squads for select
to authenticated
using (
  public.is_team_member(team_id)
  or public.is_team_manager(team_id)
);

drop policy if exists "Team managers can manage team squads" on public.team_squads;
create policy "Team managers can manage team squads"
on public.team_squads for all
to authenticated
using (public.is_team_manager(team_id))
with check (public.is_team_manager(team_id));

drop policy if exists "Team members can read team squad players" on public.team_squad_players;
create policy "Team members can read team squad players"
on public.team_squad_players for select
to authenticated
using (
  exists (
    select 1
    from public.team_squads ts
    where ts.id = team_squad_players.team_squad_id
      and (
        public.is_team_member(ts.team_id)
        or public.is_team_manager(ts.team_id)
      )
  )
);

drop policy if exists "Team managers can manage team squad players" on public.team_squad_players;
create policy "Team managers can manage team squad players"
on public.team_squad_players for all
to authenticated
using (
  exists (
    select 1
    from public.team_squads ts
    where ts.id = team_squad_players.team_squad_id
      and public.is_team_manager(ts.team_id)
  )
)
with check (
  exists (
    select 1
    from public.team_squads ts
    where ts.id = team_squad_players.team_squad_id
      and public.is_team_manager(ts.team_id)
  )
);

insert into public.team_squads (
  team_id,
  name,
  modality,
  age_category,
  gender_category,
  status,
  display_order,
  created_by_user_id
)
select
  tm.team_id,
  case tm.modality
    when 'FUTSAL' then 'Futsal Geral'
    when 'SOCIETY' then 'Society Geral'
    when 'FIELD' then 'Campo Geral'
    else 'Categoria Geral'
  end,
  tm.modality,
  'OPEN'::public.team_squad_age_category,
  'NOT_APPLICABLE'::public.team_squad_gender_category,
  'ACTIVE'::public.team_squad_status,
  (row_number() over (partition by tm.team_id order by tm.modality))::integer,
  tm.created_by_user_id
from public.team_modalities tm
where not exists (
  select 1
  from public.team_squads ts
  where ts.team_id = tm.team_id
    and ts.modality = tm.modality
    and ts.age_category = 'OPEN'
    and ts.gender_category = 'NOT_APPLICABLE'
    and ts.status = 'ACTIVE'
);
