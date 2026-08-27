create or replace function public.save_current_user_theme_overrides(p_payload jsonb)
returns table (
  theme_source_team_id uuid,
  ui_accent_on_primary_color text,
  ui_accent_primary_color text,
  ui_border_default_color text,
  ui_surface_base_color text,
  ui_surface_card_color text,
  ui_text_muted_color text,
  ui_text_primary_color text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_theme_source_team_id uuid;
begin
  if v_user_id is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  v_theme_source_team_id := nullif(trim(coalesce(p_payload->>'theme_source_team_id', '')), '')::uuid;

  insert into public.user_preferences (
    user_id,
    theme_source_team_id,
    ui_accent_on_primary_color,
    ui_accent_primary_color,
    ui_border_default_color,
    ui_surface_base_color,
    ui_surface_card_color,
    ui_text_muted_color,
    ui_text_primary_color,
    updated_at
  )
  values (
    v_user_id,
    v_theme_source_team_id,
    nullif(trim(coalesce(p_payload->>'ui_accent_on_primary_color', '')), ''),
    nullif(trim(coalesce(p_payload->>'ui_accent_primary_color', '')), ''),
    nullif(trim(coalesce(p_payload->>'ui_border_default_color', '')), ''),
    nullif(trim(coalesce(p_payload->>'ui_surface_base_color', '')), ''),
    nullif(trim(coalesce(p_payload->>'ui_surface_card_color', '')), ''),
    nullif(trim(coalesce(p_payload->>'ui_text_muted_color', '')), ''),
    nullif(trim(coalesce(p_payload->>'ui_text_primary_color', '')), ''),
    now()
  )
  on conflict (user_id) do update
  set
    theme_source_team_id = excluded.theme_source_team_id,
    ui_accent_on_primary_color = excluded.ui_accent_on_primary_color,
    ui_accent_primary_color = excluded.ui_accent_primary_color,
    ui_border_default_color = excluded.ui_border_default_color,
    ui_surface_base_color = excluded.ui_surface_base_color,
    ui_surface_card_color = excluded.ui_surface_card_color,
    ui_text_muted_color = excluded.ui_text_muted_color,
    ui_text_primary_color = excluded.ui_text_primary_color,
    updated_at = now();

  return query
  select
    up.theme_source_team_id,
    up.ui_accent_on_primary_color,
    up.ui_accent_primary_color,
    up.ui_border_default_color,
    up.ui_surface_base_color,
    up.ui_surface_card_color,
    up.ui_text_muted_color,
    up.ui_text_primary_color
  from public.user_preferences up
  where up.user_id = v_user_id;
end;
$$;

grant execute on function public.save_current_user_theme_overrides(jsonb) to authenticated;
