alter table public.user_preferences
  add column if not exists ui_surface_base_color text,
  add column if not exists ui_surface_card_color text,
  add column if not exists ui_text_primary_color text,
  add column if not exists ui_text_muted_color text,
  add column if not exists ui_accent_primary_color text,
  add column if not exists ui_accent_on_primary_color text,
  add column if not exists ui_border_default_color text,
  add column if not exists theme_source_team_id uuid references public.teams(id) on update cascade on delete set null;

create index if not exists idx_user_preferences_theme_source_team_id
  on public.user_preferences(theme_source_team_id)
  where theme_source_team_id is not null;
