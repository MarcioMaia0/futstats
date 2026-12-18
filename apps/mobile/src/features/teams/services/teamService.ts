import { supabase } from '../../../lib/supabase';
import { getMe } from '../../identity/services/identityService';
import type { PersonGender } from '../../../config/personGender';
import type { TeamExperienceThemeOverrides } from '../../../theme/teamExperienceTheme';
import {
  getAgeCategoryLabel,
  getGenderCategoryLabel,
  getModalityLabel,
} from '../config/teamOptions';

export type SportModality = 'FUTSAL' | 'SOCIETY' | 'FIELD';
export type ModalityFrameCount = 1 | 2;
export type ModalityFrameCounts = Partial<Record<SportModality, ModalityFrameCount>>;
export type TeamSquadAgeCategory =
  | 'SUB_07'
  | 'SUB_09'
  | 'SUB_10'
  | 'SUB_11'
  | 'SUB_12'
  | 'SUB_13'
  | 'SUB_15'
  | 'SUB_17'
  | 'SUB_20'
  | 'ADULT'
  | 'OPEN';
export type TeamSquadGenderCategory = 'MALE' | 'FEMALE' | 'MIXED' | 'NOT_APPLICABLE';
export type TeamSquadStatus = 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';

export type HomeMatchCapability = 'HAS_HOME_VENUE' | 'NO_HOME_VENUE' | 'NOT_DEFINED_YET';
export type TeamGeocodePrecision = 'CITY' | 'DISTRICT' | 'VENUE';

export type SocialPlatform = 'YOUTUBE' | 'INSTAGRAM' | 'TIKTOK';
export type ApprovedMembershipMode =
  | 'PLAYER'
  | 'COMMITTEE'
  | 'DIRECTOR'
  | 'PRESIDENT'
  | 'PLAYER_COMMITTEE'
  | 'PLAYER_DIRECTOR'
  | 'PLAYER_PRESIDENT';

export type TeamSummary = {
  id: string;
  name: string;
  slug: string;
  crest_media_id: string | null;
  crest_url: string | null;
  founded_day: number | null;
  founded_month: number | null;
  founded_year: number | null;
  modality_frame_counts: ModalityFrameCounts;
  modalities: SportModality[];
  home_match_capability: HomeMatchCapability;
  region_state: string | null;
  region_city: string | null;
  region_zone: string | null;
  primary_venue_id: string | null;
  colors: {
    first_color: string | null;
    second_color: string | null;
    third_color: string | null;
  };
  theme: TeamExperienceThemeOverrides | null;
  settings?: {
    comments_enabled: boolean;
    default_publish_team_events: boolean;
    public_feed_enabled: boolean;
    reactions_enabled: boolean;
  } | null;
};

export type TeamVenue = {
  address_district: string | null;
  address_line: string | null;
  address_number: string | null;
  id: string;
  is_primary: boolean;
  name: string;
  postal_code: string | null;
  region_city: string | null;
  region_state: string | null;
  region_zone: string | null;
};

export type TeamSquad = {
  age_category: TeamSquadAgeCategory;
  display_order: number;
  gender_category: TeamSquadGenderCategory;
  id: string;
  modality: SportModality;
  name: string;
  status: TeamSquadStatus;
  team_id: string;
};

export type TeamViewPreference = {
  selected_gender: TeamSquadGenderCategory | null;
  selected_modality: SportModality | null;
  selected_squad_id: string | null;
  team_id: string;
  user_id: string;
};

export type TeamJoinSearchItem = {
  crest_url: string | null;
  location_label: string | null;
  name: string;
  region_city: string | null;
  region_state: string | null;
  region_zone: string | null;
  request_context: {
    already_member: boolean;
    can_request_join: boolean;
    has_pending_join_request: boolean;
  };
  slug: string;
  team_id: string;
};

export type TeamThemeCopySearchItem = {
  crest_url: string | null;
  id: string;
  location_label: string | null;
  name: string;
  slug: string;
  theme: TeamExperienceThemeOverrides | null;
};

export type TeamJoinRequestResult = {
  join_request: {
    id: string;
    requested_at: string;
    requester_user_id: string;
    source_context: 'START_PATH_SELECTION' | 'TEAM_DISCOVERY' | 'TEAM_PROFILE' | 'OTHER' | null;
    status: 'PENDING';
    team_id: string;
  };
  team_summary: {
    crest_url: string | null;
    name: string;
    team_id: string;
  };
};

export type TeamLocationSearchItem = {
  crest_url: string | null;
  distance_km: number;
  geocode_precision: TeamGeocodePrecision | null;
  id: string;
  location_label: string | null;
  name: string;
  region_city: string | null;
  region_district: string | null;
  region_state: string | null;
  region_zone: string | null;
  slug: string;
};

export type CreatedTeamResult = {
  membership: {
    role: 'PRESIDENT';
    team_member_id: string;
  };
  team: TeamSummary;
};

export type CreateTeamPayload = {
  name: string;
  crest_upload_token?: string | null;
  founded_day?: number | null;
  founded_month?: number | null;
  founded_year?: number | null;
  region_state?: string | null;
  region_city?: string | null;
  region_district?: string | null;
  region_zone?: string | null;
  geocode_precision?: TeamGeocodePrecision | null;
  latitude?: number | null;
  longitude?: number | null;
  first_color?: string | null;
  second_color?: string | null;
  third_color?: string | null;
  home_match_capability?: HomeMatchCapability;
  modality_frame_counts?: ModalityFrameCounts;
  modalities?: SportModality[];
  squad_configurations?: TeamSquadConfigurationPayload[];
  primary_venue?: {
    name?: string | null;
    region_state?: string | null;
    region_city?: string | null;
    region_zone?: string | null;
    address_line?: string | null;
    address_number?: string | null;
    address_district?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    postal_code?: string | null;
    external_place_provider?: string | null;
    external_place_id?: string | null;
  } | null;
  social_accounts?: Array<{
    platform: SocialPlatform;
    handle?: string | null;
    channel_url?: string | null;
  }>;
};

export type SaveTeamSettingsPayload = {
  commentsEnabled: boolean;
  crestUploadToken?: string | null;
  defaultPublishTeamEvents: boolean;
  firstColor?: string | null;
  modalityFrameCounts?: ModalityFrameCounts;
  modalities: SportModality[];
  name: string;
  publicFeedEnabled: boolean;
  reactionsEnabled: boolean;
  secondColor?: string | null;
  thirdColor?: string | null;
  themeOverrides?: TeamExperienceThemeOverrides | null;
};

export type SaveTeamSquadPayload = {
  ageCategory: TeamSquadAgeCategory;
  genderCategory: TeamSquadGenderCategory;
  modality: SportModality;
  name: string;
};

export type TeamSquadConfigurationPayload = {
  categories: Array<{
    ageCategory: TeamSquadAgeCategory;
    genderCategories: TeamSquadGenderCategory[];
  }>;
  modality: SportModality;
};

export type SaveTeamVenuePayload = {
  addressDistrict?: string | null;
  addressLine?: string | null;
  addressNumber?: string | null;
  name: string;
  postalCode?: string | null;
  regionCity?: string | null;
  regionState?: string | null;
  regionZone?: string | null;
};

type TeamThemeSettingsRow = {
  ui_accent_on_primary_color: string | null;
  ui_accent_primary_color: string | null;
  ui_border_default_color: string | null;
  ui_surface_base_color: string | null;
  ui_surface_card_color: string | null;
  ui_text_muted_color: string | null;
  ui_text_primary_color: string | null;
};

type TeamSettingsRow = TeamThemeSettingsRow & {
  comments_enabled: boolean;
  default_publish_team_events: boolean;
  public_feed_enabled: boolean;
  reactions_enabled: boolean;
};

type TeamSearchRow = {
  crest_media_id: string | null;
  id: string;
  name: string;
  region_city: string | null;
  region_state: string | null;
  region_zone: string | null;
  slug: string;
};

type TeamSquadRow = {
  age_category: TeamSquadAgeCategory;
  display_order: number | null;
  gender_category: TeamSquadGenderCategory;
  id: string;
  modality: SportModality;
  name: string;
  status: TeamSquadStatus;
  team_id: string;
};

type TeamViewPreferenceRow = {
  selected_gender: TeamSquadGenderCategory | null;
  selected_modality: SportModality | null;
  selected_squad_id: string | null;
  team_id: string;
  user_id: string;
};

type MePayload = {
  person?: {
    gender?: PersonGender | null;
    id?: string;
  } | null;
};

type UpdateCurrentPersonGenderResult = {
  person?: {
    gender?: PersonGender | null;
  } | null;
};

export async function createTeam(payload: CreateTeamPayload): Promise<CreatedTeamResult> {
  const { squad_configurations: squadConfigurations, ...rpcPayload } = payload;
  const { data, error } = await supabase.rpc('create_team', {
    p_payload: rpcPayload,
  });

  if (error) {
    throw error;
  }

  const createdTeam = data as CreatedTeamResult;
  await saveTeamModalityFrameCounts(createdTeam.team.id, payload.modalities ?? [], payload.modality_frame_counts);
  if (squadConfigurations?.length) {
    await syncTeamSquadConfigurations(createdTeam.team.id, squadConfigurations);
  }

  const savedTeam = await fetchTeamSummary(createdTeam.team.id);

  return {
    ...createdTeam,
    team: savedTeam ?? createdTeam.team,
  };
}

export async function fetchFirstManagedTeam(personId: string, options: { isAppAdmin?: boolean } = {}): Promise<TeamSummary | null> {
  const { data: membership, error: membershipError } = await supabase
    .from('team_members')
    .select('team_id')
    .eq('person_id', personId)
    .eq('membership_status', 'ACTIVE')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (membershipError) {
    throw membershipError;
  }

  let teamId = membership?.team_id ?? null;

  if (!teamId && options.isAppAdmin) {
    const { data: firstTeam, error: firstTeamError } = await supabase
      .from('teams')
      .select('id')
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();

    if (firstTeamError) {
      throw firstTeamError;
    }

    teamId = firstTeam?.id ?? null;
  }

  if (!teamId) {
    return null;
  }

  const { data: teamRow, error: teamError } = await supabase
    .from('teams')
    .select(
      'id, name, slug, crest_media_id, founded_day, founded_month, founded_year, home_match_capability, region_state, region_city, region_zone, primary_venue_id, first_color, second_color, third_color',
    )
    .eq('id', teamId)
    .maybeSingle();

  if (teamError) {
    throw teamError;
  }

  if (!teamRow) {
    return null;
  }

  const [
    { data: modalitiesRows, error: modalitiesError },
    { data: teamSettingsRow, error: teamSettingsError },
    { data: crestRow, error: crestError },
  ] = await Promise.all([
    supabase
      .from('team_modalities')
      .select('modality, default_match_frame_count')
      .eq('team_id', teamId)
      .order('modality', { ascending: true }),
    supabase
      .from('team_settings')
      .select(
        'comments_enabled, default_publish_team_events, public_feed_enabled, reactions_enabled, ui_accent_on_primary_color, ui_accent_primary_color, ui_border_default_color, ui_surface_base_color, ui_surface_card_color, ui_text_muted_color, ui_text_primary_color',
      )
      .eq('team_id', teamId)
      .maybeSingle(),
    teamRow.crest_media_id
      ? supabase.from('media_assets').select('public_url').eq('id', teamRow.crest_media_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (modalitiesError) {
    throw modalitiesError;
  }

  if (teamSettingsError) {
    throw teamSettingsError;
  }

  if (crestError) {
    throw crestError;
  }

  const crestUrl: string | null = crestRow?.public_url ?? null;

  return {
    id: teamRow.id,
    name: teamRow.name,
    slug: teamRow.slug,
    crest_media_id: teamRow.crest_media_id,
    crest_url: crestUrl,
    founded_day: teamRow.founded_day,
    founded_month: teamRow.founded_month,
    founded_year: teamRow.founded_year,
    modality_frame_counts: buildModalityFrameCounts(modalitiesRows),
    modalities: (modalitiesRows ?? []).map((row) => row.modality as SportModality),
    home_match_capability: teamRow.home_match_capability as HomeMatchCapability,
    region_state: teamRow.region_state,
    region_city: teamRow.region_city,
    region_zone: teamRow.region_zone,
    primary_venue_id: teamRow.primary_venue_id,
    colors: {
      first_color: teamRow.first_color,
      second_color: teamRow.second_color,
      third_color: teamRow.third_color,
    },
    settings: buildTeamSettings(teamSettingsRow),
    theme: buildTeamThemeOverrides(teamSettingsRow),
  };
}

export async function fetchTeamSummaryBySlugOrName({
  name,
  slugCandidates,
}: {
  name?: string | null;
  slugCandidates?: string[];
}): Promise<TeamSummary | null> {
  const normalizedSlugCandidates = uniqueValues((slugCandidates ?? []).map((slug) => slug.trim()).filter(Boolean));

  if (normalizedSlugCandidates.length) {
    const { data: teamRow, error: teamError } = await supabase
      .from('teams')
      .select('id')
      .in('slug', normalizedSlugCandidates)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();

    if (teamError) {
      throw teamError;
    }

    if (teamRow?.id) {
      return fetchTeamSummary(teamRow.id);
    }
  }

  const normalizedName = name?.trim() ?? '';

  if (!normalizedName) {
    return null;
  }

  const { data: teamRows, error: teamError } = await supabase
    .from('teams')
    .select('id, name')
    .ilike('name', `%${escapeIlikePattern(normalizedName)}%`)
    .order('created_at', { ascending: true })
    .limit(5);

  if (teamError) {
    throw teamError;
  }

  const normalizedNeedle = normalizeSearchText(normalizedName);
  const matchingTeam = (teamRows ?? []).find((team) => normalizeSearchText(team.name).includes(normalizedNeedle))
    ?? teamRows?.[0]
    ?? null;

  return matchingTeam?.id ? fetchTeamSummary(matchingTeam.id) : null;
}

export async function searchTeamsForJoin(query: string, limit = 10): Promise<TeamJoinSearchItem[]> {
  const normalizedQuery = query.trim();

  if (normalizedQuery.length < 2) {
    return [];
  }

  const [{ data: authData, error: authError }, mePayload] = await Promise.all([supabase.auth.getUser(), getMe()]);

  if (authError) {
    throw authError;
  }

  const currentUserId = authData.user?.id;
  const personId = (mePayload as MePayload).person?.id ?? null;

  if (!currentUserId || !personId) {
    throw new Error('AUTH_REQUIRED');
  }

  const safeLimit = Math.max(1, Math.min(limit, 20));
  const { data: teamRows, error: teamsError } = await supabase
    .from('teams')
    .select('id, name, slug, crest_media_id, region_state, region_city, region_zone')
    .ilike('name', `%${normalizedQuery}%`)
    .order('name', { ascending: true })
    .limit(safeLimit);

  if (teamsError) {
    throw teamsError;
  }

  const rows = (teamRows ?? []) as TeamSearchRow[];

  if (!rows.length) {
    return [];
  }

  const teamIds = rows.map((row) => row.id);
  const crestMediaIds = rows.map((row) => row.crest_media_id).filter((value): value is string => Boolean(value));

  const [
    { data: pendingRows, error: pendingError },
    { data: membershipRows, error: membershipError },
    mediaResponse,
  ] = await Promise.all([
    supabase
      .from('team_join_requests')
      .select('team_id')
      .eq('requester_user_id', currentUserId)
      .eq('status', 'PENDING')
      .in('team_id', teamIds),
    supabase
      .from('team_members')
      .select('team_id')
      .eq('person_id', personId)
      .eq('membership_status', 'ACTIVE')
      .in('team_id', teamIds),
    crestMediaIds.length
      ? supabase.from('media_assets').select('id, public_url').in('id', crestMediaIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (pendingError) {
    throw pendingError;
  }

  if (membershipError) {
    throw membershipError;
  }

  if (mediaResponse.error) {
    throw mediaResponse.error;
  }

  const pendingTeamIds = new Set((pendingRows ?? []).map((row) => row.team_id as string));
  const memberTeamIds = new Set((membershipRows ?? []).map((row) => row.team_id as string));
  const crestMap = new Map((mediaResponse.data ?? []).map((row) => [row.id as string, row.public_url as string | null]));

  return rows.map((row) => {
    const alreadyMember = memberTeamIds.has(row.id);
    const hasPendingJoinRequest = pendingTeamIds.has(row.id);

    return {
      crest_url: row.crest_media_id ? crestMap.get(row.crest_media_id) ?? null : null,
      location_label: buildTeamLocationLabel(row),
      name: row.name,
      region_city: row.region_city,
      region_state: row.region_state,
      region_zone: row.region_zone,
      request_context: {
        already_member: alreadyMember,
        can_request_join: !alreadyMember && !hasPendingJoinRequest,
        has_pending_join_request: hasPendingJoinRequest,
      },
      slug: row.slug,
      team_id: row.id,
    };
  });
}

export async function searchTeamsForThemeCopy(query: string, limit = 10): Promise<TeamThemeCopySearchItem[]> {
  const normalizedQuery = query.trim();

  if (normalizedQuery.length < 2) {
    return [];
  }

  const safeLimit = Math.max(1, Math.min(limit, 20));
  const { data: teamRows, error: teamsError } = await supabase
    .from('teams')
    .select('id, name, slug, crest_media_id, region_state, region_city, region_zone')
    .ilike('name', `%${escapeIlikePattern(normalizedQuery)}%`)
    .order('name', { ascending: true })
    .limit(safeLimit);

  if (teamsError) {
    throw teamsError;
  }

  const rows = (teamRows ?? []) as TeamSearchRow[];

  if (!rows.length) {
    return [];
  }

  const teamIds = uniqueValues(rows.map((team) => team.id));
  const crestMediaIds = uniqueValues(rows.map((team) => team.crest_media_id).filter(Boolean) as string[]);

  const [
    { data: settingsRows, error: settingsError },
    { data: mediaRows, error: mediaError },
  ] = await Promise.all([
    supabase
      .from('team_settings')
      .select('team_id, ui_accent_on_primary_color, ui_accent_primary_color, ui_border_default_color, ui_surface_base_color, ui_surface_card_color, ui_text_muted_color, ui_text_primary_color')
      .in('team_id', teamIds),
    crestMediaIds.length
      ? supabase
          .from('media_assets')
          .select('id, public_url')
          .in('id', crestMediaIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (settingsError) {
    throw settingsError;
  }

  if (mediaError) {
    throw mediaError;
  }

  const settingsByTeamId = new Map(((settingsRows ?? []) as Array<TeamThemeSettingsRow & { team_id: string }>).map((row) => [row.team_id, row]));
  const mediaById = new Map(((mediaRows ?? []) as Array<{ id: string; public_url: string | null }>).map((media) => [media.id, media.public_url]));

  return rows.map((team) => ({
    crest_url: team.crest_media_id ? mediaById.get(team.crest_media_id) ?? null : null,
    id: team.id,
    location_label: buildTeamLocationLabel(team),
    name: team.name,
    slug: team.slug,
    theme: buildTeamThemeOverrides(settingsByTeamId.get(team.id) ?? null),
  }));
}

export async function searchTeamsByLocation({
  latitude,
  limit = 20,
  longitude,
  radiusKm = 25,
}: {
  latitude: number;
  limit?: number;
  longitude: number;
  radiusKm?: number;
}): Promise<TeamLocationSearchItem[]> {
  const safeLimit = Math.max(1, Math.min(limit, 50));
  const safeRadiusKm = Math.max(1, Math.min(radiusKm, 200));
  const { data, error } = await supabase.rpc('search_teams_by_location', {
    p_latitude: latitude,
    p_limit: safeLimit,
    p_longitude: longitude,
    p_radius_km: safeRadiusKm,
  });

  if (error) {
    throw error;
  }

  return (data ?? []) as TeamLocationSearchItem[];
}

export async function isCurrentUserTeamManager(teamId: string): Promise<boolean> {
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError) {
    throw authError;
  }

  const userId = authData.user?.id;

  if (!userId) {
    return false;
  }

  const { data, error } = await supabase
    .from('user_team_roles')
    .select('id')
    .eq('team_id', teamId)
    .eq('user_id', userId)
    .in('role', ['DIRECTOR', 'PRESIDENT'])
    .is('revoked_at', null)
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return Boolean(data);
}

export async function getCurrentPersonGender(): Promise<PersonGender | null> {
  const mePayload = (await getMe()) as MePayload;

  return mePayload.person?.gender ?? null;
}

export async function updateCurrentPersonGender(gender: PersonGender): Promise<PersonGender | null> {
  const { data, error } = await supabase.rpc('update_current_person_gender', {
    p_gender: gender,
  });

  if (error) {
    throw error;
  }

  return (data as UpdateCurrentPersonGenderResult | null)?.person?.gender ?? gender;
}

export async function createTeamJoinRequest(teamId: string): Promise<TeamJoinRequestResult> {
  const { data, error } = await supabase.rpc('create_team_join_request', {
    p_source_context: 'START_PATH_SELECTION',
    p_team_id: teamId,
  });

  if (error) {
    throw error;
  }

  return data as TeamJoinRequestResult;
}

export async function saveTeamThemeOverrides(teamId: string, overrides: TeamExperienceThemeOverrides | null): Promise<TeamExperienceThemeOverrides | null> {
  const payload = {
    team_id: teamId,
    ui_accent_on_primary_color: normalizeThemeColor(overrides?.accentOnPrimary),
    ui_accent_primary_color: normalizeThemeColor(overrides?.accentPrimary),
    ui_border_default_color: normalizeThemeColor(overrides?.borderDefault),
    ui_surface_base_color: normalizeThemeColor(overrides?.surfaceBase),
    ui_surface_card_color: normalizeThemeColor(overrides?.surfaceCard),
    ui_text_muted_color: normalizeThemeColor(overrides?.textMuted),
    ui_text_primary_color: normalizeThemeColor(overrides?.textPrimary),
  };

  const { data, error } = await supabase
    .from('team_settings')
    .upsert(payload, { onConflict: 'team_id' })
    .select(
      'ui_accent_on_primary_color, ui_accent_primary_color, ui_border_default_color, ui_surface_base_color, ui_surface_card_color, ui_text_muted_color, ui_text_primary_color',
    )
    .maybeSingle();

  if (error) {
    throw error;
  }

  return buildTeamThemeOverrides(data);
}

export async function saveTeamSettings(teamId: string, payload: SaveTeamSettingsPayload): Promise<TeamSummary> {
  const normalizedName = payload.name.trim();

  if (!normalizedName) {
    throw new Error('Informe o nome do time.');
  }

  const crestMedia = await resolveTeamCrestUploadToken(payload.crestUploadToken);
  const normalizedModalities = normalizeModalities(payload.modalities);
  const { data: existingModalitiesRows, error: existingModalitiesError } = await supabase
    .from('team_modalities')
    .select('modality, default_match_frame_count')
    .eq('team_id', teamId);

  if (existingModalitiesError) {
    throw existingModalitiesError;
  }

  const existingFrameCounts = buildModalityFrameCounts(existingModalitiesRows);

  const { error: teamError } = await supabase
    .from('teams')
    .update({
      ...(crestMedia ? { crest_media_id: crestMedia.id } : {}),
      first_color: normalizeOptionalText(payload.firstColor),
      name: normalizedName,
      second_color: normalizeOptionalText(payload.secondColor),
      third_color: normalizeOptionalText(payload.thirdColor),
    })
    .eq('id', teamId);

  if (teamError) {
    throw teamError;
  }

  if (crestMedia) {
    await promoteTeamCrestMedia(crestMedia.id, teamId, crestMedia.metadata);
  }

  const settingsPayload = {
    comments_enabled: payload.commentsEnabled,
    default_publish_team_events: payload.defaultPublishTeamEvents,
    public_feed_enabled: payload.publicFeedEnabled,
    reactions_enabled: payload.reactionsEnabled,
    team_id: teamId,
    ui_accent_on_primary_color: normalizeThemeColor(payload.themeOverrides?.accentOnPrimary),
    ui_accent_primary_color: normalizeThemeColor(payload.themeOverrides?.accentPrimary),
    ui_border_default_color: normalizeThemeColor(payload.themeOverrides?.borderDefault),
    ui_surface_base_color: normalizeThemeColor(payload.themeOverrides?.surfaceBase),
    ui_surface_card_color: normalizeThemeColor(payload.themeOverrides?.surfaceCard),
    ui_text_muted_color: normalizeThemeColor(payload.themeOverrides?.textMuted),
    ui_text_primary_color: normalizeThemeColor(payload.themeOverrides?.textPrimary),
  };

  const { error: settingsError } = await supabase
    .from('team_settings')
    .upsert(settingsPayload, { onConflict: 'team_id' });

  if (settingsError) {
    throw settingsError;
  }

  const { error: deleteModalitiesError } = await supabase
    .from('team_modalities')
    .delete()
    .eq('team_id', teamId);

  if (deleteModalitiesError) {
    throw deleteModalitiesError;
  }

  if (normalizedModalities.length) {
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError) {
      throw authError;
    }

    const { error: insertModalitiesError } = await supabase.from('team_modalities').insert(
      normalizedModalities.map((modality) => ({
        created_by_user_id: authData.user?.id ?? null,
        default_match_frame_count: normalizeModalityFrameCount(
          payload.modalityFrameCounts?.[modality] ?? existingFrameCounts[modality],
        ),
        modality,
        team_id: teamId,
      })),
    );

    if (insertModalitiesError) {
      throw insertModalitiesError;
    }
  }

  await syncDefaultTeamSquads(teamId, normalizedModalities);

  const savedTeam = await fetchTeamSummary(teamId);

  if (!savedTeam) {
    throw new Error('Nao foi possivel recarregar o time salvo.');
  }

  return savedTeam;
}

async function resolveTeamCrestUploadToken(uploadToken?: string | null): Promise<{ id: string; metadata: Record<string, unknown> } | null> {
  const normalizedToken = uploadToken?.trim() ?? '';

  if (!normalizedToken) {
    return null;
  }

  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError) {
    throw authError;
  }

  const userId = authData.user?.id;

  if (!userId) {
    throw new Error('AUTH_REQUIRED');
  }

  const { data, error } = await supabase
    .from('media_assets')
    .select('id, metadata')
    .eq('upload_token', normalizedToken)
    .eq('owner_user_id', userId)
    .eq('domain', 'TEAMS')
    .eq('purpose', 'TEAM_CREST')
    .eq('is_temporary', true)
    .is('consumed_at', null)
    .in('status', ['TEMPORARY', 'UPLOADED'])
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data?.id) {
    throw new Error('TEAM_CREST_UPLOAD_INVALID');
  }

  return {
    id: data.id as string,
    metadata: isRecord(data.metadata) ? data.metadata : {},
  };
}

async function promoteTeamCrestMedia(mediaId: string, teamId: string, metadata: Record<string, unknown>) {
  const { error } = await supabase
    .from('media_assets')
    .update({
      consumed_at: new Date().toISOString(),
      is_temporary: false,
      metadata: {
        ...metadata,
        team_id: teamId,
      },
      status: 'READY',
    })
    .eq('id', mediaId);

  if (error) {
    throw error;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

export async function fetchTeamVenues(teamId: string, primaryVenueId?: string | null): Promise<TeamVenue[]> {
  const { data, error } = await supabase
    .from('venues')
    .select('id, name, region_state, region_city, region_zone, address_line, address_number, address_district, postal_code')
    .eq('owner_team_id', teamId)
    .order('name', { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []).map((row) => mapVenueRow(row, primaryVenueId ?? null));
}

export async function fetchTeamSquads(teamId: string): Promise<TeamSquad[]> {
  const { data, error } = await supabase
    .from('team_squads')
    .select('id, team_id, name, modality, age_category, gender_category, status, display_order')
    .eq('team_id', teamId)
    .eq('status', 'ACTIVE')
    .order('display_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) {
    if (isMissingRelationError(error)) {
      return [];
    }

    throw error;
  }

  return ((data ?? []) as TeamSquadRow[])
    .filter((row) => isSportModality(row.modality))
    .map((row) => ({
      age_category: row.age_category,
      display_order: row.display_order ?? 0,
      gender_category: row.gender_category,
      id: row.id,
      modality: row.modality,
      name: row.name,
      status: row.status,
      team_id: row.team_id,
    }));
}

export async function fetchTeamViewPreference(teamId: string): Promise<TeamViewPreference | null> {
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError) {
    throw authError;
  }

  const userId = authData.user?.id;

  if (!userId) {
    return null;
  }

  const { data, error } = await supabase
    .from('team_view_preferences')
    .select('user_id, team_id, selected_modality, selected_squad_id, selected_gender')
    .eq('user_id', userId)
    .eq('team_id', teamId)
    .maybeSingle();

  if (error) {
    if (isMissingRelationError(error)) {
      return null;
    }

    throw error;
  }

  return data ? mapTeamViewPreferenceRow(data as TeamViewPreferenceRow) : null;
}

export async function saveTeamViewPreference(
  teamId: string,
  preference: {
    selectedGender?: TeamSquadGenderCategory | null;
    selectedModality?: SportModality | null;
    selectedSquadId?: string | null;
  },
): Promise<TeamViewPreference | null> {
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError) {
    throw authError;
  }

  const userId = authData.user?.id;

  if (!userId) {
    return null;
  }

  const { data, error } = await supabase
    .from('team_view_preferences')
    .upsert(
      {
        selected_gender: preference.selectedGender ?? null,
        selected_modality: preference.selectedModality ?? null,
        selected_squad_id: preference.selectedSquadId ?? null,
        team_id: teamId,
        user_id: userId,
      },
      { onConflict: 'user_id,team_id' },
    )
    .select('user_id, team_id, selected_modality, selected_squad_id, selected_gender')
    .single();

  if (error) {
    if (isMissingRelationError(error)) {
      return null;
    }

    throw error;
  }

  return mapTeamViewPreferenceRow(data as TeamViewPreferenceRow);
}

export async function createTeamSquad(teamId: string, payload: SaveTeamSquadPayload): Promise<TeamSquad> {
  const normalizedName = payload.name.trim();

  if (!normalizedName) {
    throw new Error('Informe o nome da categoria.');
  }

  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError) {
    throw authError;
  }

  const { data, error } = await supabase
    .from('team_squads')
    .insert({
      age_category: payload.ageCategory,
      created_by_user_id: authData.user?.id ?? null,
      gender_category: payload.genderCategory,
      modality: payload.modality,
      name: normalizedName,
      status: 'ACTIVE',
      team_id: teamId,
    })
    .select('id, team_id, name, modality, age_category, gender_category, status, display_order')
    .single();

  if (error) {
    throw error;
  }

  return mapTeamSquadRow(data as TeamSquadRow);
}

export async function updateTeamSquad(squadId: string, payload: SaveTeamSquadPayload): Promise<TeamSquad> {
  const normalizedName = payload.name.trim();

  if (!normalizedName) {
    throw new Error('Informe o nome da categoria.');
  }

  const { data, error } = await supabase
    .from('team_squads')
    .update({
      age_category: payload.ageCategory,
      gender_category: payload.genderCategory,
      modality: payload.modality,
      name: normalizedName,
    })
    .eq('id', squadId)
    .select('id, team_id, name, modality, age_category, gender_category, status, display_order')
    .single();

  if (error) {
    throw error;
  }

  return mapTeamSquadRow(data as TeamSquadRow);
}

export async function archiveTeamSquad(squadId: string): Promise<void> {
  const { error } = await supabase
    .from('team_squads')
    .update({ status: 'INACTIVE' })
    .eq('id', squadId);

  if (error) {
    throw error;
  }
}

export async function syncTeamSquadConfigurations(
  teamId: string,
  configurations: TeamSquadConfigurationPayload[],
): Promise<TeamSquad[]> {
  const normalizedConfigurations = configurations.filter((config) => isSportModality(config.modality));
  const desiredContexts = normalizedConfigurations.flatMap((config) => {
    return config.categories.flatMap((category) =>
      uniqueValues(category.genderCategories).map((genderCategory) => ({
        ageCategory: category.ageCategory,
        genderCategory,
        key: buildTeamSquadContextKey(config.modality, category.ageCategory, genderCategory),
        modality: config.modality,
      })),
    );
  });
  const desiredKeys = new Set(desiredContexts.map((context) => context.key));
  const desiredModalities = new Set(normalizedConfigurations.map((config) => config.modality));
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError) {
    throw authError;
  }

  const { data: existingRows, error: existingError } = await supabase
    .from('team_squads')
    .select('id, team_id, name, modality, age_category, gender_category, status, display_order')
    .eq('team_id', teamId);

  if (existingError) {
    if (isMissingRelationError(existingError)) {
      return [];
    }

    throw existingError;
  }

  const existingSquads = ((existingRows ?? []) as TeamSquadRow[]).filter((row) => isSportModality(row.modality));
  const existingByContext = existingSquads.reduce<Map<string, TeamSquadRow>>((contexts, squad) => {
    const key = buildTeamSquadContextKey(squad.modality, squad.age_category, squad.gender_category);
    const current = contexts.get(key);

    if (!current || current.status !== 'ACTIVE') {
      contexts.set(key, squad);
    }

    return contexts;
  }, new Map());
  const activeSquadsToInactivate = existingSquads.filter((squad) => {
    if (squad.status !== 'ACTIVE') {
      return false;
    }

    return !desiredModalities.has(squad.modality)
      || !desiredKeys.has(buildTeamSquadContextKey(squad.modality, squad.age_category, squad.gender_category));
  });

  await Promise.all(
    activeSquadsToInactivate.map(async (squad) => {
      const { error } = await supabase.from('team_squads').update({ status: 'INACTIVE' }).eq('id', squad.id);

      if (error) {
        throw error;
      }
    }),
  );

  await Promise.all(
    desiredContexts.map(async (context) => {
      const existingSquad = existingByContext.get(context.key);
      const nextName = getDefaultTeamSquadName(context.modality, context.ageCategory, context.genderCategory);

      if (existingSquad) {
        const { error } = await supabase
          .from('team_squads')
          .update({
            age_category: context.ageCategory,
            gender_category: context.genderCategory,
            modality: context.modality,
            name: existingSquad.name?.trim() ? existingSquad.name : nextName,
            status: 'ACTIVE',
          })
          .eq('id', existingSquad.id);

        if (error) {
          throw error;
        }

        return;
      }

      const { error } = await supabase
        .from('team_squads')
        .insert({
          age_category: context.ageCategory,
          created_by_user_id: authData.user?.id ?? null,
          gender_category: context.genderCategory,
          modality: context.modality,
          name: nextName,
          status: 'ACTIVE',
          team_id: teamId,
        });

      if (error) {
        throw error;
      }
    }),
  );

  return fetchTeamSquads(teamId);
}

export async function createTeamVenue(teamId: string, payload: SaveTeamVenuePayload, primaryVenueId?: string | null): Promise<TeamVenue> {
  const normalizedName = payload.name.trim();

  if (!normalizedName) {
    throw new Error('Informe o nome da quadra.');
  }

  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError) {
    throw authError;
  }

  const { data, error } = await supabase
    .from('venues')
    .insert({
      address_district: normalizeOptionalText(payload.addressDistrict),
      address_line: normalizeOptionalText(payload.addressLine),
      address_number: normalizeOptionalText(payload.addressNumber),
      created_by_user_id: authData.user?.id ?? null,
      name: normalizedName,
      owner_team_id: teamId,
      postal_code: normalizeOptionalText(payload.postalCode),
      region_city: normalizeOptionalText(payload.regionCity),
      region_state: normalizeOptionalText(payload.regionState),
      region_zone: normalizeOptionalText(payload.regionZone),
    })
    .select('id, name, region_state, region_city, region_zone, address_line, address_number, address_district, postal_code')
    .single();

  if (error) {
    throw error;
  }

  return mapVenueRow(data, primaryVenueId ?? null);
}

export async function updateTeamVenue(venueId: string, payload: SaveTeamVenuePayload, primaryVenueId?: string | null): Promise<TeamVenue> {
  const normalizedName = payload.name.trim();

  if (!normalizedName) {
    throw new Error('Informe o nome da quadra.');
  }

  const { data, error } = await supabase
    .from('venues')
    .update({
      address_district: normalizeOptionalText(payload.addressDistrict),
      address_line: normalizeOptionalText(payload.addressLine),
      address_number: normalizeOptionalText(payload.addressNumber),
      name: normalizedName,
      postal_code: normalizeOptionalText(payload.postalCode),
      region_city: normalizeOptionalText(payload.regionCity),
      region_state: normalizeOptionalText(payload.regionState),
      region_zone: normalizeOptionalText(payload.regionZone),
    })
    .eq('id', venueId)
    .select('id, name, region_state, region_city, region_zone, address_line, address_number, address_district, postal_code')
    .single();

  if (error) {
    throw error;
  }

  return mapVenueRow(data, primaryVenueId ?? null);
}

export async function deleteTeamVenue(teamId: string, venueId: string): Promise<TeamSummary> {
  const { data: teamRow, error: teamError } = await supabase
    .from('teams')
    .select('primary_venue_id')
    .eq('id', teamId)
    .maybeSingle();

  if (teamError) {
    throw teamError;
  }

  if (teamRow?.primary_venue_id === venueId) {
    const { error: clearPrimaryError } = await supabase
      .from('teams')
      .update({ primary_venue_id: null })
      .eq('id', teamId);

    if (clearPrimaryError) {
      throw clearPrimaryError;
    }
  }

  const { error } = await supabase
    .from('venues')
    .delete()
    .eq('id', venueId)
    .eq('owner_team_id', teamId);

  if (error) {
    throw error;
  }

  const savedTeam = await fetchTeamSummary(teamId);

  if (!savedTeam) {
    throw new Error('Nao foi possivel recarregar o time apos remover a quadra.');
  }

  return savedTeam;
}

export async function setTeamPrimaryVenue(teamId: string, venueId: string | null): Promise<TeamSummary> {
  if (venueId) {
    const { data: venueRow, error: venueError } = await supabase
      .from('venues')
      .select('id')
      .eq('id', venueId)
      .eq('owner_team_id', teamId)
      .maybeSingle();

    if (venueError) {
      throw venueError;
    }

    if (!venueRow) {
      throw new Error('A quadra selecionada nao pertence a este time.');
    }
  }

  const { error } = await supabase
    .from('teams')
    .update({ primary_venue_id: venueId })
    .eq('id', teamId);

  if (error) {
    throw error;
  }

  const savedTeam = await fetchTeamSummary(teamId);

  if (!savedTeam) {
    throw new Error('Nao foi possivel recarregar o time apos definir a quadra principal.');
  }

  return savedTeam;
}

export async function fetchTeamSummary(teamId: string): Promise<TeamSummary | null> {
  const { data: teamRow, error: teamError } = await supabase
    .from('teams')
    .select(
      'id, name, slug, crest_media_id, founded_day, founded_month, founded_year, home_match_capability, region_state, region_city, region_zone, primary_venue_id, first_color, second_color, third_color',
    )
    .eq('id', teamId)
    .maybeSingle();

  if (teamError) {
    throw teamError;
  }

  if (!teamRow) {
    return null;
  }

  const [
    { data: modalitiesRows, error: modalitiesError },
    { data: teamSettingsRow, error: teamSettingsError },
    { data: crestRow, error: crestError },
  ] = await Promise.all([
      supabase
        .from('team_modalities')
        .select('modality, default_match_frame_count')
        .eq('team_id', teamId)
        .order('modality', { ascending: true }),
      supabase
        .from('team_settings')
        .select(
          'comments_enabled, default_publish_team_events, public_feed_enabled, reactions_enabled, ui_accent_on_primary_color, ui_accent_primary_color, ui_border_default_color, ui_surface_base_color, ui_surface_card_color, ui_text_muted_color, ui_text_primary_color',
        )
        .eq('team_id', teamId)
        .maybeSingle(),
      teamRow.crest_media_id
        ? supabase.from('media_assets').select('public_url').eq('id', teamRow.crest_media_id).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
    ]);

  if (modalitiesError) {
    throw modalitiesError;
  }

  if (teamSettingsError) {
    throw teamSettingsError;
  }

  if (crestError) {
    throw crestError;
  }

  const crestUrl: string | null = crestRow?.public_url ?? null;

  return {
    id: teamRow.id,
    name: teamRow.name,
    slug: teamRow.slug,
    crest_media_id: teamRow.crest_media_id,
    crest_url: crestUrl,
    founded_day: teamRow.founded_day,
    founded_month: teamRow.founded_month,
    founded_year: teamRow.founded_year,
    modality_frame_counts: buildModalityFrameCounts(modalitiesRows),
    modalities: (modalitiesRows ?? []).map((row) => row.modality as SportModality),
    home_match_capability: teamRow.home_match_capability as HomeMatchCapability,
    region_state: teamRow.region_state,
    region_city: teamRow.region_city,
    region_zone: teamRow.region_zone,
    primary_venue_id: teamRow.primary_venue_id,
    colors: {
      first_color: teamRow.first_color,
      second_color: teamRow.second_color,
      third_color: teamRow.third_color,
    },
    settings: buildTeamSettings(teamSettingsRow),
    theme: buildTeamThemeOverrides(teamSettingsRow),
  };
}

function buildTeamThemeOverrides(row: TeamThemeSettingsRow | null): TeamExperienceThemeOverrides | null {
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

function buildTeamSettings(row: TeamSettingsRow | null) {
  if (!row) {
    return null;
  }

  return {
    comments_enabled: row.comments_enabled,
    default_publish_team_events: row.default_publish_team_events,
    public_feed_enabled: row.public_feed_enabled,
    reactions_enabled: row.reactions_enabled,
  };
}

function buildModalityFrameCounts(
  rows: Array<{ default_match_frame_count?: number | null; modality?: string | null }> | null,
): ModalityFrameCounts {
  return (rows ?? []).reduce<ModalityFrameCounts>((counts, row) => {
    if (isSportModality(row.modality)) {
      counts[row.modality] = normalizeModalityFrameCount(row.default_match_frame_count);
    }

    return counts;
  }, {});
}

async function syncDefaultTeamSquads(teamId: string, modalities: SportModality[]) {
  const normalizedModalities = normalizeModalities(modalities);

  const archiveQuery = supabase
    .from('team_squads')
    .update({ status: 'INACTIVE' })
    .eq('team_id', teamId);

  const { error: archiveError } = normalizedModalities.length
    ? await archiveQuery.not('modality', 'in', `(${normalizedModalities.join(',')})`)
    : await archiveQuery;

  if (archiveError && !isMissingRelationError(archiveError)) {
    throw archiveError;
  }

  if (!normalizedModalities.length) {
    return;
  }

  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError) {
    throw authError;
  }

  const { data: existingRows, error: existingError } = await supabase
    .from('team_squads')
    .select('id, modality')
    .eq('team_id', teamId)
    .eq('age_category', 'OPEN')
    .eq('gender_category', 'NOT_APPLICABLE')
    .in('modality', normalizedModalities);

  if (existingError && !isMissingRelationError(existingError)) {
    throw existingError;
  }

  const existingByModality = new Map(
    ((existingRows ?? []) as Array<{ id: string; modality: SportModality }>).map((row) => [row.modality, row.id]),
  );

  await Promise.all(
    normalizedModalities.map(async (modality, index) => {
      const existingSquadId = existingByModality.get(modality);

      if (existingSquadId) {
        const { error } = await supabase
          .from('team_squads')
          .update({
            display_order: index + 1,
            name: getDefaultTeamSquadName(modality),
            status: 'ACTIVE',
          })
          .eq('id', existingSquadId);

        if (error) {
          throw error;
        }

        return;
      }

      const { error } = await supabase
        .from('team_squads')
        .insert({
          age_category: 'OPEN',
          created_by_user_id: authData.user?.id ?? null,
          display_order: index + 1,
          gender_category: 'NOT_APPLICABLE',
          modality,
          name: getDefaultTeamSquadName(modality),
          status: 'ACTIVE',
          team_id: teamId,
        });

      if (error) {
        throw error;
      }
    }),
  );
}

function mapTeamSquadRow(row: TeamSquadRow): TeamSquad {
  return {
    age_category: row.age_category,
    display_order: row.display_order ?? 0,
    gender_category: row.gender_category,
    id: row.id,
    modality: row.modality,
    name: row.name,
    status: row.status,
    team_id: row.team_id,
  };
}

function mapTeamViewPreferenceRow(row: TeamViewPreferenceRow): TeamViewPreference {
  return {
    selected_gender: row.selected_gender,
    selected_modality: isSportModality(row.selected_modality) ? row.selected_modality : null,
    selected_squad_id: row.selected_squad_id,
    team_id: row.team_id,
    user_id: row.user_id,
  };
}

async function saveTeamModalityFrameCounts(
  teamId: string,
  modalities: SportModality[],
  frameCounts?: ModalityFrameCounts,
) {
  if (!frameCounts || !modalities.length) {
    return;
  }

  await Promise.all(
    normalizeModalities(modalities).map(async (modality) => {
      const { error } = await supabase
        .from('team_modalities')
        .update({
          default_match_frame_count: normalizeModalityFrameCount(frameCounts[modality]),
        })
        .eq('team_id', teamId)
        .eq('modality', modality);

      if (error) {
        throw error;
      }
    }),
  );
}

function normalizeModalityFrameCount(value?: number | null): ModalityFrameCount {
  return value === 2 ? 2 : 1;
}

function isSportModality(value?: string | null): value is SportModality {
  return value === 'FUTSAL' || value === 'SOCIETY' || value === 'FIELD';
}

function isMissingRelationError(error: { code?: string; message?: string }) {
  return error.code === '42P01'
    || error.code === 'PGRST205'
    || error.message?.toLowerCase().includes("could not find the table");
}

function mapVenueRow(
  row: {
    address_district: string | null;
    address_line: string | null;
    address_number: string | null;
    id: string;
    name: string;
    postal_code: string | null;
    region_city: string | null;
    region_state: string | null;
    region_zone: string | null;
  },
  primaryVenueId: string | null,
): TeamVenue {
  return {
    address_district: row.address_district,
    address_line: row.address_line,
    address_number: row.address_number,
    id: row.id,
    is_primary: row.id === primaryVenueId,
    name: row.name,
    postal_code: row.postal_code,
    region_city: row.region_city,
    region_state: row.region_state,
    region_zone: row.region_zone,
  };
}

function normalizeThemeColor(value?: string | null) {
  const normalized = value?.trim().toUpperCase() ?? '';
  return normalized.length ? normalized : null;
}

function normalizeOptionalText(value?: string | null) {
  const normalized = value?.trim() ?? '';
  return normalized.length ? normalized : null;
}

function normalizeModalities(modalities: SportModality[]) {
  return Array.from(new Set(modalities));
}

function uniqueValues<TValue extends string>(values: TValue[]) {
  return Array.from(new Set(values));
}

function escapeIlikePattern(value: string) {
  return value.replace(/[%_\\]/g, (match) => `\\${match}`);
}

function normalizeSearchText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`´]/g, '')
    .toLowerCase()
    .trim();
}

function buildTeamSquadContextKey(
  modality: SportModality,
  ageCategory: TeamSquadAgeCategory,
  genderCategory: TeamSquadGenderCategory,
) {
  return `${modality}:${ageCategory}:${genderCategory}`;
}

function getDefaultTeamSquadName(
  modality: SportModality,
  ageCategory: TeamSquadAgeCategory = 'OPEN',
  genderCategory: TeamSquadGenderCategory = 'NOT_APPLICABLE',
) {
  const modalityLabel = getModalityLabel(modality);
  const ageLabel = getAgeCategoryLabel(ageCategory);
  const genderLabel = genderCategory === 'NOT_APPLICABLE' ? '' : getGenderCategoryLabel(genderCategory);
  const suffix = [ageLabel, genderLabel].filter(Boolean).join(' ');

  return suffix ? `${modalityLabel} ${suffix}` : `${modalityLabel} Geral`;
}

function buildTeamLocationLabel(team: Pick<TeamSearchRow, 'region_city' | 'region_state' | 'region_zone'>) {
  const cityState = [team.region_city, team.region_state].filter(Boolean).join(', ');

  if (cityState && team.region_zone) {
    return `${cityState} • ${team.region_zone}`;
  }

  if (cityState) {
    return cityState;
  }

  return team.region_zone ?? null;
}
