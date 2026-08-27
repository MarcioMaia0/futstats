import { supabase } from '../../../lib/supabase';

export type PersonPlayerSearchScope = 'GLOBAL' | 'TEAM';

export type PersonPlayerSearchResult = {
  avatarUrl: string | null;
  displayName: string;
  fullName: string | null;
  hasLinkedUser: boolean;
  isCurrentTeamMember: boolean;
  isOperational: boolean;
  personId: string;
  playerId: string | null;
  scope: PersonPlayerSearchScope;
  teamMemberId: string | null;
  teamPlayerId: string | null;
};

export type CreatePersonClaimRequestResult = {
  claimRequestId: string | null;
  recipientCount: number;
  sentTo: 'DIRECTORS' | 'PRESIDENT' | string | null;
};

export type PersonClaimTeamSearchResult = {
  crestUrl: string | null;
  id: string;
  locationLabel: string | null;
  name: string;
  slug: string;
};

type PersonSearchRow = {
  avatar_media_id: string | null;
  full_name: string | null;
  id: string;
  nickname: string | null;
  search_name: string;
};

type PlayerSearchRow = {
  id: string;
  person_id: string;
};

type UserSearchRow = {
  avatar_url: string | null;
  display_name: string | null;
  person_id: string;
};

type TeamMemberSearchRow = {
  id: string;
  person_id: string;
};

type TeamPlayerSearchRow = {
  id: string;
  player_id: string;
  team_member_id: string;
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

type MediaAssetRow = {
  id: string;
  public_url: string | null;
};

type TeamPersonClaimSearchRpcRow = {
  avatar_url: string | null;
  display_name: string;
  full_name: string | null;
  has_linked_user: boolean;
  is_operational: boolean;
  person_id: string;
  player_id: string | null;
  team_member_id: string;
  team_player_id: string | null;
};

const MIN_PERSON_SEARCH_QUERY_LENGTH = 2;
const PERSON_SEARCH_LIMIT = 20;
const TEAM_SEARCH_LIMIT = 20;

export async function searchTeamsForPersonClaim(query: string): Promise<PersonClaimTeamSearchResult[]> {
  const normalizedQuery = query.trim();

  if (normalizedQuery.length < MIN_PERSON_SEARCH_QUERY_LENGTH) {
    return [];
  }

  const { data: teamRows, error: teamsError } = await supabase
    .from('teams')
    .select('id, name, slug, crest_media_id, region_state, region_city, region_zone')
    .ilike('name', `%${escapeIlikePattern(normalizedQuery)}%`)
    .order('name', { ascending: true })
    .limit(TEAM_SEARCH_LIMIT);

  if (teamsError) {
    throw teamsError;
  }

  const teams = (teamRows ?? []) as TeamSearchRow[];
  const crestMediaIds = uniqueValues(teams.map((team) => team.crest_media_id).filter(Boolean) as string[]);
  const { data: mediaRows, error: mediaError } = crestMediaIds.length
    ? await supabase
        .from('media_assets')
        .select('id, public_url')
        .in('id', crestMediaIds)
    : { data: [], error: null };

  if (mediaError) {
    throw mediaError;
  }

  const mediaById = new Map(((mediaRows ?? []) as MediaAssetRow[]).map((media) => [media.id, media.public_url]));

  return teams.map((team) => ({
    crestUrl: team.crest_media_id ? mediaById.get(team.crest_media_id) ?? null : null,
    id: team.id,
    locationLabel: buildTeamLocationLabel(team),
    name: team.name,
    slug: team.slug,
  }));
}

export async function searchPeopleAndPlayers(query: string, teamId?: string | null): Promise<PersonPlayerSearchResult[]> {
  const normalizedQuery = normalizeSearchQuery(query);

  if (normalizedQuery.length < MIN_PERSON_SEARCH_QUERY_LENGTH) {
    return [];
  }

  if (teamId) {
    return searchTeamPeopleForPersonClaim(normalizedQuery, teamId);
  }

  const { data: personRows, error: personsError } = await supabase
    .from('persons')
    .select('id, full_name, nickname, search_name, avatar_media_id')
    .ilike('search_name', `%${escapeIlikePattern(normalizedQuery)}%`)
    .order('nickname', { ascending: true })
    .limit(PERSON_SEARCH_LIMIT);

  if (personsError) {
    throw personsError;
  }

  const persons = (personRows ?? []) as PersonSearchRow[];
  const personIds = uniqueValues(persons.map((person) => person.id));

  if (!personIds.length) {
    return [];
  }

  const avatarMediaIds = uniqueValues(persons.map((person) => person.avatar_media_id).filter(Boolean) as string[]);

  const [
    { data: playerRows, error: playersError },
    { data: userRows, error: usersError },
    { data: mediaRows, error: mediaError },
    { data: teamMemberRows, error: teamMembersError },
  ] = await Promise.all([
    supabase
      .from('players')
      .select('id, person_id')
      .in('person_id', personIds),
    supabase
      .from('users')
      .select('person_id, display_name, avatar_url')
      .in('person_id', personIds),
    avatarMediaIds.length
      ? supabase
          .from('media_assets')
          .select('id, public_url')
          .in('id', avatarMediaIds)
      : Promise.resolve({ data: [], error: null }),
    teamId
      ? supabase
          .from('team_members')
          .select('id, person_id')
          .eq('team_id', teamId)
          .eq('membership_status', 'ACTIVE')
          .in('person_id', personIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (playersError) {
    throw playersError;
  }

  if (usersError) {
    throw usersError;
  }

  if (mediaError) {
    throw mediaError;
  }

  if (teamMembersError) {
    throw teamMembersError;
  }

  const players = (playerRows ?? []) as PlayerSearchRow[];
  const users = (userRows ?? []) as UserSearchRow[];
  const teamMembers = (teamMemberRows ?? []) as TeamMemberSearchRow[];
  const teamMemberIds = uniqueValues(teamMembers.map((member) => member.id));

  const { data: teamPlayerRows, error: teamPlayersError } = teamMemberIds.length
    ? await supabase
        .from('team_players')
        .select('id, team_member_id, player_id')
        .eq('status', 'ACTIVE')
        .in('team_member_id', teamMemberIds)
    : { data: [], error: null };

  if (teamPlayersError) {
    throw teamPlayersError;
  }

  const playerByPersonId = new Map(players.map((player) => [player.person_id, player]));
  const userByPersonId = new Map(users.map((user) => [user.person_id, user]));
  const mediaById = new Map(((mediaRows ?? []) as MediaAssetRow[]).map((media) => [media.id, media]));
  const teamMemberByPersonId = new Map(teamMembers.map((member) => [member.person_id, member]));
  const teamPlayerByTeamMemberId = new Map(((teamPlayerRows ?? []) as TeamPlayerSearchRow[]).map((teamPlayer) => [teamPlayer.team_member_id, teamPlayer]));

  return persons.map((person) => {
    const player = playerByPersonId.get(person.id) ?? null;
    const user = userByPersonId.get(person.id) ?? null;
    const teamMember = teamMemberByPersonId.get(person.id) ?? null;
    const teamPlayer = teamMember ? teamPlayerByTeamMemberId.get(teamMember.id) ?? null : null;
    const avatarUrl = user?.avatar_url ?? (person.avatar_media_id ? mediaById.get(person.avatar_media_id)?.public_url ?? null : null);

    return {
      avatarUrl,
      displayName: normalizeDisplayName(user?.display_name, person.nickname, person.full_name),
      fullName: person.full_name,
      hasLinkedUser: Boolean(user),
      isCurrentTeamMember: Boolean(teamMember),
      isOperational: !user,
      personId: person.id,
      playerId: player?.id ?? null,
      scope: teamMember ? 'TEAM' : 'GLOBAL',
      teamMemberId: teamMember?.id ?? null,
      teamPlayerId: teamPlayer?.id ?? null,
    };
  });
}

async function searchTeamPeopleForPersonClaim(query: string, teamId: string): Promise<PersonPlayerSearchResult[]> {
  const { data, error } = await supabase.rpc('search_team_people_for_person_claim', {
    p_limit: PERSON_SEARCH_LIMIT,
    p_query: query,
    p_team_id: teamId,
  });

  if (error) {
    throw error;
  }

  return ((data ?? []) as TeamPersonClaimSearchRpcRow[]).map((row) => ({
    avatarUrl: row.avatar_url,
    displayName: row.display_name,
    fullName: row.full_name,
    hasLinkedUser: row.has_linked_user,
    isCurrentTeamMember: true,
    isOperational: row.is_operational,
    personId: row.person_id,
    playerId: row.player_id,
    scope: 'TEAM',
    teamMemberId: row.team_member_id,
    teamPlayerId: row.team_player_id,
  }));
}

export async function createPersonClaimRequest(result: PersonPlayerSearchResult): Promise<CreatePersonClaimRequestResult> {
  if (!result.teamMemberId) {
    throw new Error('TEAM_MEMBER_REQUIRED_FOR_PERSON_CLAIM');
  }

  const { data, error } = await supabase.rpc('create_person_claim_request', {
    p_source_team_member_id: result.teamMemberId,
    p_source_team_player_id: result.teamPlayerId,
  });

  if (error) {
    throw error;
  }

  const payload = (data ?? {}) as {
    claim_request?: {
      id?: string | null;
    };
    routing?: {
      recipient_count?: number | null;
      sent_to?: string | null;
    };
  };

  return {
    claimRequestId: payload.claim_request?.id ?? null,
    recipientCount: payload.routing?.recipient_count ?? 0,
    sentTo: payload.routing?.sent_to ?? null,
  };
}

function normalizeDisplayName(...values: Array<string | null | undefined>) {
  return values.map((value) => value?.trim()).find(Boolean) ?? 'Pessoa sem nome';
}

function normalizeSearchQuery(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function escapeIlikePattern(value: string) {
  return value.replace(/[%_\\]/g, (character) => `\\${character}`);
}

function uniqueValues<T>(values: T[]) {
  return Array.from(new Set(values));
}

function buildTeamLocationLabel(team: TeamSearchRow) {
  return [team.region_city, team.region_state, team.region_zone].filter(Boolean).join(' - ') || null;
}
