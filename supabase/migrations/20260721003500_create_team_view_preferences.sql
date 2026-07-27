create table if not exists public.team_view_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on update cascade on delete cascade,
  team_id uuid not null references public.teams(id) on update cascade on delete cascade,
  selected_modality public.sport_modality,
  selected_squad_id uuid references public.team_squads(id) on update cascade on delete set null,
  selected_gender public.team_squad_gender_category,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_team_view_preferences_user_team unique (user_id, team_id)
);

drop trigger if exists trg_team_view_preferences_touch_updated_at on public.team_view_preferences;
create trigger trg_team_view_preferences_touch_updated_at
before update on public.team_view_preferences
for each row execute function public.touch_updated_at();

create index if not exists idx_team_view_preferences_user_id
  on public.team_view_preferences (user_id);

create index if not exists idx_team_view_preferences_team_id
  on public.team_view_preferences (team_id);

create index if not exists idx_team_view_preferences_selected_squad_id
  on public.team_view_preferences (selected_squad_id);

alter table public.team_view_preferences enable row level security;

drop policy if exists "Users can read their team view preferences" on public.team_view_preferences;
create policy "Users can read their team view preferences"
on public.team_view_preferences for select
using (user_id = auth.uid());

drop policy if exists "Users can create their team view preferences" on public.team_view_preferences;
create policy "Users can create their team view preferences"
on public.team_view_preferences for insert
with check (
  user_id = auth.uid()
  and exists (
    select 1
    from public.users u
    join public.team_members tm on tm.person_id = u.person_id
    where u.id = auth.uid()
      and tm.team_id = team_view_preferences.team_id
      and tm.membership_status = 'ACTIVE'
  )
);

drop policy if exists "Users can update their team view preferences" on public.team_view_preferences;
create policy "Users can update their team view preferences"
on public.team_view_preferences for update
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "Users can delete their team view preferences" on public.team_view_preferences;
create policy "Users can delete their team view preferences"
on public.team_view_preferences for delete
using (user_id = auth.uid());
