import { supabase } from '../../../lib/supabase';
import type { TeamExperienceThemeOverrides, UserThemePreferenceKey } from '../../../theme/teamExperienceTheme';

export type UserThemePreference = {
  preferredThemeId: string | null;
  preferredThemeKey: UserThemePreferenceKey | null;
  themeOverrides: TeamExperienceThemeOverrides | null;
  themeSourceTeamId: string | null;
};

type UserThemePreferencesRow = {
  preferred_theme_id: string | null;
  theme_source_team_id: string | null;
  ui_accent_on_primary_color: string | null;
  ui_accent_primary_color: string | null;
  ui_border_default_color: string | null;
  ui_surface_base_color: string | null;
  ui_surface_card_color: string | null;
  ui_text_muted_color: string | null;
  ui_text_primary_color: string | null;
};

export async function fetchCurrentUserThemePreference(): Promise<UserThemePreference> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const userId = session?.user?.id ?? null;

  if (!userId) {
    return {
      preferredThemeId: null,
      preferredThemeKey: null,
      themeOverrides: null,
      themeSourceTeamId: null,
    };
  }

  const { data: preferences, error: preferencesError } = await supabase
    .from('user_preferences')
    .select('preferred_theme_id, theme_source_team_id, ui_accent_on_primary_color, ui_accent_primary_color, ui_border_default_color, ui_surface_base_color, ui_surface_card_color, ui_text_muted_color, ui_text_primary_color')
    .eq('user_id', userId)
    .maybeSingle();

  if (preferencesError) {
    throw preferencesError;
  }

  const preferencesRow = (preferences ?? null) as UserThemePreferencesRow | null;
  const preferredThemeId = preferencesRow?.preferred_theme_id ?? null;
  const themeOverrides = buildUserThemeOverrides(preferencesRow);

  if (!preferredThemeId) {
    return {
      preferredThemeId: null,
      preferredThemeKey: null,
      themeOverrides,
      themeSourceTeamId: preferencesRow?.theme_source_team_id ?? null,
    };
  }

  const { data: themeRow, error: themeError } = await supabase
    .from('themes')
    .select('key')
    .eq('id', preferredThemeId)
    .maybeSingle();

  if (themeError) {
    throw themeError;
  }

  return {
    preferredThemeId,
    preferredThemeKey: (themeRow?.key as UserThemePreferenceKey | undefined) ?? null,
    themeOverrides,
    themeSourceTeamId: preferencesRow?.theme_source_team_id ?? null,
  };
}

export async function saveCurrentUserThemeOverrides(
  themeOverrides: TeamExperienceThemeOverrides | null,
  themeSourceTeamId: string | null = null,
): Promise<TeamExperienceThemeOverrides | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const userId = session?.user?.id ?? null;

  if (!userId) {
    throw new Error('AUTH_REQUIRED');
  }

  const { data, error } = await supabase.rpc('save_current_user_theme_overrides', {
    p_payload: {
      theme_source_team_id: themeSourceTeamId,
      ui_accent_on_primary_color: normalizeThemeColor(themeOverrides?.accentOnPrimary),
      ui_accent_primary_color: normalizeThemeColor(themeOverrides?.accentPrimary),
      ui_border_default_color: normalizeThemeColor(themeOverrides?.borderDefault),
      ui_surface_base_color: normalizeThemeColor(themeOverrides?.surfaceBase),
      ui_surface_card_color: normalizeThemeColor(themeOverrides?.surfaceCard),
      ui_text_muted_color: normalizeThemeColor(themeOverrides?.textMuted),
      ui_text_primary_color: normalizeThemeColor(themeOverrides?.textPrimary),
    },
  });

  if (error) {
    throw error;
  }

  const row = Array.isArray(data) ? data[0] : data;

  return buildUserThemeOverrides((row ?? null) as UserThemePreferencesRow | null);
}

function buildUserThemeOverrides(row: UserThemePreferencesRow | null): TeamExperienceThemeOverrides | null {
  if (!row) {
    return null;
  }

  const overrides: TeamExperienceThemeOverrides = {};

  if (row.ui_accent_on_primary_color) {
    overrides.accentOnPrimary = row.ui_accent_on_primary_color;
  }
  if (row.ui_accent_primary_color) {
    overrides.accentPrimary = row.ui_accent_primary_color;
  }
  if (row.ui_border_default_color) {
    overrides.borderDefault = row.ui_border_default_color;
  }
  if (row.ui_surface_base_color) {
    overrides.surfaceBase = row.ui_surface_base_color;
  }
  if (row.ui_surface_card_color) {
    overrides.surfaceCard = row.ui_surface_card_color;
  }
  if (row.ui_text_muted_color) {
    overrides.textMuted = row.ui_text_muted_color;
  }
  if (row.ui_text_primary_color) {
    overrides.textPrimary = row.ui_text_primary_color;
  }

  return Object.keys(overrides).length ? overrides : null;
}

function normalizeThemeColor(value?: string | null) {
  const normalized = value?.trim() ?? '';
  return normalized || null;
}
