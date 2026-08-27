export type DevMatchLiveEventType =
  | 'PERIOD_START'
  | 'PERIOD_END'
  | 'CLOCK_PAUSE'
  | 'CLOCK_RESUME'
  | 'MATCH_END'
  | 'SHOT'
  | 'POSSESSION_CHANGE'
  | 'GOAL'
  | 'FOUL'
  | 'PASS'
  | 'DRIBBLE'
  | 'SAVE'
  | 'BLOCK'
  | 'CARD'
  | 'TURNOVER'
  | 'INTERCEPTION'
  | 'TACKLE'
  | 'ASSIST';

export type DevMatchLiveMomentumEventType = 'ALL' | 'SHOTS' | 'GOALS' | 'FOULS' | 'SAVES' | 'DRIBBLES';

export type DevMatchLiveMomentumPoint = {
  eventType: DevMatchLiveMomentumEventType;
  id: string;
  minute: number;
  side: 'team' | 'opponent';
  value: number;
};

export type DevMatchLiveMomentumAreaPoint = {
  id: string;
  minute: number;
  value: number;
};

export type DevMatchLiveMatchEvent = {
  body_part?: 'RIGHT_FOOT' | 'LEFT_FOOT' | 'HEAD' | 'OTHER' | null;
  clock_second: number;
  completion_stage: 'MINIMAL' | 'PARTIAL' | 'DETAILED' | 'REVIEWED';
  context_side?: 'ATTACK' | 'DEFENSE' | null;
  event_order: number;
  event_type: DevMatchLiveEventType;
  id: string;
  is_quick_mode: boolean;
  marking_failure_match_player_id?: string | null;
  metadata?: {
    assist_team_member_id?: string;
    description?: string;
    foul_context?: 'COMMITTED' | 'SUFFERED';
    marking_failure_team_member_id?: string;
    opponent_label?: string;
    primary_team_member_id?: string;
    secondary_team_member_id?: string;
  };
  origin_x?: number | null;
  origin_y?: number | null;
  participant_side: 'HOME' | 'OPPONENT';
  period_phase: 'FIRST_HALF' | 'HALFTIME' | 'SECOND_HALF' | 'POST_MATCH';
  primary_match_opponent_player_id?: string | null;
  primary_match_player_id?: string | null;
  raw_clock_second?: number | null;
  save_difficulty?: 'EASY' | 'MEDIUM' | 'HARD' | 'MIRACLE' | null;
  secondary_match_opponent_player_id?: string | null;
  secondary_match_player_id?: string | null;
  shot_outcome?: 'GOAL' | 'SAVED' | 'OFF_TARGET' | 'BLOCKED' | null;
  target_x?: number | null;
  target_y?: number | null;
  time_confidence: 'HIGH' | 'MEDIUM' | 'LOW' | 'BLIND_WINDOW_ESTIMATED';
};

const SECOND = 1;
const MINUTE = 60 * SECOND;
const MOMENTUM_AREA_BASE_AMPLITUDE = 0.22;
const MOMENTUM_AREA_EDGE_EASE_SECONDS = 12;
const MOMENTUM_AREA_SMOOTHING_BUCKETS = 12;

const TEAM_MEMBERS = {
  betao: 'cd82e079-7f38-4dc5-9c03-96b0054a9cab',
  cesinha: '0d9dedcc-ffcd-4551-8ac7-32a679c6f277',
  fabao: '39b79c47-f5b6-429c-9427-1f976dbec34f',
  giba: 'd5c99c6b-c33d-44c0-b006-64bdf2e55de3',
  leo: '36c9d11b-ffd4-4cf3-9f75-cb0db4e8a5fb',
  marcelao: 'e9c31e98-774d-4aec-a9a3-16e035d2dc9e',
  paulinho: 'e365f963-fc03-4061-80e2-f80f1ca18666',
  samuca: '6c681fcc-ae03-4178-aea0-3e136c788e47',
  tigrao: '9402de94-deb2-41f3-8906-f88f49516b2e',
  vini: 'dcd98aba-9870-4fdb-ae41-1bec9790d2a1',
} as const;

export const DEV_MATCH_LIVE_OPPONENT_PLAYERS = [
  { display_name: 'Rafa', id: 'dev-vila-uniao-match-opponent-player-05', shirt_number: 5 },
  { display_name: 'Danilo', id: 'dev-vila-uniao-match-opponent-player-07', shirt_number: 7 },
  { display_name: 'Nando', id: 'dev-vila-uniao-match-opponent-player-09', shirt_number: 9 },
  { display_name: 'Juninho', id: 'dev-vila-uniao-match-opponent-player-10', shirt_number: 10 },
  { display_name: 'Caio', id: 'dev-vila-uniao-match-opponent-player-12', shirt_number: 12 },
] as const;

const OPPONENT_PLAYERS = {
  caio: DEV_MATCH_LIVE_OPPONENT_PLAYERS[4],
  danilo: DEV_MATCH_LIVE_OPPONENT_PLAYERS[1],
  juninho: DEV_MATCH_LIVE_OPPONENT_PLAYERS[3],
  nando: DEV_MATCH_LIVE_OPPONENT_PLAYERS[2],
  rafa: DEV_MATCH_LIVE_OPPONENT_PLAYERS[0],
} as const;

export const DEV_MATCH_LIVE_CURRENT_CLOCK_SECOND = 22 * MINUTE + 14;
export const DEV_MATCH_LIVE_MOMENTUM_WINDOW_SECONDS = 10 * MINUTE;
export const DEV_MATCH_LIVE_MOMENTUM_BUCKET_SECONDS = 2;

export const DEV_MATCH_LIVE_EVENTS: DevMatchLiveMatchEvent[] = [
  {
    clock_second: 0,
    completion_stage: 'MINIMAL',
    event_order: 1,
    event_type: 'PERIOD_START',
    id: 'dev-live-event-period-start-first-half',
    is_quick_mode: true,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    time_confidence: 'HIGH',
  },
  {
    body_part: 'RIGHT_FOOT',
    clock_second: 2 * MINUTE + 18,
    completion_stage: 'DETAILED',
    context_side: 'ATTACK',
    event_order: 2,
    event_type: 'SHOT',
    id: 'dev-live-event-vini-shot-0218',
    is_quick_mode: false,
    metadata: { primary_team_member_id: TEAM_MEMBERS.vini },
    origin_x: 0.67,
    origin_y: 0.8,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    primary_match_player_id: null,
    shot_outcome: 'SAVED',
    target_x: 0.94,
    target_y: 0.52,
    time_confidence: 'HIGH',
  },
  {
    clock_second: 3 * MINUTE + 44,
    completion_stage: 'PARTIAL',
    context_side: 'DEFENSE',
    event_order: 3,
    event_type: 'SAVE',
    id: 'dev-live-event-giba-save-0344',
    is_quick_mode: false,
    metadata: { primary_team_member_id: TEAM_MEMBERS.giba },
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    primary_match_player_id: null,
    save_difficulty: 'MEDIUM',
    time_confidence: 'HIGH',
  },
  {
    clock_second: 5 * MINUTE + 22,
    completion_stage: 'PARTIAL',
    context_side: 'ATTACK',
    event_order: 4,
    event_type: 'DRIBBLE',
    id: 'dev-live-event-samuca-dribble-0522',
    is_quick_mode: false,
    metadata: { primary_team_member_id: TEAM_MEMBERS.samuca },
    origin_x: 0.54,
    origin_y: 0.58,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    primary_match_player_id: null,
    target_x: 0.74,
    target_y: 0.62,
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 7 * MINUTE + 4,
    completion_stage: 'MINIMAL',
    context_side: 'ATTACK',
    event_order: 5,
    event_type: 'FOUL',
    id: 'dev-live-event-cesinha-foul-suffered-0704',
    is_quick_mode: true,
    metadata: { foul_context: 'SUFFERED', primary_team_member_id: TEAM_MEMBERS.cesinha },
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    primary_match_player_id: null,
    time_confidence: 'MEDIUM',
  },
  {
    body_part: 'RIGHT_FOOT',
    clock_second: 8 * MINUTE + 49,
    completion_stage: 'DETAILED',
    context_side: 'ATTACK',
    event_order: 6,
    event_type: 'GOAL',
    id: 'dev-live-event-samuca-goal-0849',
    is_quick_mode: false,
    metadata: {
      assist_team_member_id: TEAM_MEMBERS.leo,
      primary_team_member_id: TEAM_MEMBERS.samuca,
      secondary_team_member_id: TEAM_MEMBERS.leo,
    },
    origin_x: 0.82,
    origin_y: 0.58,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    primary_match_player_id: null,
    secondary_match_player_id: null,
    shot_outcome: 'GOAL',
    target_x: 0.98,
    target_y: 0.49,
    time_confidence: 'HIGH',
  },
  {
    body_part: 'RIGHT_FOOT',
    clock_second: 10 * MINUTE + 30,
    completion_stage: 'DETAILED',
    context_side: 'DEFENSE',
    event_order: 7,
    event_type: 'GOAL',
    id: 'dev-live-event-opponent-goal-1030',
    is_quick_mode: true,
    metadata: { opponent_label: formatOpponentLabel(OPPONENT_PLAYERS.nando) },
    origin_x: 0.78,
    origin_y: 0.46,
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    primary_match_opponent_player_id: OPPONENT_PLAYERS.nando.id,
    shot_outcome: 'GOAL',
    target_x: 0.97,
    target_y: 0.51,
    time_confidence: 'HIGH',
  },
  {
    clock_second: 12 * MINUTE + 2,
    completion_stage: 'PARTIAL',
    context_side: 'ATTACK',
    event_order: 8,
    event_type: 'SHOT',
    id: 'dev-live-event-leo-shot-1202',
    is_quick_mode: false,
    metadata: { primary_team_member_id: TEAM_MEMBERS.leo },
    origin_x: 0.74,
    origin_y: 0.38,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    primary_match_player_id: null,
    shot_outcome: 'BLOCKED',
    target_x: 0.92,
    target_y: 0.48,
    time_confidence: 'HIGH',
  },
  {
    clock_second: 12 * MINUTE + 42,
    completion_stage: 'PARTIAL',
    context_side: 'ATTACK',
    event_order: 9,
    event_type: 'DRIBBLE',
    id: 'dev-live-event-vini-dribble-1242',
    is_quick_mode: false,
    metadata: { primary_team_member_id: TEAM_MEMBERS.vini },
    origin_x: 0.64,
    origin_y: 0.74,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    primary_match_player_id: null,
    target_x: 0.8,
    target_y: 0.7,
    time_confidence: 'MEDIUM',
  },
  {
    body_part: 'LEFT_FOOT',
    clock_second: 13 * MINUTE + 16,
    completion_stage: 'DETAILED',
    context_side: 'DEFENSE',
    event_order: 10,
    event_type: 'GOAL',
    id: 'dev-live-event-opponent-goal-1316',
    is_quick_mode: true,
    metadata: { opponent_label: formatOpponentLabel(OPPONENT_PLAYERS.juninho) },
    origin_x: 0.83,
    origin_y: 0.55,
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    primary_match_opponent_player_id: OPPONENT_PLAYERS.juninho.id,
    shot_outcome: 'GOAL',
    target_x: 0.98,
    target_y: 0.47,
    time_confidence: 'HIGH',
  },
  {
    clock_second: 14 * MINUTE + 8,
    completion_stage: 'MINIMAL',
    context_side: 'DEFENSE',
    event_order: 11,
    event_type: 'FOUL',
    id: 'dev-live-event-marcelao-foul-1408',
    is_quick_mode: true,
    metadata: { foul_context: 'COMMITTED', primary_team_member_id: TEAM_MEMBERS.marcelao },
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    primary_match_player_id: null,
    time_confidence: 'HIGH',
  },
  {
    clock_second: 14 * MINUTE + 52,
    completion_stage: 'PARTIAL',
    context_side: 'ATTACK',
    event_order: 12,
    event_type: 'DRIBBLE',
    id: 'dev-live-event-opponent-dribble-1452',
    is_quick_mode: false,
    metadata: { opponent_label: formatOpponentLabel(OPPONENT_PLAYERS.danilo) },
    origin_x: 0.45,
    origin_y: 0.62,
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    primary_match_opponent_player_id: OPPONENT_PLAYERS.danilo.id,
    target_x: 0.63,
    target_y: 0.58,
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 15 * MINUTE + 18,
    completion_stage: 'PARTIAL',
    context_side: 'DEFENSE',
    event_order: 13,
    event_type: 'SAVE',
    id: 'dev-live-event-giba-save-1518',
    is_quick_mode: false,
    metadata: { primary_team_member_id: TEAM_MEMBERS.giba },
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    primary_match_player_id: null,
    save_difficulty: 'HARD',
    time_confidence: 'HIGH',
  },
  {
    clock_second: 16 * MINUTE + 2,
    completion_stage: 'PARTIAL',
    context_side: 'ATTACK',
    event_order: 14,
    event_type: 'SHOT',
    id: 'dev-live-event-paulinho-shot-1602',
    is_quick_mode: false,
    metadata: { primary_team_member_id: TEAM_MEMBERS.paulinho },
    origin_x: 0.72,
    origin_y: 0.34,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    primary_match_player_id: null,
    shot_outcome: 'SAVED',
    target_x: 0.96,
    target_y: 0.45,
    time_confidence: 'MEDIUM',
  },
  {
    body_part: 'LEFT_FOOT',
    clock_second: 16 * MINUTE + 48,
    completion_stage: 'DETAILED',
    context_side: 'DEFENSE',
    event_order: 15,
    event_type: 'SHOT',
    id: 'dev-live-event-opponent-shot-1648',
    is_quick_mode: false,
    metadata: { opponent_label: formatOpponentLabel(OPPONENT_PLAYERS.caio) },
    origin_x: 0.7,
    origin_y: 0.34,
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    primary_match_opponent_player_id: OPPONENT_PLAYERS.caio.id,
    shot_outcome: 'SAVED',
    target_x: 0.96,
    target_y: 0.43,
    time_confidence: 'HIGH',
  },
  {
    clock_second: 17 * MINUTE + 35,
    completion_stage: 'PARTIAL',
    context_side: 'DEFENSE',
    event_order: 16,
    event_type: 'SHOT',
    id: 'dev-live-event-opponent-shot-1735',
    is_quick_mode: true,
    marking_failure_match_player_id: null,
    metadata: {
      marking_failure_team_member_id: TEAM_MEMBERS.cesinha,
      opponent_label: formatOpponentLabel(OPPONENT_PLAYERS.danilo),
    },
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    primary_match_opponent_player_id: OPPONENT_PLAYERS.danilo.id,
    shot_outcome: 'SAVED',
    time_confidence: 'HIGH',
  },
  {
    clock_second: 18 * MINUTE + 4,
    completion_stage: 'PARTIAL',
    context_side: 'DEFENSE',
    event_order: 17,
    event_type: 'FOUL',
    id: 'dev-live-event-opponent-foul-1804',
    is_quick_mode: true,
    metadata: { foul_context: 'COMMITTED', opponent_label: formatOpponentLabel(OPPONENT_PLAYERS.rafa) },
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    primary_match_opponent_player_id: OPPONENT_PLAYERS.rafa.id,
    time_confidence: 'MEDIUM',
  },
  {
    body_part: 'RIGHT_FOOT',
    clock_second: 18 * MINUTE + 56,
    completion_stage: 'DETAILED',
    context_side: 'DEFENSE',
    event_order: 18,
    event_type: 'GOAL',
    id: 'dev-live-event-opponent-goal-1856',
    is_quick_mode: true,
    marking_failure_match_player_id: null,
    metadata: {
      marking_failure_team_member_id: TEAM_MEMBERS.marcelao,
      opponent_label: formatOpponentLabel(OPPONENT_PLAYERS.caio),
    },
    origin_x: 0.86,
    origin_y: 0.4,
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    primary_match_opponent_player_id: OPPONENT_PLAYERS.caio.id,
    shot_outcome: 'GOAL',
    target_x: 0.99,
    target_y: 0.46,
    time_confidence: 'HIGH',
  },
  {
    body_part: 'RIGHT_FOOT',
    clock_second: 19 * MINUTE + 12,
    completion_stage: 'DETAILED',
    context_side: 'ATTACK',
    event_order: 19,
    event_type: 'GOAL',
    id: 'dev-live-event-vini-goal-1912',
    is_quick_mode: false,
    metadata: {
      assist_team_member_id: TEAM_MEMBERS.samuca,
      primary_team_member_id: TEAM_MEMBERS.vini,
      secondary_team_member_id: TEAM_MEMBERS.samuca,
    },
    origin_x: 0.88,
    origin_y: 0.5,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    primary_match_player_id: null,
    secondary_match_player_id: null,
    shot_outcome: 'GOAL',
    target_x: 0.99,
    target_y: 0.5,
    time_confidence: 'HIGH',
  },
  {
    clock_second: 19 * MINUTE + 45,
    completion_stage: 'PARTIAL',
    context_side: 'ATTACK',
    event_order: 20,
    event_type: 'DRIBBLE',
    id: 'dev-live-event-opponent-dribble-1945',
    is_quick_mode: false,
    metadata: { opponent_label: formatOpponentLabel(OPPONENT_PLAYERS.juninho) },
    origin_x: 0.49,
    origin_y: 0.48,
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    primary_match_opponent_player_id: OPPONENT_PLAYERS.juninho.id,
    target_x: 0.66,
    target_y: 0.5,
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 20 * MINUTE + 5,
    completion_stage: 'PARTIAL',
    context_side: 'ATTACK',
    event_order: 21,
    event_type: 'DRIBBLE',
    id: 'dev-live-event-tigrao-dribble-2005',
    is_quick_mode: false,
    metadata: { primary_team_member_id: TEAM_MEMBERS.tigrao },
    origin_x: 0.58,
    origin_y: 0.42,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    primary_match_player_id: null,
    target_x: 0.77,
    target_y: 0.44,
    time_confidence: 'MEDIUM',
  },
  {
    body_part: 'RIGHT_FOOT',
    clock_second: 20 * MINUTE + 32,
    completion_stage: 'DETAILED',
    context_side: 'DEFENSE',
    event_order: 22,
    event_type: 'SHOT',
    id: 'dev-live-event-opponent-shot-2032',
    is_quick_mode: false,
    metadata: { opponent_label: formatOpponentLabel(OPPONENT_PLAYERS.nando) },
    origin_x: 0.75,
    origin_y: 0.53,
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    primary_match_opponent_player_id: OPPONENT_PLAYERS.nando.id,
    shot_outcome: 'BLOCKED',
    target_x: 0.91,
    target_y: 0.5,
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 21 * MINUTE + 1,
    completion_stage: 'DETAILED',
    context_side: 'DEFENSE',
    event_order: 23,
    event_type: 'SAVE',
    id: 'dev-live-event-giba-save-2101',
    is_quick_mode: false,
    metadata: { primary_team_member_id: TEAM_MEMBERS.giba },
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    primary_match_player_id: null,
    save_difficulty: 'MIRACLE',
    time_confidence: 'HIGH',
  },
  {
    clock_second: 21 * MINUTE + 48,
    completion_stage: 'MINIMAL',
    context_side: 'ATTACK',
    event_order: 24,
    event_type: 'FOUL',
    id: 'dev-live-event-betao-foul-suffered-2148',
    is_quick_mode: true,
    metadata: { foul_context: 'SUFFERED', primary_team_member_id: TEAM_MEMBERS.betao },
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    primary_match_player_id: null,
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 0,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 101,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-home-0000',
    is_quick_mode: true,
    metadata: { description: "Old'Dogs starts with possession" },
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    time_confidence: 'HIGH',
  },
  {
    clock_second: 1 * MINUTE + 36,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 102,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-opponent-0136',
    is_quick_mode: true,
    metadata: { opponent_label: 'Vila Uniao' },
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 2 * MINUTE + 45,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 103,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-home-0245',
    is_quick_mode: true,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 4 * MINUTE + 20,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 104,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-opponent-0420',
    is_quick_mode: true,
    metadata: { opponent_label: 'Vila Uniao' },
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 5 * MINUTE + 20,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 105,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-home-0520',
    is_quick_mode: true,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    time_confidence: 'HIGH',
  },
  {
    clock_second: 6 * MINUTE + 30,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 106,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-opponent-0630',
    is_quick_mode: true,
    metadata: { opponent_label: 'Vila Uniao' },
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    time_confidence: 'HIGH',
  },
  {
    clock_second: 8 * MINUTE + 5,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 107,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-home-0805',
    is_quick_mode: true,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 10 * MINUTE + 5,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 108,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-opponent-1005',
    is_quick_mode: true,
    metadata: { opponent_label: 'Vila Uniao' },
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 11 * MINUTE + 40,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 109,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-home-1140',
    is_quick_mode: true,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 13 * MINUTE + 10,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 110,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-opponent-1310',
    is_quick_mode: true,
    metadata: { opponent_label: 'Vila Uniao' },
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 15 * MINUTE + 5,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 111,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-home-1505',
    is_quick_mode: true,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    time_confidence: 'HIGH',
  },
  {
    clock_second: 16 * MINUTE + 28,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 112,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-opponent-1628',
    is_quick_mode: true,
    metadata: { opponent_label: 'Vila Uniao' },
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 19 * MINUTE + 25,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 113,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-home-1925',
    is_quick_mode: true,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 20 * MINUTE + 20,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 114,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-opponent-2020',
    is_quick_mode: true,
    metadata: { opponent_label: 'Vila Uniao' },
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 21 * MINUTE + 20,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 115,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-home-2120',
    is_quick_mode: true,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 11 * MINUTE + 52,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 201,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-opponent-1152',
    is_quick_mode: true,
    metadata: { opponent_label: 'Vila Uniao' },
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 12 * MINUTE + 8,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 202,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-home-1208',
    is_quick_mode: true,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 12 * MINUTE + 29,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 203,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-opponent-1229',
    is_quick_mode: true,
    metadata: { opponent_label: 'Vila Uniao' },
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 12 * MINUTE + 52,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 204,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-home-1252',
    is_quick_mode: true,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 13 * MINUTE + 40,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 205,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-home-1340',
    is_quick_mode: true,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 14 * MINUTE + 3,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 206,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-opponent-1403',
    is_quick_mode: true,
    metadata: { opponent_label: 'Vila Uniao' },
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 14 * MINUTE + 28,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 207,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-home-1428',
    is_quick_mode: true,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 14 * MINUTE + 50,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 208,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-opponent-1450',
    is_quick_mode: true,
    metadata: { opponent_label: 'Vila Uniao' },
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 15 * MINUTE + 16,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 209,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-home-1516',
    is_quick_mode: true,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 15 * MINUTE + 35,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 210,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-opponent-1535',
    is_quick_mode: true,
    metadata: { opponent_label: 'Vila Uniao' },
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 15 * MINUTE + 58,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 211,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-home-1558',
    is_quick_mode: true,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 16 * MINUTE + 42,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 212,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-home-1642',
    is_quick_mode: true,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 17 * MINUTE + 5,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 213,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-opponent-1705',
    is_quick_mode: true,
    metadata: { opponent_label: 'Vila Uniao' },
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 17 * MINUTE + 26,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 214,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-home-1726',
    is_quick_mode: true,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 17 * MINUTE + 52,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 215,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-opponent-1752',
    is_quick_mode: true,
    metadata: { opponent_label: 'Vila Uniao' },
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 18 * MINUTE + 15,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 216,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-home-1815',
    is_quick_mode: true,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 18 * MINUTE + 40,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 217,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-opponent-1840',
    is_quick_mode: true,
    metadata: { opponent_label: 'Vila Uniao' },
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 19 * MINUTE + 5,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 218,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-home-1905',
    is_quick_mode: true,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 19 * MINUTE + 45,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 219,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-opponent-1945',
    is_quick_mode: true,
    metadata: { opponent_label: 'Vila Uniao' },
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 20 * MINUTE + 2,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 220,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-home-2002',
    is_quick_mode: true,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 20 * MINUTE + 38,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 221,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-opponent-2038',
    is_quick_mode: true,
    metadata: { opponent_label: 'Vila Uniao' },
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 20 * MINUTE + 58,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 222,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-home-2058',
    is_quick_mode: true,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 21 * MINUTE + 35,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 223,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-opponent-2135',
    is_quick_mode: true,
    metadata: { opponent_label: 'Vila Uniao' },
    participant_side: 'OPPONENT',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
  {
    clock_second: 21 * MINUTE + 55,
    completion_stage: 'MINIMAL',
    context_side: null,
    event_order: 224,
    event_type: 'POSSESSION_CHANGE',
    id: 'dev-live-possession-home-2155',
    is_quick_mode: true,
    participant_side: 'HOME',
    period_phase: 'FIRST_HALF',
    time_confidence: 'MEDIUM',
  },
];

export function buildDevMatchLiveMomentumPoints({
  currentClockSecond = DEV_MATCH_LIVE_CURRENT_CLOCK_SECOND,
  events = DEV_MATCH_LIVE_EVENTS,
}: {
  currentClockSecond?: number;
  events?: DevMatchLiveMatchEvent[];
} = {}): DevMatchLiveMomentumPoint[] {
  return events
    .filter((event) => isMomentumEvent(event.event_type))
    .filter((event) => event.clock_second <= currentClockSecond)
    .sort((a, b) => a.clock_second - b.clock_second || a.event_order - b.event_order)
    .map((event) => ({
      eventType: getMomentumEventType(event.event_type),
      id: event.id,
      minute: event.clock_second / MINUTE,
      side: event.participant_side === 'HOME' ? 'team' : 'opponent',
      value: getMomentumWeight(event),
    }));
}

export function buildDevMatchLiveMomentumArea({
  bucketSeconds = DEV_MATCH_LIVE_MOMENTUM_BUCKET_SECONDS,
  currentClockSecond = DEV_MATCH_LIVE_CURRENT_CLOCK_SECOND,
  events = DEV_MATCH_LIVE_EVENTS,
}: {
  bucketSeconds?: number;
  currentClockSecond?: number;
  events?: DevMatchLiveMatchEvent[];
} = {}): DevMatchLiveMomentumAreaPoint[] {
  const possessionEvents = events
    .filter((event) => event.event_type === 'POSSESSION_CHANGE')
    .filter((event) => event.clock_second <= currentClockSecond)
    .sort((a, b) => a.clock_second - b.clock_second || a.event_order - b.event_order);

  if (!possessionEvents.length) {
    return [];
  }

  const rawPoints: DevMatchLiveMomentumAreaPoint[] = [];
  let possessionIndex = 0;

  for (let second = 0; second <= currentClockSecond; second += bucketSeconds) {
    while (
      possessionIndex + 1 < possessionEvents.length
      && possessionEvents[possessionIndex + 1].clock_second <= second
    ) {
      possessionIndex += 1;
    }

    const possessionSide = possessionEvents[possessionIndex].participant_side;
    const nextPossessionSecond = possessionEvents[possessionIndex + 1]?.clock_second ?? currentClockSecond;
    const rawValue = getPossessionAreaValue({
      intervalEndSecond: nextPossessionSecond,
      intervalStartSecond: possessionEvents[possessionIndex].clock_second,
      isHomePossession: possessionSide === 'HOME',
      second,
    });

    rawPoints.push({
      id: `dev-live-momentum-area-${second}`,
      minute: second / MINUTE,
      value: rawValue,
    });
  }

  const points = rawPoints.map((point, index) => {
    const halfWindow = Math.floor(MOMENTUM_AREA_SMOOTHING_BUCKETS / 2);
    const smoothingWindow = rawPoints.slice(
      Math.max(0, index - halfWindow),
      Math.min(rawPoints.length, index + halfWindow + 1),
    );
    const value = smoothingWindow.reduce((sum, item) => sum + item.value, 0) / smoothingWindow.length;

    return {
      ...point,
      value: clampMomentumAreaValue(value),
    };
  });

  if (points[points.length - 1]?.minute !== currentClockSecond / MINUTE) {
    const smoothingWindow = points.slice(-MOMENTUM_AREA_SMOOTHING_BUCKETS);
    const value = smoothingWindow.reduce((sum, item) => sum + item.value, 0) / smoothingWindow.length;

    points.push({
      id: `dev-live-momentum-area-${currentClockSecond}`,
      minute: currentClockSecond / MINUTE,
      value: clampMomentumAreaValue(value),
    });
  }

  return points;
}

function isMomentumEvent(eventType: DevMatchLiveEventType) {
  return eventType === 'SHOT'
    || eventType === 'GOAL'
    || eventType === 'FOUL'
    || eventType === 'SAVE'
    || eventType === 'DRIBBLE';
}

function getMomentumEventType(eventType: DevMatchLiveEventType): DevMatchLiveMomentumEventType {
  switch (eventType) {
    case 'SHOT':
      return 'SHOTS';
    case 'GOAL':
      return 'GOALS';
    case 'FOUL':
      return 'FOULS';
    case 'SAVE':
      return 'SAVES';
    case 'DRIBBLE':
      return 'DRIBBLES';
    default:
      return 'ALL';
  }
}

function getMomentumWeight(event: DevMatchLiveMatchEvent) {
  if (event.event_type === 'GOAL') {
    return 1;
  }

  if (event.event_type === 'SAVE') {
    return event.save_difficulty === 'MIRACLE' ? 0.92 : event.save_difficulty === 'HARD' ? 0.78 : 0.56;
  }

  if (event.event_type === 'SHOT') {
    if (event.shot_outcome === 'SAVED') {
      return 0.72;
    }

    if (event.shot_outcome === 'BLOCKED') {
      return 0.52;
    }

    return 0.44;
  }

  if (event.event_type === 'DRIBBLE') {
    return 0.64;
  }

  if (event.event_type === 'FOUL') {
    return event.metadata?.foul_context === 'SUFFERED' ? 0.48 : 0.42;
  }

  return 0.35;
}

function getPossessionAreaValue({
  intervalEndSecond,
  intervalStartSecond,
  isHomePossession,
  second,
}: {
  intervalEndSecond: number;
  intervalStartSecond: number;
  isHomePossession: boolean;
  second: number;
}) {
  const intervalDuration = Math.max(1, intervalEndSecond - intervalStartSecond);
  const elapsed = Math.max(0, second - intervalStartSecond);
  const remaining = Math.max(0, intervalEndSecond - second);
  const edgeDistance = Math.min(elapsed, remaining);
  const edgeRatio = Math.min(1, edgeDistance / Math.min(MOMENTUM_AREA_EDGE_EASE_SECONDS, intervalDuration / 2));
  const edgeEase = smootherStep(edgeRatio);
  const phase = Math.min(1, Math.max(0, elapsed / intervalDuration));
  const centerBulge = 0.78 + Math.sin(Math.PI * phase) * 0.22;
  const direction = isHomePossession ? 1 : -1;

  return direction * MOMENTUM_AREA_BASE_AMPLITUDE * edgeEase * centerBulge;
}

function smootherStep(value: number) {
  return value * value * value * (value * (value * 6 - 15) + 10);
}

function clampMomentumAreaValue(value: number) {
  return Math.max(-1, Math.min(1, value));
}

function formatOpponentLabel(player: { display_name: string; shirt_number: number }) {
  return `Vila Uniao #${player.shirt_number} ${player.display_name}`;
}
