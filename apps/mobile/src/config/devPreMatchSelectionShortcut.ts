import type { PreMatchFrameType } from '../features/teams/screens/TeamPreMatchSelectionScreen';
import type { SportModality, TeamSquadAgeCategory, TeamSquadGenderCategory } from '../features/teams/services/teamService';

// TEMP DEV SHORTCUT
// Remove this file and the references to DEV_PRE_MATCH_SELECTION_SHORTCUT
// after the pre-match screens finish their visual configuration pass.
export const DEV_PRE_MATCH_SELECTION_SHORTCUT = {
  ageCategoryCandidates: ['ADULT', 'OPEN'] as TeamSquadAgeCategory[],
  enabledScreenParam: 'preMatchSelection',
  frameType: 'SECOND_FRAME' as PreMatchFrameType,
  genderCategory: 'MALE' as TeamSquadGenderCategory,
  initialScreen: 'lineup' as const,
  lineupPreview: {
    enabled: true,
    jerseyNumbers: [1, 4, 8, 10, 11, 17, 22, 27, 33, 99],
    playerCount: 10,
  },
  modality: 'FUTSAL' as SportModality,
  opponentNameIncludes: 'vila união',
  teamNameFallback: "Old'Dogs",
  teamSlugCandidates: ['old-dogs-f-c', 'old-dogs'],
};
