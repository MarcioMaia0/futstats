import type { TeamRosterMember } from '../services/teamRosterService';
import type { SportModality, TeamSquad } from '../services/teamService';
import * as teamRosterPresentation from './teamRosterPresentation';

type MatchOperationVisibilityInput = {
  canManageTeam: boolean;
  currentUserPersonId?: string | null;
  frameCount: 1 | 2;
  isCurrentUserAppAdmin?: boolean;
  isDevelopmentBuild?: boolean;
  matchDate?: string | null;
  modality: SportModality;
  rosterMembers: TeamRosterMember[];
  selectedSquadId?: string | null;
  squads: TeamSquad[];
};

export function canShowMatchOperationEntryPoint({
  canManageTeam,
  currentUserPersonId = null,
  frameCount,
  isCurrentUserAppAdmin = false,
  isDevelopmentBuild = __DEV__,
  matchDate = null,
  modality,
  rosterMembers,
  selectedSquadId = null,
  squads,
}: MatchOperationVisibilityInput) {
  if (isCurrentUserAppAdmin) {
    return true;
  }

  const hasAuthorizedRole = canManageTeam || isCurrentUserHeadCoachForMatchFrame({
    currentUserPersonId,
    frameCount,
    modality,
    rosterMembers,
    selectedSquadId,
    squads,
  });

  if (!hasAuthorizedRole) {
    return false;
  }

  return isDevelopmentBuild || isScheduleDateToday(matchDate);
}

export function isScheduleDateToday(matchDate?: string | null) {
  if (!matchDate) {
    return false;
  }

  const today = new Date();
  const todayLabel = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');

  return matchDate === todayLabel;
}

function isCurrentUserHeadCoachForMatchFrame({
  currentUserPersonId,
  frameCount,
  modality,
  rosterMembers,
  selectedSquadId,
  squads,
}: Pick<
  MatchOperationVisibilityInput,
  'currentUserPersonId' | 'frameCount' | 'modality' | 'rosterMembers' | 'selectedSquadId' | 'squads'
>) {
  if (!currentUserPersonId) {
    return false;
  }

  return teamRosterPresentation.getRosterFrameGroups(frameCount).some((frameGroup) =>
    teamRosterPresentation
      .getFrameHeadCoachMembers(rosterMembers, modality, frameGroup.frameType, squads, selectedSquadId ?? null)
      .some((member) => member.personId === currentUserPersonId),
  );
}
