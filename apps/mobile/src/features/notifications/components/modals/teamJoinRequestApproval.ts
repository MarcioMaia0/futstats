import type {
  ApprovedMembershipMode,
  SportModality,
  TeamSquad,
} from '../../../teams/services/teamService';
import type { PersonGender } from '../../../../config/personGender';

export type ApprovalToggles = {
  committee: boolean;
  director: boolean;
  player: boolean;
  president: boolean;
};

export type ApprovalPlayerFrameType = 'UNASSIGNED' | 'FIRST_FRAME' | 'SECOND_FRAME';
export type ApprovalPlayerFrameChoice = 'NONE' | ApprovalPlayerFrameType;
export type ApprovalStaffFrameType = 'FIRST_FRAME' | 'SECOND_FRAME';

export type ApprovalPlayerSportContext = {
  frameType: ApprovalPlayerFrameType;
  jerseyNumber?: string | null;
  modality: SportModality;
  squadId: string;
};

export type ApprovalStaffSportContext = {
  headCoachFrameTypes?: ApprovalStaffFrameType[];
  modality: SportModality;
  squadId: string;
};

export const EMPTY_APPROVAL_TOGGLES: ApprovalToggles = {
  committee: false,
  director: false,
  player: false,
  president: false,
};

export function mapApprovalModeToToggles(mode: ApprovedMembershipMode | null): ApprovalToggles {
  if (mode === 'PLAYER') {
    return { committee: false, director: false, player: true, president: false };
  }

  if (mode === 'COMMITTEE') {
    return { committee: true, director: false, player: false, president: false };
  }

  if (mode === 'DIRECTOR') {
    return { committee: false, director: true, player: false, president: false };
  }

  if (mode === 'PRESIDENT') {
    return { committee: false, director: false, player: false, president: true };
  }

  if (mode === 'PLAYER_COMMITTEE') {
    return { committee: true, director: false, player: true, president: false };
  }

  if (mode === 'PLAYER_DIRECTOR') {
    return { committee: false, director: true, player: true, president: false };
  }

  if (mode === 'PLAYER_PRESIDENT') {
    return { committee: false, director: false, player: true, president: true };
  }

  return EMPTY_APPROVAL_TOGGLES;
}

export function resolveApprovalModeFromToggles(toggles: ApprovalToggles): ApprovedMembershipMode | null {
  if (toggles.director && toggles.president) {
    return null;
  }

  if (toggles.committee && (toggles.director || toggles.president)) {
    return null;
  }

  if (toggles.player && toggles.committee) {
    return 'PLAYER_COMMITTEE';
  }

  if (toggles.player && toggles.director) {
    return 'PLAYER_DIRECTOR';
  }

  if (toggles.player && toggles.president) {
    return 'PLAYER_PRESIDENT';
  }

  if (toggles.player) {
    return 'PLAYER';
  }

  if (toggles.committee) {
    return 'COMMITTEE';
  }

  if (toggles.director) {
    return 'DIRECTOR';
  }

  if (toggles.president) {
    return 'PRESIDENT';
  }

  return null;
}

export function normalizeApprovalPlayerSportContexts(
  currentContexts: Partial<Record<string, ApprovalPlayerSportContext>>,
  availableSquads: TeamSquad[],
) {
  const validSquadIds = new Set(availableSquads.map((squad) => squad.id));
  return Object.entries(currentContexts).reduce<Partial<Record<string, ApprovalPlayerSportContext>>>(
    (contexts, [squadId, context]) => {
      if (!context || !validSquadIds.has(context.squadId)) {
        return contexts;
      }

      contexts[squadId] = context;
      return contexts;
    },
    {},
  );
}

export function normalizeApprovalStaffSportContexts(
  currentContexts: Partial<Record<string, ApprovalStaffSportContext>>,
  availableSquads: TeamSquad[],
) {
  const validSquadIds = new Set(availableSquads.map((squad) => squad.id));
  return Object.entries(currentContexts).reduce<Partial<Record<string, ApprovalStaffSportContext>>>(
    (contexts, [squadId, context]) => {
      if (!context || !validSquadIds.has(context.squadId)) {
        return contexts;
      }

      contexts[squadId] = context;
      return contexts;
    },
    {},
  );
}

export function hasApprovalPlayerSportContextSelection(
  sportContexts: Partial<Record<string, ApprovalPlayerSportContext>>,
  availableSquads: TeamSquad[],
) {
  const availableSquadIds = new Set(availableSquads.map((squad) => squad.id));
  return Object.values(sportContexts).some((context) => Boolean(context?.squadId && availableSquadIds.has(context.squadId)));
}

export function hasApprovalStaffSportContextSelection(
  sportContexts: Partial<Record<string, ApprovalStaffSportContext>>,
  availableSquads: TeamSquad[],
) {
  const availableSquadIds = new Set(availableSquads.map((squad) => squad.id));
  return Object.values(sportContexts).some((context) => Boolean(context?.squadId && availableSquadIds.has(context.squadId)));
}

export function isSquadCompatibleWithApplicantGender(squad: TeamSquad, gender: PersonGender | null) {
  return (squad.gender_category === 'MALE' || squad.gender_category === 'FEMALE') && squad.gender_category === gender;
}

export function buildApprovalSportContextPayload(sportContexts: Partial<Record<string, ApprovalPlayerSportContext>>) {
  return Object.values(sportContexts)
    .filter((context): context is ApprovalPlayerSportContext => Boolean(context?.squadId))
    .map((context) => ({
      default_frame_type: context.frameType ?? 'UNASSIGNED',
      default_jersey_number: normalizeApprovalJerseyNumber(context.jerseyNumber),
      modality: context.modality,
      squad_id: context.squadId,
    }));
}

function normalizeApprovalJerseyNumber(value?: string | null) {
  const normalizedValue = String(value ?? '').replace(/[^0-9]/g, '');

  if (!normalizedValue) {
    return null;
  }

  const jerseyNumber = Number(normalizedValue);

  return jerseyNumber > 0 ? jerseyNumber : null;
}

export function buildApprovalStaffSquadIdsPayload(sportContexts: Partial<Record<string, ApprovalStaffSportContext>>) {
  return Object.values(sportContexts)
    .filter((context): context is ApprovalStaffSportContext => Boolean(context?.squadId))
    .map((context) => context.squadId);
}

export function buildApprovalStaffFrameAssignmentsPayload(sportContexts: Partial<Record<string, ApprovalStaffSportContext>>) {
  return Object.values(sportContexts)
    .filter((context): context is ApprovalStaffSportContext => Boolean(context?.squadId))
    .flatMap((context) =>
      (context.headCoachFrameTypes ?? []).map((frameType) => ({
        frame_type: frameType,
        role: 'COMMITTEE' as const,
        squad_id: context.squadId,
        staff_function: 'HEAD_COACH' as const,
      })),
    );
}
