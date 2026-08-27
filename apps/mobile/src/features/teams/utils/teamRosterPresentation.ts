import {
  getModalityPositionGroupByShortLabel,
  getModalityPositionOptions,
  getModalityPositionSortOrderByShortLabel,
} from '../../../config/modalityPositions';
import type { PersonGender } from '../../../config/personGender';
import type { TeamRosterMember, TeamRosterPlayerFrameType } from '../services/teamRosterService';
import type { SportModality, TeamSquad } from '../services/teamService';

export type TeamRosterStaffRole = Exclude<TeamRosterMember['roles'][number], 'PLAYER'>;
export type TeamRosterFrameType = 'UNASSIGNED' | 'FIRST_FRAME' | 'SECOND_FRAME';
export type TeamRosterFrameGroup = {
  frameType: TeamRosterFrameType;
  label: string;
};

export function getRosterFrameGroups(frameCount: number): TeamRosterFrameGroup[] {
  return frameCount > 1
    ? [
        { frameType: 'FIRST_FRAME', label: '1º quadro' },
        { frameType: 'SECOND_FRAME', label: '2º quadro' },
      ]
    : [{ frameType: 'UNASSIGNED', label: 'Quadro único' }];
}

export function hasPlayerModality(member: TeamRosterMember, modality: SportModality) {
  const modalityPositions = member.positionLabelsByModality[modality];
  return !Object.keys(member.positionLabelsByModality).length || Boolean(modalityPositions?.length);
}

export function sortRosterMembersByTacticalPosition(
  members: TeamRosterMember[],
  modality: SportModality,
  getPositionLabels: (member: TeamRosterMember) => string[] = (member) => member.positionLabelsByModality[modality] ?? [],
) {
  return [...members].sort((firstMember, secondMember) => {
    const firstSort = getRosterMemberTacticalSort(firstMember, modality, getPositionLabels(firstMember));
    const secondSort = getRosterMemberTacticalSort(secondMember, modality, getPositionLabels(secondMember));
    const primaryGroupDiff = firstSort.primaryGroupOrder - secondSort.primaryGroupOrder;

    if (primaryGroupDiff !== 0) {
      return primaryGroupDiff;
    }

    const maxGroupDiff = firstSort.maxGroupOrder - secondSort.maxGroupOrder;

    if (maxGroupDiff !== 0) {
      return maxGroupDiff;
    }

    const positionDiff = firstSort.primaryOrder - secondSort.primaryOrder;

    if (positionDiff !== 0) {
      return positionDiff;
    }

    const positionCountDiff = firstSort.positionCount - secondSort.positionCount;

    if (positionCountDiff !== 0) {
      return positionCountDiff;
    }

    const maxOrderDiff = firstSort.maxOrder - secondSort.maxOrder;

    if (maxOrderDiff !== 0) {
      return maxOrderDiff;
    }

    const averageOrderDiff = firstSort.averageOrder - secondSort.averageOrder;

    if (averageOrderDiff !== 0) {
      return averageOrderDiff;
    }

    return firstMember.displayName.localeCompare(secondMember.displayName, 'pt-BR', { sensitivity: 'base' });
  });
}

function getRosterMemberTacticalSort(member: TeamRosterMember, modality: SportModality, positionLabels: string[]) {
  if (!positionLabels.length) {
    return {
      averageOrder: 999,
      maxGroupOrder: 999,
      maxOrder: 999,
      positionCount: 999,
      primaryGroupOrder: 999,
      primaryOrder: 999,
    };
  }

  const positionOrders = positionLabels.map((positionLabel) => getModalityPositionSortOrderByShortLabel(modality, positionLabel));
  const groupOrders = positionLabels.map((positionLabel) => getModalityPositionGroupSortOrder(getModalityPositionGroupByShortLabel(modality, positionLabel)));

  return {
    averageOrder: positionOrders.reduce((total, order) => total + order, 0) / positionOrders.length,
    maxGroupOrder: Math.max(...groupOrders),
    maxOrder: Math.max(...positionOrders),
    positionCount: positionOrders.length,
    primaryGroupOrder: Math.min(...groupOrders),
    primaryOrder: Math.min(...positionOrders),
  };
}

function getModalityPositionGroupSortOrder(group: ReturnType<typeof getModalityPositionGroupByShortLabel>) {
  if (group === 'GOL') {
    return 1;
  }

  if (group === 'DEFESA') {
    return 2;
  }

  if (group === 'MEIO') {
    return 3;
  }

  if (group === 'ATAQUE') {
    return 4;
  }

  return 999;
}

export function isMemberAssignedToAnyFrame(
  member: TeamRosterMember,
  modality: SportModality,
  frameCount: number,
  squads: TeamSquad[],
  selectedSquadId: string | null,
) {
  return getRosterFrameGroups(frameCount).some((frameOption) =>
    isMemberAssignedToFrame(member, modality, frameOption.frameType, frameCount, squads, selectedSquadId),
  );
}

export function isMemberAssignedToFrame(
  member: TeamRosterMember,
  modality: SportModality,
  frameType: TeamRosterFrameType,
  frameCount: number,
  squads: TeamSquad[],
  selectedSquadId: string | null,
) {
  return hasMemberPlayerFrameAssignment(member, modality, frameType, frameCount, squads, selectedSquadId);
}

function hasMemberPlayerFrameAssignment(
  member: TeamRosterMember,
  modality: SportModality,
  frameType: TeamRosterFrameType,
  frameCount: number,
  squads: TeamSquad[],
  selectedSquadId: string | null,
) {
  const playerFrameType = normalizeRosterFrameType(frameType);
  const relatedSquads = getRelatedMemberSquads(member, modality, squads, selectedSquadId);
  const hasCurrentFrameAssignment = relatedSquads.some((squad) =>
    Object.prototype.hasOwnProperty.call(member.playerFrameContextsBySquadId[squad.id] ?? {}, playerFrameType),
  );

  if (hasCurrentFrameAssignment) {
    return true;
  }

  const defaultFrameType = member.frameDefaultsByModality[modality];
  return defaultFrameType === frameType || (frameCount === 1 && frameType === 'UNASSIGNED' && defaultFrameType === 'UNASSIGNED');
}

export function getMemberFramePositionLabels(
  member: TeamRosterMember,
  modality: SportModality,
  frameType: TeamRosterFrameType,
  frameCount: number,
  squads: TeamSquad[],
  selectedSquadId: string | null,
) {
  const playerFrameType = normalizeRosterFrameType(frameType);
  const positionLabelByCode = new Map(getPositionSelectOptions(modality).map((option) => [option.value, option.shortLabel ?? option.label]));
  const relatedSquads = getRelatedMemberSquads(member, modality, squads, selectedSquadId);
  const framePositionCodes = relatedSquads.flatMap((squad) => member.playerFrameContextsBySquadId[squad.id]?.[playerFrameType] ?? []);
  const uniquePositionCodes = uniqueValues(framePositionCodes);

  if (uniquePositionCodes.length) {
    return uniquePositionCodes.map((code) => positionLabelByCode.get(code) ?? code);
  }

  const defaultFrameType = member.frameDefaultsByModality[modality];
  const matchesLegacyFrame = defaultFrameType === frameType || (frameCount === 1 && frameType === 'UNASSIGNED' && defaultFrameType === 'UNASSIGNED');

  return matchesLegacyFrame ? member.positionLabelsByModality[modality] ?? [] : [];
}

export function getRelatedMemberSquads(
  member: TeamRosterMember,
  modality: SportModality,
  squads: TeamSquad[],
  selectedSquadId: string | null,
) {
  return squads.filter((squad) =>
    squad.modality === modality
    && member.squadIds.includes(squad.id)
    && (!selectedSquadId || squad.id === selectedSquadId),
  );
}

export function getMemberJerseyNumber(
  member: TeamRosterMember,
  modality: SportModality,
  frameType: TeamRosterFrameType,
  squads: TeamSquad[],
  selectedSquadId: string | null,
) {
  const playerFrameType = normalizeRosterFrameType(frameType);
  return getRelatedMemberSquads(member, modality, squads, selectedSquadId)
    .map((squad) => member.jerseyNumbersBySquadFrame[squad.id]?.[playerFrameType] ?? member.jerseyNumbersBySquadId[squad.id])
    .find((jerseyNumber) => typeof jerseyNumber === 'number') ?? null;
}

export function getFrameHeadCoachMembers(
  members: TeamRosterMember[],
  modality: SportModality,
  frameType: TeamRosterFrameType,
  squads: TeamSquad[],
  selectedSquadId: string | null,
) {
  const playerFrameType = normalizeRosterFrameType(frameType);
  const relatedSquadIds = getRosterContextSquadIds(modality, selectedSquadId, squads);

  return members
    .filter((member) => member.roles.includes('COMMITTEE'))
    .filter((member) =>
      Object.entries(member.staffFrameAssignmentsBySquadId).some(([squadId, frameTypes]) =>
        relatedSquadIds.has(squadId) && Boolean(frameTypes?.includes(playerFrameType)),
      ),
    )
    .sort((firstMember, secondMember) =>
      firstMember.displayName.localeCompare(secondMember.displayName, 'pt-BR', { sensitivity: 'base' }),
    );
}

export function getRosterContextSquadIds(
  modality: SportModality,
  selectedSquadId: string | null,
  squads: TeamSquad[],
) {
  return new Set(
    squads
      .filter((squad) => squad.modality === modality && (!selectedSquadId || squad.id === selectedSquadId))
      .map((squad) => squad.id),
  );
}

export function isPlayerMemberRelatedToRosterContext(
  member: TeamRosterMember,
  modality: SportModality,
  selectedSquadId: string | null,
  squads: TeamSquad[],
) {
  if (!member.roles.includes('PLAYER')) {
    return false;
  }

  const modalitySquadIds = getRosterContextSquadIds(modality, selectedSquadId, squads);
  const hasPlayerSquad = member.squadIds.some((squadId) => modalitySquadIds.has(squadId));

  if (hasPlayerSquad) {
    return hasPlayerSquad;
  }

  if (member.squadIds.length && selectedSquadId) {
    return false;
  }

  return hasPlayerModality(member, modality);
}

export function isStaffMemberRelatedToRosterContext(
  member: TeamRosterMember,
  role: TeamRosterStaffRole,
  modality: SportModality,
  selectedSquadId: string | null,
  squads: TeamSquad[],
) {
  if (!member.roles.includes(role)) {
    return false;
  }

  const contextSquadIds = getRosterContextSquadIds(modality, selectedSquadId, squads);

  return Boolean(member.staffSquadIdsByRole[role]?.some((squadId) => contextSquadIds.has(squadId)));
}

export function isMemberRelatedToRosterContext(
  member: TeamRosterMember,
  modality: SportModality,
  selectedSquadId: string | null,
  squads: TeamSquad[],
) {
  const hasPlayerContext = isPlayerMemberRelatedToRosterContext(member, modality, selectedSquadId, squads);
  const hasStaffContext = (['COMMITTEE', 'DIRECTOR', 'PRESIDENT'] as TeamRosterStaffRole[]).some((role) =>
    isStaffMemberRelatedToRosterContext(member, role, modality, selectedSquadId, squads),
  );

  return hasPlayerContext || hasStaffContext;
}

export function normalizeRosterFrameType(frameType: TeamRosterFrameType): TeamRosterPlayerFrameType {
  return frameType === 'SECOND_FRAME' ? 'SECOND_FRAME' : 'FIRST_FRAME';
}

export function isSquadCompatibleWithPersonGender(squad: TeamSquad, gender: PersonGender | null) {
  if (squad.gender_category === 'MALE' || squad.gender_category === 'FEMALE') {
    return squad.gender_category === gender;
  }

  return false;
}

export function getPositionSelectOptions(modality: SportModality) {
  return getModalityPositionOptions(modality).map((option) => ({
    group: option.group,
    label: option.label,
    shortLabel: option.shortLabel,
    value: option.code,
  }));
}

function uniqueValues<TValue extends string>(values: TValue[]) {
  return [...new Set(values)];
}
