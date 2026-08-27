import type { PerspectiveCourtPlayer } from '../components/court/PerspectiveCourt';
import type { SportModality } from '../features/teams/services/teamService';
import {
  buildDevMatchLiveMomentumArea,
  buildDevMatchLiveMomentumPoints,
  type DevMatchLiveMomentumAreaPoint,
  type DevMatchLiveMomentumPoint,
} from './devMatchLiveEvents';

// TEMP DEV SHORTCUT
// Remove this file and the references to DEV_MATCH_LIVE_SHORTCUT
// after the live match screen finishes its visual configuration pass.
export type DevMatchLiveReservePlayer = {
  avatarUrl: string | null;
  displayName: string;
  jerseyNumber: number | null;
  memberId: string;
  positionLabels: string[];
};

type DevMatchLiveSecondFramePlayer = DevMatchLiveReservePlayer & {
  courtX?: number;
  courtY?: number;
  isGoalkeeper?: boolean;
  quadrant?: string;
};

const DEV_MATCH_LIVE_SECOND_FRAME_STARTERS: DevMatchLiveSecondFramePlayer[] = [
  {
    avatarUrl: null,
    courtX: 12,
    courtY: 55,
    displayName: 'Giba',
    isGoalkeeper: true,
    jerseyNumber: 1,
    memberId: 'd5c99c6b-c33d-44c0-b006-64bdf2e55de3',
    positionLabels: ['GOL'],
    quadrant: 'Q5',
  },
  {
    avatarUrl: null,
    courtX: 42,
    courtY: 34,
    displayName: 'Cesinha',
    jerseyNumber: 8,
    memberId: '0d9dedcc-ffcd-4551-8ac7-32a679c6f277',
    positionLabels: ['FIX'],
    quadrant: 'Q2',
  },
  {
    avatarUrl: null,
    courtX: 35,
    courtY: 62,
    displayName: 'Leo',
    jerseyNumber: 22,
    memberId: '36c9d11b-ffd4-4cf3-9f75-cb0db4e8a5fb',
    positionLabels: ['AE'],
    quadrant: 'Q6',
  },
  {
    avatarUrl: null,
    courtX: 67,
    courtY: 60,
    displayName: 'Samuca',
    jerseyNumber: 17,
    memberId: '6c681fcc-ae03-4178-aea0-3e136c788e47',
    positionLabels: ['AD', 'PIV'],
    quadrant: 'Q7',
  },
  {
    avatarUrl: null,
    courtX: 58,
    courtY: 82,
    displayName: 'Vini',
    jerseyNumber: 11,
    memberId: 'dcd98aba-9870-4fdb-ae41-1bec9790d2a1',
    positionLabels: ['PIV'],
    quadrant: 'Q8',
  },
];

const DEV_MATCH_LIVE_SECOND_FRAME_RESERVES: DevMatchLiveSecondFramePlayer[] = [
  { avatarUrl: null, displayName: 'Betão', jerseyNumber: 4, memberId: 'cd82e079-7f38-4dc5-9c03-96b0054a9cab', positionLabels: ['FIX', 'PIV'] },
  { avatarUrl: null, displayName: 'Fabão', jerseyNumber: 10, memberId: '39b79c47-f5b6-429c-9427-1f976dbec34f', positionLabels: ['GOL'] },
  { avatarUrl: null, displayName: 'Marcelão', jerseyNumber: 27, memberId: 'e9c31e98-774d-4aec-a9a3-16e035d2dc9e', positionLabels: ['FIX'] },
  { avatarUrl: null, displayName: 'Paulinho', jerseyNumber: 33, memberId: 'e365f963-fc03-4061-80e2-f80f1ca18666', positionLabels: ['AE'] },
  { avatarUrl: null, displayName: 'Tigrão', jerseyNumber: 77, memberId: '9402de94-deb2-41f3-8906-f88f49516b2e', positionLabels: ['AD'] },
];

export const DEV_MATCH_LIVE_SHORTCUT = {
  enabledScreenParam: 'matchLive',
  match: {
    awayFouls: 4,
    awayScore: 3,
    clockLabel: '22:14',
    competitionLabel: 'Amistoso',
    homeFouls: 3,
    homeScore: 5,
    periodLabel: '1º tempo',
  },
  modality: 'FUTSAL' as SportModality,
  opponent: {
    crestUrl: null,
    name: 'Vila União',
    shortName: 'Vila União',
  },
  starters: DEV_MATCH_LIVE_SECOND_FRAME_STARTERS.map((player) => ({
    avatarUrl: player.avatarUrl,
    courtX: player.courtX ?? 50,
    courtY: player.courtY ?? 50,
    id: player.memberId,
    isGoalkeeper: player.isGoalkeeper,
    label: player.jerseyNumber ? String(player.jerseyNumber) : undefined,
    name: player.displayName,
    quadrant: player.quadrant,
  })) satisfies PerspectiveCourtPlayer[],
  reserves: DEV_MATCH_LIVE_SECOND_FRAME_RESERVES.map((player) => ({
    avatarUrl: player.avatarUrl,
    displayName: player.displayName,
    jerseyNumber: player.jerseyNumber,
    memberId: player.memberId,
    positionLabels: player.positionLabels,
  })) satisfies DevMatchLiveReservePlayer[],
  teamNameFallback: "Old'Dogs",
  teamSlugCandidates: ['old-dogs-f-c', 'old-dogs'],
  momentumArea: buildDevMatchLiveMomentumArea() satisfies DevMatchLiveMomentumAreaPoint[],
  timeline: buildDevMatchLiveMomentumPoints() satisfies DevMatchLiveMomentumPoint[],
};
