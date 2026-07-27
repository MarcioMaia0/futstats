import { supabase } from '../../../lib/supabase';
import { getModalityPositionShortLabel, type ModalityPositionCode } from '../../../config/modalityPositions';
import type { PersonGender } from '../../../config/personGender';
import type { SportModality } from './teamService';

export type TeamRosterRole = 'PLAYER' | 'COMMITTEE' | 'DIRECTOR' | 'PRESIDENT';

export type TeamRosterMember = {
  avatarUrl: string | null;
  displayName: string;
  fullName: string | null;
  frameDefaultsByModality: Partial<Record<SportModality, 'UNASSIGNED' | 'FIRST_FRAME' | 'SECOND_FRAME'>>;
  gender: PersonGender | null;
  hasLinkedUser: boolean;
  id: string;
  isOperational: boolean;
  joinedAtLabel: string;
  nickname: string | null;
  personId: string;
  positionLabelsByModality: Partial<Record<SportModality, string[]>>;
  positionLabel: string | null;
  roles: TeamRosterRole[];
  shirtNumber: number | null;
  staffSquadIdsByRole: Partial<Record<Exclude<TeamRosterRole, 'PLAYER'>, string[]>>;
  squadIds: string[];
  teamPlayerId: string | null;
};

export type CreateQuickTeamRosterPersonPayload = {
  addAsPlayer: boolean;
  avatarUploadToken?: string | null;
  dominantFoot: 'RIGHT' | 'LEFT' | 'BOTH' | null;
  fullName: string;
  gender: PersonGender | null;
  modality: string | null;
  nickname: string;
  positionCodes: string[];
  sportContexts?: Partial<Record<SportModality, {
    frameType: 'UNASSIGNED' | 'FIRST_FRAME' | 'SECOND_FRAME';
    positionCodes: ModalityPositionCode[];
    squadIds: string[];
  }>>;
};

export type SaveTeamRosterMemberConfigPayload = {
  gender: PersonGender | null;
  staffSquadIdsByRole?: Partial<Record<Exclude<TeamRosterRole, 'PLAYER'>, string[]>>;
  squadIds: string[];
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
  team_player_id: string;
  team_squad_id: string;
};

type TeamSquadStaffAssignmentRow = {
  role: Exclude<TeamRosterRole, 'PLAYER'>;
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
    { data: playerPositionRows, error: playerPositionsError },
    { data: frameDefaultRows, error: frameDefaultsError },
    { data: squadPlayerRows, error: squadPlayersError },
    { data: squadStaffRows, error: squadStaffError },
    { data: mediaRows, error: mediaError },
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
          .select('team_player_id, team_squad_id')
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
    avatarMediaIds.length
      ? supabase
          .from('media_assets')
          .select('id, public_url')
          .in('id', avatarMediaIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (rolesError) {
    throw rolesError;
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

  if (mediaError) {
    throw mediaError;
  }

  const positionRows = (playerPositionRows ?? []) as PlayerPositionRow[];
  const modalityPositionIds = uniqueValues(positionRows.map((position) => position.modality_position_id));
  const { data: modalityPositionRows, error: modalityPositionsError } = modalityPositionIds.length
    ? await supabase
        .from('modality_positions')
        .select('id, code, label, modality, sort_order')
        .in('id', modalityPositionIds)
        .order('sort_order', { ascending: true })
    : { data: [], error: null };

  if (modalityPositionsError) {
    throw modalityPositionsError;
  }

  const personById = new Map(people.map((person) => [person.id, person]));
  const userByPersonId = new Map(users.map((user) => [user.person_id, user]));
  const teamPlayerByMemberId = new Map(teamPlayers.map((teamPlayer) => [teamPlayer.team_member_id, teamPlayer]));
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
  const frameDefaultsByPlayerId = groupFrameDefaultsByPlayerId((frameDefaultRows ?? []) as TeamPlayerFrameDefaultRow[]);
  const squadIdsByTeamPlayerId = groupSquadIdsByTeamPlayerId((squadPlayerRows ?? []) as TeamSquadPlayerRow[]);
  const staffSquadIdsByRoleByMemberId = groupStaffSquadIdsByRoleByMemberId((squadStaffRows ?? []) as TeamSquadStaffAssignmentRow[]);

  return members.map((member) => {
    const person = personById.get(member.person_id);
    const user = userByPersonId.get(member.person_id);
    const teamPlayer = teamPlayerByMemberId.get(member.id);
    const roles = uniqueRoles([
      ...(teamPlayer ? ['PLAYER' as TeamRosterRole] : []),
      ...(user ? rolesByUserId.get(user.id) ?? [] : []),
    ]);
    const displayName = normalizeDisplayName(user?.display_name, person?.nickname, person?.full_name);
    const avatarUrl = user?.avatar_url ?? (person?.avatar_media_id ? mediaById.get(person.avatar_media_id)?.public_url ?? null : null);
    const positionLabels = teamPlayer ? positionLabelsByPlayerId.get(teamPlayer.player_id) ?? [] : [];
    const positionLabelsByModality = teamPlayer ? positionLabelsByModalityByPlayerId.get(teamPlayer.player_id) ?? {} : {};
    const frameDefaultsByModality = teamPlayer ? frameDefaultsByPlayerId.get(teamPlayer.player_id) ?? {} : {};
    const squadIds = teamPlayer ? squadIdsByTeamPlayerId.get(teamPlayer.id) ?? [] : [];

    return {
      avatarUrl,
      displayName,
      frameDefaultsByModality,
      fullName: person?.full_name ?? null,
      gender: person?.gender ?? null,
      hasLinkedUser: Boolean(user),
      id: member.id,
      isOperational: !user,
      joinedAtLabel: formatJoinedAtLabel(member.joined_at, Boolean(user)),
      nickname: person?.nickname ?? null,
      personId: member.person_id,
      positionLabelsByModality,
      positionLabel: positionLabels.length ? positionLabels.join(', ') : null,
      roles,
      shirtNumber: null,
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
      avatar_upload_token: payload.avatarUploadToken ?? null,
      dominant_foot: payload.dominantFoot,
      full_name: payload.fullName,
      gender: payload.gender,
      modality: payload.modality,
      nickname: payload.nickname,
      position_codes: payload.positionCodes,
      sport_contexts: buildSportContextsPayload(payload.sportContexts),
    },
    p_team_id: teamId,
  });

  if (error) {
    throw error;
  }
}

export async function saveTeamRosterMemberConfig(
  teamMemberId: string,
  payload: SaveTeamRosterMemberConfigPayload,
): Promise<void> {
  const { error } = await supabase.rpc('save_team_roster_member_config', {
    p_payload: {
      gender: payload.gender,
      staff_squad_ids_by_role: payload.staffSquadIdsByRole ?? {},
      squad_ids: uniqueValues(payload.squadIds),
    },
    p_team_member_id: teamMemberId,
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
) {
  return Object.entries(sportContexts ?? {}).map(([modality, context]) => ({
    default_frame_type: context?.frameType ?? 'UNASSIGNED',
    modality,
    position_codes: context?.positionCodes ?? [],
    squad_ids: context?.squadIds ?? [],
  }));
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

function groupFrameDefaultsByPlayerId(rows: TeamPlayerFrameDefaultRow[]) {
  const grouped = new Map<string, Partial<Record<SportModality, 'UNASSIGNED' | 'FIRST_FRAME' | 'SECOND_FRAME'>>>();

  for (const row of rows) {
    const current = grouped.get(row.player_id) ?? {};
    current[row.modality] = row.default_frame_type;
    grouped.set(row.player_id, current);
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

function groupStaffSquadIdsByRoleByMemberId(rows: TeamSquadStaffAssignmentRow[]) {
  const grouped = new Map<string, Partial<Record<Exclude<TeamRosterRole, 'PLAYER'>, string[]>>>();

  for (const row of rows) {
    const current = grouped.get(row.team_member_id) ?? {};
    current[row.role] = uniqueValues([...(current[row.role] ?? []), row.team_squad_id]);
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
