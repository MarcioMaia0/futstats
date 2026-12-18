import { supabase } from '../../../lib/supabase';
import { mapDatabaseDominantFoot, type DatabaseDominantFoot, type PlayerDominantFoot } from '../../../config/dominantFoot';
import { getModalityPositionShortLabel, type ModalityPositionCode } from '../../../config/modalityPositions';
import type { PersonGender } from '../../../config/personGender';
import type { SportModality } from './teamService';

export type TeamRosterRole = 'PLAYER' | 'COMMITTEE' | 'DIRECTOR' | 'PRESIDENT';
export type TeamRosterPlayerFrameType = 'FIRST_FRAME' | 'SECOND_FRAME';
export type TeamRosterStaffFrameType = 'FIRST_FRAME' | 'SECOND_FRAME';
export type TeamRosterStaffFunction = 'HEAD_COACH';
export type QuickRosterPersonCandidateSource = 'APP_PERSON' | 'APP_PLAYER' | 'TEAM_GUEST_HISTORY' | 'TEAM_ROSTER';

export type QuickRosterPersonSearchCandidate = {
  avatarUrl: string | null;
  defaultShirtNumber?: number | null;
  displayName: string;
  fullName: string | null;
  gender?: PersonGender | null;
  id: string;
  nickname: string | null;
  personId?: string | null;
  playerId?: string | null;
  source: QuickRosterPersonCandidateSource;
  teamMemberId?: string | null;
  teamPlayerId?: string | null;
  username?: string | null;
};

export type TeamRosterMember = {
  avatarUrl: string | null;
  displayName: string;
  dominantFoot: PlayerDominantFoot | null;
  fullName: string | null;
  frameDefaultsByModality: Partial<Record<SportModality, 'UNASSIGNED' | 'FIRST_FRAME' | 'SECOND_FRAME'>>;
  gender: PersonGender | null;
  hasLinkedUser: boolean;
  id: string;
  isOperational: boolean;
  jerseyNumbersBySquadFrame: Partial<Record<string, Partial<Record<TeamRosterPlayerFrameType, number | null>>>>;
  jerseyNumbersBySquadId: Partial<Record<string, number | null>>;
  joinedAtLabel: string;
  nickname: string | null;
  playerId: string | null;
  personId: string;
  playerFrameContextsBySquadId: Partial<Record<string, Partial<Record<TeamRosterPlayerFrameType, ModalityPositionCode[]>>>>;
  positionCodesByModality: Partial<Record<SportModality, ModalityPositionCode[]>>;
  positionLabelsByModality: Partial<Record<SportModality, string[]>>;
  positionLabel: string | null;
  roles: TeamRosterRole[];
  shirtNumber: number | null;
  staffFrameAssignmentsBySquadId: Partial<Record<string, TeamRosterStaffFrameType[]>>;
  staffSquadIdsByRole: Partial<Record<Exclude<TeamRosterRole, 'PLAYER'>, string[]>>;
  squadIds: string[];
  teamPlayerId: string | null;
};

export type CreateQuickTeamRosterPersonPayload = {
  addAsCommittee?: boolean;
  addAsDirector?: boolean;
  addAsPlayer: boolean;
  avatarUploadToken?: string | null;
  dominantFoot: 'RIGHT' | 'LEFT' | 'BOTH' | null;
  fullName: string;
  gender: PersonGender | null;
  modality: string | null;
  nickname: string;
  positionCodes: string[];
  selectedPersonId?: string | null;
  selectedPlayerId?: string | null;
  shirtNumber?: string | null;
  sportContexts?: Partial<Record<SportModality, {
    frameType: 'UNASSIGNED' | 'FIRST_FRAME' | 'SECOND_FRAME';
    positionCodes: ModalityPositionCode[];
    squadIds: string[];
  }>>;
};

export type SaveTeamRosterMemberConfigPayload = {
  addAsPlayer?: boolean;
  avatarUploadToken?: string | null;
  fullName?: string | null;
  gender: PersonGender | null;
  jerseyNumbersBySquadFrame?: Partial<Record<string, Partial<Record<TeamRosterPlayerFrameType, number | null>>>>;
  jerseyNumbersBySquadId?: Partial<Record<string, number | null>>;
  nickname?: string | null;
  playerFrameAssignments?: Array<{
    frameType: TeamRosterPlayerFrameType;
    positionCodes: ModalityPositionCode[];
    squadId: string;
  }>;
  staffFrameAssignments?: Array<{
    frameType: TeamRosterStaffFrameType;
    squadId: string;
    staffFunction: TeamRosterStaffFunction;
  }>;
  positionCodesByModality?: Partial<Record<SportModality, ModalityPositionCode[]>>;
  staffSquadIdsByRole?: Partial<Record<Exclude<TeamRosterRole, 'PLAYER'>, string[]>>;
  squadIds: string[];
  dominantFoot?: PlayerDominantFoot | null;
};

export type StartTeamPresidencyElectionPayload = {
  candidateTeamMemberId: string;
  createdByTeamMemberId: string;
  teamId: string;
};

type QuickPersonCandidateRow = {
  avatar_url: string | null;
  default_shirt_number: number | null;
  display_name: string | null;
  full_name: string | null;
  gender: PersonGender | null;
  id: string;
  nickname: string | null;
  person_id: string | null;
  player_id: string | null;
  source: QuickRosterPersonCandidateSource;
  team_member_id: string | null;
  team_player_id: string | null;
  username: string | null;
};

type TeamMemberRow = {
  id: string;
  joined_at: string | null;
  person_id: string;
};

type PersonRow = {
  avatar_media_id: string | null;
  full_name: string | null;
  gender: PersonGender | null;
  id: string;
  nickname: string | null;
};

type UserRow = {
  avatar_url: string | null;
  display_name: string | null;
  id: string;
  person_id: string;
};

type PlayerPositionRow = {
  modality_position_id: string;
  player_id: string;
};

type TeamPlayerRow = {
  id: string;
  player_id: string;
  team_member_id: string;
};

type PlayerRow = {
  dominant_foot: DatabaseDominantFoot | null;
  id: string;
};

type ModalityPositionRow = {
  code: ModalityPositionCode;
  id: string;
  label: string;
  modality: SportModality;
  sort_order: number;
};

type UserTeamRoleRow = {
  role: TeamRosterRole;
  user_id: string;
};

type MediaAssetRow = {
  id: string;
  public_url: string | null;
};

type TeamPlayerFrameDefaultRow = {
  default_frame_type: 'UNASSIGNED' | 'FIRST_FRAME' | 'SECOND_FRAME';
  modality: SportModality;
  player_id: string;
};

type TeamSquadPlayerRow = {
  default_jersey_number: number | null;
  team_player_id: string;
  team_squad_id: string;
};

type TeamSquadPlayerFrameAssignmentRow = {
  default_jersey_number: number | null;
  frame_type: TeamRosterPlayerFrameType;
  id: string;
  team_player_id: string;
  team_squad_id: string;
};

type TeamSquadPlayerFramePositionRow = {
  modality_position_id: string;
  team_squad_player_frame_assignment_id: string;
};

type TeamSquadStaffAssignmentRow = {
  role: Exclude<TeamRosterRole, 'PLAYER'>;
  team_member_id: string;
  team_squad_id: string;
};

type TeamSquadStaffFrameAssignmentRow = {
  frame_type: TeamRosterStaffFrameType;
  staff_function: TeamRosterStaffFunction;
  team_member_id: string;
  team_squad_id: string;
};

export async function fetchTeamRoster(teamId: string): Promise<TeamRosterMember[]> {
  const { data: memberRows, error: membersError } = await supabase
    .from('team_members')
    .select('id, person_id, joined_at')
    .eq('team_id', teamId)
    .eq('membership_status', 'ACTIVE')
    .order('joined_at', { ascending: true, nullsFirst: false });

  if (membersError) {
    throw membersError;
  }

  const members = (memberRows ?? []) as TeamMemberRow[];

  if (!members.length) {
    return [];
  }

  const personIds = uniqueValues(members.map((member) => member.person_id));

  const memberIds = uniqueValues(members.map((member) => member.id));

  const [
    { data: personRows, error: personsError },
    { data: userRows, error: usersError },
    { data: teamPlayerRows, error: teamPlayersError },
  ] = await Promise.all([
    supabase
      .from('persons')
      .select('id, full_name, nickname, gender, avatar_media_id')
      .in('id', personIds),
    supabase
      .from('users')
      .select('id, person_id, display_name, avatar_url')
      .in('person_id', personIds)
      .is('deleted_at', null),
    supabase
      .from('team_players')
      .select('id, team_member_id, player_id')
      .in('team_member_id', memberIds)
      .eq('status', 'ACTIVE'),
  ]);

  if (personsError) {
    throw personsError;
  }

  if (usersError) {
    throw usersError;
  }

  if (teamPlayersError) {
    throw teamPlayersError;
  }

  const people = (personRows ?? []) as PersonRow[];
  const users = (userRows ?? []) as UserRow[];
  const teamPlayers = (teamPlayerRows ?? []) as TeamPlayerRow[];

  const userIds = uniqueValues(users.map((user) => user.id));
  const playerIds = uniqueValues(teamPlayers.map((teamPlayer) => teamPlayer.player_id));
  const teamPlayerIds = uniqueValues(teamPlayers.map((teamPlayer) => teamPlayer.id));
  const avatarMediaIds = uniqueValues(people.map((person) => person.avatar_media_id).filter(Boolean) as string[]);

  const [
    { data: roleRows, error: rolesError },
    { data: playerRows, error: playersError },
    { data: playerPositionRows, error: playerPositionsError },
    { data: frameDefaultRows, error: frameDefaultsError },
    { data: squadPlayerRows, error: squadPlayersError },
    { data: squadStaffRows, error: squadStaffError },
    { data: squadStaffFrameRows, error: squadStaffFrameError },
    { data: mediaRows, error: mediaError },
    { data: modalityPositionRows, error: modalityPositionsError },
  ] = await Promise.all([
    userIds.length
      ? supabase
          .from('user_team_roles')
          .select('user_id, role')
          .eq('team_id', teamId)
          .is('revoked_at', null)
          .in('user_id', userIds)
      : Promise.resolve({ data: [], error: null }),
    playerIds.length
      ? supabase
          .from('players')
          .select('id, dominant_foot')
          .in('id', playerIds)
      : Promise.resolve({ data: [], error: null }),
    playerIds.length
      ? supabase
          .from('player_positions')
          .select('player_id, modality_position_id')
          .in('player_id', playerIds)
      : Promise.resolve({ data: [], error: null }),
    playerIds.length
      ? supabase
          .from('team_player_frame_defaults')
          .select('player_id, modality, default_frame_type')
          .eq('team_id', teamId)
          .in('player_id', playerIds)
      : Promise.resolve({ data: [], error: null }),
    teamPlayerIds.length
      ? supabase
          .from('team_squad_players')
          .select('team_player_id, team_squad_id, default_jersey_number')
          .in('team_player_id', teamPlayerIds)
          .eq('status', 'ACTIVE')
      : Promise.resolve({ data: [], error: null }),
    memberIds.length
      ? supabase
          .from('team_squad_staff_assignments')
          .select('team_member_id, team_squad_id, role')
          .in('team_member_id', memberIds)
          .eq('status', 'ACTIVE')
      : Promise.resolve({ data: [], error: null }),
    memberIds.length
      ? supabase
          .from('team_squad_staff_frame_assignments')
          .select('team_member_id, team_squad_id, staff_function, frame_type')
          .in('team_member_id', memberIds)
          .eq('status', 'ACTIVE')
          .eq('role', 'COMMITTEE')
          .eq('staff_function', 'HEAD_COACH')
      : Promise.resolve({ data: [], error: null }),
    avatarMediaIds.length
      ? supabase
          .from('media_assets')
          .select('id, public_url')
          .in('id', avatarMediaIds)
      : Promise.resolve({ data: [], error: null }),
    playerIds.length
      ? supabase
          .from('modality_positions')
          .select('id, code, label, modality, sort_order')
          .eq('is_active', true)
          .order('sort_order', { ascending: true })
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (rolesError) {
    throw rolesError;
  }

  if (playersError) {
    throw playersError;
  }

  if (playerPositionsError) {
    throw playerPositionsError;
  }

  if (frameDefaultsError) {
    throw frameDefaultsError;
  }

  if (squadPlayersError && !isMissingRelationError(squadPlayersError)) {
    throw squadPlayersError;
  }

  if (squadStaffError && !isMissingRelationError(squadStaffError)) {
    throw squadStaffError;
  }

  if (squadStaffFrameError && !isMissingRelationError(squadStaffFrameError)) {
    throw squadStaffFrameError;
  }

  if (mediaError) {
    throw mediaError;
  }

  const positionRows = (playerPositionRows ?? []) as PlayerPositionRow[];

  if (modalityPositionsError) {
    throw modalityPositionsError;
  }

  const { data: playerFrameAssignmentRows, error: playerFrameAssignmentsError } = teamPlayerIds.length
    ? await supabase
        .from('team_squad_player_frame_assignments')
        .select('id, team_player_id, team_squad_id, frame_type, default_jersey_number')
        .in('team_player_id', teamPlayerIds)
        .eq('status', 'ACTIVE')
    : { data: [], error: null };

  if (playerFrameAssignmentsError && !isMissingRelationError(playerFrameAssignmentsError)) {
    throw playerFrameAssignmentsError;
  }

  const playerFrameAssignments = (playerFrameAssignmentRows ?? []) as TeamSquadPlayerFrameAssignmentRow[];
  const playerFrameAssignmentIds = uniqueValues(playerFrameAssignments.map((assignment) => assignment.id));
  const { data: playerFramePositionRows, error: playerFramePositionsError } = playerFrameAssignmentIds.length
    ? await supabase
        .from('team_squad_player_frame_positions')
        .select('team_squad_player_frame_assignment_id, modality_position_id')
        .in('team_squad_player_frame_assignment_id', playerFrameAssignmentIds)
    : { data: [], error: null };

  if (playerFramePositionsError && !isMissingRelationError(playerFramePositionsError)) {
    throw playerFramePositionsError;
  }

  const personById = new Map(people.map((person) => [person.id, person]));
  const userByPersonId = new Map(users.map((user) => [user.person_id, user]));
  const teamPlayerByMemberId = new Map(teamPlayers.map((teamPlayer) => [teamPlayer.team_member_id, teamPlayer]));
  const playerById = new Map(((playerRows ?? []) as PlayerRow[]).map((player) => [player.id, player]));
  const mediaById = new Map(((mediaRows ?? []) as MediaAssetRow[]).map((media) => [media.id, media]));
  const rolesByUserId = groupRolesByUserId((roleRows ?? []) as UserTeamRoleRow[]);
  const positionLabelsByPlayerId = groupPositionLabelsByPlayerId(
    positionRows,
    (modalityPositionRows ?? []) as ModalityPositionRow[],
  );
  const positionLabelsByModalityByPlayerId = groupPositionLabelsByModalityByPlayerId(
    positionRows,
    (modalityPositionRows ?? []) as ModalityPositionRow[],
  );
  const positionCodesByModalityByPlayerId = groupPositionCodesByModalityByPlayerId(
    positionRows,
    (modalityPositionRows ?? []) as ModalityPositionRow[],
  );
  const frameDefaultsByPlayerId = groupFrameDefaultsByPlayerId((frameDefaultRows ?? []) as TeamPlayerFrameDefaultRow[]);
  const jerseyNumbersBySquadIdByTeamPlayerId = groupJerseyNumbersBySquadIdByTeamPlayerId((squadPlayerRows ?? []) as TeamSquadPlayerRow[]);
  const jerseyNumbersBySquadFrameByTeamPlayerId = groupJerseyNumbersBySquadFrameByTeamPlayerId(playerFrameAssignments, jerseyNumbersBySquadIdByTeamPlayerId);
  const squadIdsByTeamPlayerId = groupSquadIdsByTeamPlayerId((squadPlayerRows ?? []) as TeamSquadPlayerRow[]);
  const playerFrameContextsBySquadIdByTeamPlayerId = groupPlayerFrameContextsBySquadIdByTeamPlayerId(
    playerFrameAssignments,
    (playerFramePositionRows ?? []) as TeamSquadPlayerFramePositionRow[],
    (modalityPositionRows ?? []) as ModalityPositionRow[],
  );
  const staffSquadIdsByRoleByMemberId = groupStaffSquadIdsByRoleByMemberId((squadStaffRows ?? []) as TeamSquadStaffAssignmentRow[]);
  const staffRolesByMemberId = groupStaffRolesByMemberId((squadStaffRows ?? []) as TeamSquadStaffAssignmentRow[]);
  const staffFrameAssignmentsBySquadIdByMemberId = groupStaffFrameAssignmentsBySquadIdByMemberId(
    (squadStaffFrameRows ?? []) as TeamSquadStaffFrameAssignmentRow[],
  );

  return members.map((member) => {
    const person = personById.get(member.person_id);
    const user = userByPersonId.get(member.person_id);
    const teamPlayer = teamPlayerByMemberId.get(member.id);
    const roles = uniqueRoles([
      ...(teamPlayer ? ['PLAYER' as TeamRosterRole] : []),
      ...(user ? rolesByUserId.get(user.id) ?? [] : []),
      ...(staffRolesByMemberId.get(member.id) ?? []),
    ]);
    const displayName = normalizeDisplayName(user?.display_name, person?.nickname, person?.full_name);
    const player = teamPlayer ? playerById.get(teamPlayer.player_id) : null;
    const avatarUrl = user?.avatar_url ?? (person?.avatar_media_id ? mediaById.get(person.avatar_media_id)?.public_url ?? null : null);
    const positionLabels = teamPlayer ? positionLabelsByPlayerId.get(teamPlayer.player_id) ?? [] : [];
    const positionLabelsByModality = teamPlayer ? positionLabelsByModalityByPlayerId.get(teamPlayer.player_id) ?? {} : {};
    const positionCodesByModality = teamPlayer ? positionCodesByModalityByPlayerId.get(teamPlayer.player_id) ?? {} : {};
    const frameDefaultsByModality = teamPlayer ? frameDefaultsByPlayerId.get(teamPlayer.player_id) ?? {} : {};
    const squadIds = teamPlayer ? squadIdsByTeamPlayerId.get(teamPlayer.id) ?? [] : [];

    return {
      avatarUrl,
      displayName,
      dominantFoot: mapDatabaseDominantFoot(player?.dominant_foot),
      frameDefaultsByModality,
      fullName: person?.full_name ?? null,
      gender: person?.gender ?? null,
      hasLinkedUser: Boolean(user),
      id: member.id,
      isOperational: !user,
      jerseyNumbersBySquadFrame: teamPlayer ? jerseyNumbersBySquadFrameByTeamPlayerId.get(teamPlayer.id) ?? {} : {},
      jerseyNumbersBySquadId: teamPlayer ? jerseyNumbersBySquadIdByTeamPlayerId.get(teamPlayer.id) ?? {} : {},
      joinedAtLabel: formatJoinedAtLabel(member.joined_at, Boolean(user)),
      nickname: person?.nickname ?? null,
      playerId: teamPlayer?.player_id ?? null,
      personId: member.person_id,
      playerFrameContextsBySquadId: teamPlayer ? playerFrameContextsBySquadIdByTeamPlayerId.get(teamPlayer.id) ?? {} : {},
      positionCodesByModality,
      positionLabelsByModality,
      positionLabel: positionLabels.length ? positionLabels.join(', ') : null,
      roles,
      shirtNumber: teamPlayer
        ? getFirstJerseyNumberByFrame(
            jerseyNumbersBySquadFrameByTeamPlayerId.get(teamPlayer.id) ?? {},
            jerseyNumbersBySquadIdByTeamPlayerId.get(teamPlayer.id) ?? {},
          )
        : null,
      staffFrameAssignmentsBySquadId: staffFrameAssignmentsBySquadIdByMemberId.get(member.id) ?? {},
      staffSquadIdsByRole: staffSquadIdsByRoleByMemberId.get(member.id) ?? {},
      squadIds,
      teamPlayerId: teamPlayer?.id ?? null,
    };
  });
}

export async function createQuickTeamRosterPerson(
  teamId: string,
  payload: CreateQuickTeamRosterPersonPayload,
): Promise<void> {
  const { error } = await supabase.rpc('create_team_roster_quick_person', {
    p_payload: {
      add_as_player: payload.addAsPlayer,
      add_as_committee: payload.addAsCommittee ?? false,
      add_as_director: payload.addAsDirector ?? false,
      avatar_upload_token: payload.avatarUploadToken ?? null,
      full_name: payload.fullName,
      gender: payload.gender,
      dominant_foot: payload.dominantFoot ?? null,
      modality: payload.modality,
      nickname: payload.nickname,
      position_codes: payload.positionCodes,
      selected_person_id: payload.selectedPersonId ?? null,
      selected_player_id: payload.selectedPlayerId ?? null,
      sport_contexts: buildSportContextsPayload(payload.sportContexts, payload.shirtNumber),
    },
    p_team_id: teamId,
  });

  if (error) {
    throw error;
  }
}

export async function searchQuickPersonCandidates(
  teamId: string,
  query: string,
  limit = 8,
): Promise<QuickRosterPersonSearchCandidate[]> {
  const normalizedQuery = query.trim();

  if (normalizedQuery.length < 2) {
    return [];
  }

  const { data, error } = await supabase.rpc('search_quick_person_candidates', {
    p_limit: limit,
    p_query: normalizedQuery,
    p_team_id: teamId,
  });

  if (error) {
    throw error;
  }

  return ((data ?? []) as QuickPersonCandidateRow[]).map((row) => ({
    avatarUrl: row.avatar_url ?? null,
    defaultShirtNumber: row.default_shirt_number ?? null,
    displayName: row.display_name ?? row.nickname ?? row.full_name ?? row.username ?? 'Pessoa',
    fullName: row.full_name ?? null,
    gender: row.gender ?? null,
    id: row.id,
    nickname: row.nickname ?? null,
    personId: row.person_id ?? null,
    playerId: row.player_id ?? null,
    source: row.source,
    teamMemberId: row.team_member_id ?? null,
    teamPlayerId: row.team_player_id ?? null,
    username: row.username ?? null,
  }));
}

export async function saveTeamRosterMemberConfig(
  teamMemberId: string,
  payload: SaveTeamRosterMemberConfigPayload,
): Promise<void> {
  const { error } = await supabase.rpc('save_team_roster_member_config', {
    p_payload: {
      add_as_player: payload.addAsPlayer ?? false,
      avatar_upload_token: payload.avatarUploadToken ?? null,
      dominant_foot: payload.dominantFoot ?? null,
      full_name: payload.fullName ?? null,
      gender: payload.gender,
      nickname: payload.nickname ?? null,
      player_frame_assignments: (payload.playerFrameAssignments ?? []).map((assignment) => ({
        frame_type: assignment.frameType,
        position_codes: assignment.positionCodes,
        squad_id: assignment.squadId,
      })),
      staff_frame_assignments: (payload.staffFrameAssignments ?? []).map((assignment) => ({
        frame_type: assignment.frameType,
        squad_id: assignment.squadId,
        staff_function: assignment.staffFunction,
      })),
      position_codes_by_modality: payload.positionCodesByModality ?? {},
      jersey_numbers_by_squad_frame: payload.jerseyNumbersBySquadFrame ?? {},
      jersey_numbers_by_squad_id: payload.jerseyNumbersBySquadId ?? {},
      staff_squad_ids_by_role: payload.staffSquadIdsByRole ?? {},
      squad_ids: uniqueValues(payload.squadIds),
    },
    p_team_member_id: teamMemberId,
  });

  if (error) {
    throw error;
  }
}

export async function startTeamPresidencyElection(
  payload: StartTeamPresidencyElectionPayload,
): Promise<void> {
  const { error } = await supabase.rpc('start_team_presidency_election', {
    p_candidate_team_member_id: payload.candidateTeamMemberId,
    p_team_id: payload.teamId,
  });

  if (error) {
    throw error;
  }
}

export async function saveTeamPlayerSquads(teamPlayerId: string, squadIds: string[]): Promise<void> {
  const normalizedSquadIds = uniqueValues(squadIds);

  const { error: deactivateError } = await supabase
    .from('team_squad_players')
    .update({ status: 'INACTIVE' })
    .eq('team_player_id', teamPlayerId)
    .eq('status', 'ACTIVE');

  if (deactivateError) {
    throw deactivateError;
  }

  if (!normalizedSquadIds.length) {
    return;
  }

  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError) {
    throw authError;
  }

  const { error: insertError } = await supabase
    .from('team_squad_players')
    .insert(
      normalizedSquadIds.map((teamSquadId) => ({
        created_by_user_id: authData.user?.id ?? null,
        status: 'ACTIVE',
        team_player_id: teamPlayerId,
        team_squad_id: teamSquadId,
      })),
    );

  if (insertError) {
    throw insertError;
  }
}

function buildSportContextsPayload(
  sportContexts?: CreateQuickTeamRosterPersonPayload['sportContexts'],
  shirtNumber?: string | null,
) {
  const jerseyNumber = normalizeJerseyNumber(shirtNumber);

  return Object.entries(sportContexts ?? {}).map(([modality, context]) => ({
    default_frame_type: context?.frameType ?? 'UNASSIGNED',
    default_jersey_number: jerseyNumber,
    modality,
    position_codes: context?.positionCodes ?? [],
    squad_ids: context?.squadIds ?? [],
  }));
}

function normalizeJerseyNumber(value?: string | null) {
  const normalizedValue = String(value ?? '').replace(/[^0-9]/g, '');

  if (!normalizedValue) {
    return null;
  }

  const jerseyNumber = Number(normalizedValue);

  return jerseyNumber > 0 ? jerseyNumber : null;
}

function groupRolesByUserId(rows: UserTeamRoleRow[]) {
  const grouped = new Map<string, TeamRosterRole[]>();

  for (const row of rows) {
    grouped.set(row.user_id, uniqueRoles([...(grouped.get(row.user_id) ?? []), row.role]));
  }

  return grouped;
}

function groupPositionLabelsByPlayerId(rows: PlayerPositionRow[], modalityPositions: ModalityPositionRow[]) {
  const labelByPositionId = new Map(
    modalityPositions.map((position) => [
      position.id,
      getModalityPositionShortLabel(position.modality, position.code),
    ]),
  );
  const grouped = new Map<string, string[]>();

  for (const row of rows) {
    const label = labelByPositionId.get(row.modality_position_id);

    if (!label) {
      continue;
    }

    grouped.set(row.player_id, uniqueValues([...(grouped.get(row.player_id) ?? []), label]));
  }

  return grouped;
}

function groupPositionLabelsByModalityByPlayerId(rows: PlayerPositionRow[], modalityPositions: ModalityPositionRow[]) {
  const positionById = new Map(modalityPositions.map((position) => [position.id, position]));
  const grouped = new Map<string, Partial<Record<SportModality, string[]>>>();

  for (const row of rows) {
    const position = positionById.get(row.modality_position_id);

    if (!position) {
      continue;
    }

    const current = grouped.get(row.player_id) ?? {};
    current[position.modality] = uniqueValues([
      ...(current[position.modality] ?? []),
      getModalityPositionShortLabel(position.modality, position.code),
    ]);
    grouped.set(row.player_id, current);
  }

  return grouped;
}

function groupPositionCodesByModalityByPlayerId(rows: PlayerPositionRow[], modalityPositions: ModalityPositionRow[]) {
  const positionById = new Map(modalityPositions.map((position) => [position.id, position]));
  const grouped = new Map<string, Partial<Record<SportModality, ModalityPositionCode[]>>>();

  for (const row of rows) {
    const position = positionById.get(row.modality_position_id);

    if (!position) {
      continue;
    }

    const current = grouped.get(row.player_id) ?? {};
    current[position.modality] = uniqueValues([
      ...(current[position.modality] ?? []),
      position.code,
    ]);
    grouped.set(row.player_id, current);
  }

  return grouped;
}

function groupFrameDefaultsByPlayerId(rows: TeamPlayerFrameDefaultRow[]) {
  const grouped = new Map<string, Partial<Record<SportModality, 'UNASSIGNED' | 'FIRST_FRAME' | 'SECOND_FRAME'>>>();

  for (const row of rows) {
    const current = grouped.get(row.player_id) ?? {};
    current[row.modality] = row.default_frame_type;
    grouped.set(row.player_id, current);
  }

  return grouped;
}

function groupJerseyNumbersBySquadIdByTeamPlayerId(rows: TeamSquadPlayerRow[]) {
  const grouped = new Map<string, Partial<Record<string, number | null>>>();

  for (const row of rows) {
    const current = grouped.get(row.team_player_id) ?? {};
    current[row.team_squad_id] = row.default_jersey_number;
    grouped.set(row.team_player_id, current);
  }

  return grouped;
}

function groupJerseyNumbersBySquadFrameByTeamPlayerId(
  frameAssignments: TeamSquadPlayerFrameAssignmentRow[],
  jerseyNumbersBySquadIdByTeamPlayerId: Map<string, Partial<Record<string, number | null>>>,
) {
  const grouped = new Map<string, Partial<Record<string, Partial<Record<TeamRosterPlayerFrameType, number | null>>>>>();

  for (const assignment of frameAssignments) {
    const currentBySquad = grouped.get(assignment.team_player_id) ?? {};
    const currentByFrame = currentBySquad[assignment.team_squad_id] ?? {};
    const squadFallbackJerseyNumber = jerseyNumbersBySquadIdByTeamPlayerId.get(assignment.team_player_id)?.[assignment.team_squad_id] ?? null;
    currentByFrame[assignment.frame_type] = assignment.default_jersey_number ?? squadFallbackJerseyNumber;
    currentBySquad[assignment.team_squad_id] = currentByFrame;
    grouped.set(assignment.team_player_id, currentBySquad);
  }

  return grouped;
}

function groupSquadIdsByTeamPlayerId(rows: TeamSquadPlayerRow[]) {
  const grouped = new Map<string, string[]>();

  for (const row of rows) {
    grouped.set(row.team_player_id, uniqueValues([...(grouped.get(row.team_player_id) ?? []), row.team_squad_id]));
  }

  return grouped;
}

function getFirstJerseyNumber(jerseyNumbersBySquadId: Partial<Record<string, number | null>>) {
  return Object.values(jerseyNumbersBySquadId).find((number) => typeof number === 'number') ?? null;
}

function getFirstJerseyNumberByFrame(
  jerseyNumbersBySquadFrame: Partial<Record<string, Partial<Record<TeamRosterPlayerFrameType, number | null>>>>,
  jerseyNumbersBySquadId: Partial<Record<string, number | null>>,
) {
  const frameJerseyNumber = Object.values(jerseyNumbersBySquadFrame)
    .flatMap((frameNumbers) => Object.values(frameNumbers ?? {}))
    .find((number) => typeof number === 'number');

  return frameJerseyNumber ?? getFirstJerseyNumber(jerseyNumbersBySquadId);
}

function groupPlayerFrameContextsBySquadIdByTeamPlayerId(
  frameAssignments: TeamSquadPlayerFrameAssignmentRow[],
  framePositions: TeamSquadPlayerFramePositionRow[],
  modalityPositions: ModalityPositionRow[],
) {
  const positionById = new Map(modalityPositions.map((position) => [position.id, position]));
  const positionCodesByFrameAssignmentId = new Map<string, ModalityPositionCode[]>();

  for (const row of framePositions) {
    const position = positionById.get(row.modality_position_id);

    if (!position) {
      continue;
    }

    positionCodesByFrameAssignmentId.set(row.team_squad_player_frame_assignment_id, uniqueValues([
      ...(positionCodesByFrameAssignmentId.get(row.team_squad_player_frame_assignment_id) ?? []),
      position.code,
    ]));
  }

  const grouped = new Map<string, Partial<Record<string, Partial<Record<TeamRosterPlayerFrameType, ModalityPositionCode[]>>>>>();

  for (const assignment of frameAssignments) {
    const currentBySquad = grouped.get(assignment.team_player_id) ?? {};
    const currentByFrame = currentBySquad[assignment.team_squad_id] ?? {};
    currentByFrame[assignment.frame_type] = positionCodesByFrameAssignmentId.get(assignment.id) ?? [];
    currentBySquad[assignment.team_squad_id] = currentByFrame;
    grouped.set(assignment.team_player_id, currentBySquad);
  }

  return grouped;
}

function groupStaffSquadIdsByRoleByMemberId(rows: TeamSquadStaffAssignmentRow[]) {
  const grouped = new Map<string, Partial<Record<Exclude<TeamRosterRole, 'PLAYER'>, string[]>>>();

  for (const row of rows) {
    const current = grouped.get(row.team_member_id) ?? {};
    current[row.role] = uniqueValues([...(current[row.role] ?? []), row.team_squad_id]);
    grouped.set(row.team_member_id, current);
  }

  return grouped;
}

function groupStaffRolesByMemberId(rows: TeamSquadStaffAssignmentRow[]) {
  const grouped = new Map<string, TeamRosterRole[]>();

  for (const row of rows) {
    grouped.set(row.team_member_id, uniqueRoles([...(grouped.get(row.team_member_id) ?? []), row.role]));
  }

  return grouped;
}

function groupStaffFrameAssignmentsBySquadIdByMemberId(rows: TeamSquadStaffFrameAssignmentRow[]) {
  const grouped = new Map<string, Partial<Record<string, TeamRosterStaffFrameType[]>>>();

  for (const row of rows) {
    const current = grouped.get(row.team_member_id) ?? {};
    current[row.team_squad_id] = uniqueValues([...(current[row.team_squad_id] ?? []), row.frame_type]);
    grouped.set(row.team_member_id, current);
  }

  return grouped;
}

function isMissingRelationError(error: { code?: string; message?: string }) {
  return error.code === '42P01'
    || error.code === 'PGRST205'
    || error.message?.toLowerCase().includes("could not find the table");
}

function normalizeDisplayName(...values: Array<string | null | undefined>) {
  return values.map((value) => value?.trim()).find(Boolean) ?? 'Integrante sem nome';
}

function formatJoinedAtLabel(value: string | null, hasLinkedUser: boolean) {
  if (!value) {
    return hasLinkedUser ? 'Integrante vinculado ao time' : 'Cadastro rapido do time';
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return hasLinkedUser ? 'Integrante vinculado ao time' : 'Cadastro rapido do time';
  }

  return `No elenco desde ${parsed.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })}`;
}

function uniqueRoles(values: TeamRosterRole[]) {
  return Array.from(new Set(values));
}

function uniqueValues<T>(values: T[]) {
  return Array.from(new Set(values));
}
