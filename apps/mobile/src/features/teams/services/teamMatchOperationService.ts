import { supabase } from '../../../lib/supabase';
import type { CourtPoint } from '../../../components/court/courtPerspective';
import type { DevMatchLiveMatchEvent } from '../../../config/devMatchLiveEvents';
import type { PreMatchFrameType } from '../screens/TeamPreMatchSelectionScreen';

export type MatchLineupPlayerPayload = {
  initialPosition: CourtPoint | null;
  isGoalkeeper: boolean;
  isStarter: boolean;
  isTeamPlayer: boolean;
  playerId: string;
  positionCodes: string[];
  shirtNumber: number;
  teamMemberId: string | null;
};

export type MatchLineupPlayer = {
  avatarUrl: string | null;
  displayName: string;
  initialPosition: CourtPoint | null;
  isGoalkeeper: boolean;
  isStarter: boolean;
  isTeamPlayer: boolean;
  matchPlayerId: string;
  personId: string;
  playerId: string;
  positionLabels: string[];
  shirtNumber: number;
  teamMemberId: string | null;
};

export type MatchLineup = {
  match: {
    away_score: number;
    frame_type: PreMatchFrameType;
    home_score: number;
    id: string;
    match_date: string | null;
    match_time: string | null;
    operation_phase: string | null;
    opponent_name_snapshot: string;
    starters_count: number;
    status: string | null;
  };
  opponentSummary: {
    crestUrl: string | null;
    name: string;
  };
  relatedPlayers: MatchLineupPlayer[];
};

export type MatchLiveOpponentPlayer = {
  displayName: string | null;
  id: string;
  shirtNumber: number;
};

export type MatchLiveEventsPayload = {
  currentClockSecond: number;
  events: DevMatchLiveMatchEvent[];
  opponentPlayers: MatchLiveOpponentPlayer[];
};

export type MatchOperationCommand =
  | 'START_FIRST_HALF'
  | 'TECHNICAL_TIMEOUT'
  | 'PAUSE'
  | 'RESUME'
  | 'FINISH_FIRST_HALF'
  | 'START_SECOND_HALF'
  | 'FINISH_MATCH';

export type MatchOperationCommandResult = {
  match: {
    endedAt: string | null;
    homeScore: number;
    id: string;
    operationPhase: string;
    opponentScore: number;
    startedAt: string | null;
    status: string;
  };
};

export type SaveMatchLineupPayload = {
  coachCreatedFromDefault?: boolean;
  confirmedCoachPersonId?: string | null;
  players: MatchLineupPlayerPayload[];
  startersCount: number;
};

type RpcMatchLineupPayload = {
  match?: {
    frame_type?: PreMatchFrameType | null;
    home_score?: number | string | null;
    id?: string | null;
    match_date?: string | null;
    match_time?: string | null;
    operation_phase?: string | null;
    opponent_name_snapshot?: string | null;
    opponent_score?: number | string | null;
    starters_count?: number | string | null;
    status?: string | null;
  } | null;
  opponent_summary?: {
    crest_url?: string | null;
    name?: string | null;
  } | null;
  related_players?: RpcMatchLineupPlayer[] | null;
};

type RpcMatchLineupPlayer = {
  avatar_url?: string | null;
  display_name?: string | null;
  initial_position?: {
    x?: number | string | null;
    y?: number | string | null;
  } | null;
  is_goalkeeper?: boolean | null;
  is_starter?: boolean | null;
  is_team_player?: boolean | null;
  match_player_id?: string | null;
  person_id?: string | null;
  player_id?: string | null;
  position_labels?: unknown;
  shirt_number?: number | string | null;
  team_member_id?: string | null;
};

type RpcMatchLiveEventsPayload = {
  current_clock_second?: number | string | null;
  events?: RpcMatchLiveEvent[] | null;
  opponent_players?: RpcMatchLiveOpponentPlayer[] | null;
};

type RpcMatchOperationCommandResult = {
  match?: {
    ended_at?: string | null;
    home_score?: number | string | null;
    id?: string | null;
    operation_phase?: string | null;
    opponent_score?: number | string | null;
    started_at?: string | null;
    status?: string | null;
  } | null;
};

type RpcMatchLiveOpponentPlayer = {
  display_name?: string | null;
  id?: string | null;
  shirt_number?: number | string | null;
};

type RpcMatchLiveEvent = {
  body_part?: DevMatchLiveMatchEvent['body_part'];
  clock_second?: number | string | null;
  completion_stage?: DevMatchLiveMatchEvent['completion_stage'] | null;
  context_side?: DevMatchLiveMatchEvent['context_side'];
  event_order?: number | string | null;
  event_type?: DevMatchLiveMatchEvent['event_type'] | null;
  id?: string | null;
  is_quick_mode?: boolean | null;
  marking_failure_match_player_id?: string | null;
  metadata?: DevMatchLiveMatchEvent['metadata'] | null;
  origin_x?: number | string | null;
  origin_y?: number | string | null;
  participant_side?: DevMatchLiveMatchEvent['participant_side'] | null;
  period_phase?: DevMatchLiveMatchEvent['period_phase'] | null;
  primary_match_opponent_player_id?: string | null;
  primary_match_player_id?: string | null;
  raw_clock_second?: number | string | null;
  save_difficulty?: DevMatchLiveMatchEvent['save_difficulty'];
  secondary_match_opponent_player_id?: string | null;
  secondary_match_player_id?: string | null;
  shot_outcome?: DevMatchLiveMatchEvent['shot_outcome'];
  target_x?: number | string | null;
  target_y?: number | string | null;
  time_confidence?: DevMatchLiveMatchEvent['time_confidence'] | null;
};

export async function ensureMatchFromScheduledMatch(
  scheduledMatchId: string,
  frameType: PreMatchFrameType,
): Promise<string> {
  const { data, error } = await supabase.rpc('ensure_match_from_scheduled_match', {
    p_payload: { frame_type: frameType },
    p_scheduled_match_id: scheduledMatchId,
  });

  if (error) {
    throw error;
  }

  const matchId = (data as { match?: { id?: string | null } } | null)?.match?.id;

  if (!matchId) {
    throw new Error('MATCH_ID_NOT_RETURNED');
  }

  return matchId;
}

export async function saveMatchLineup(matchId: string, payload: SaveMatchLineupPayload): Promise<MatchLineup> {
  const { data, error } = await supabase.rpc('save_match_lineup', {
    p_match_id: matchId,
    p_payload: {
      coach_created_from_default: payload.coachCreatedFromDefault ?? false,
      confirmed_coach_person_id: payload.confirmedCoachPersonId ?? null,
      players: payload.players.map((player) => ({
        initial_position: player.initialPosition
          ? {
              x: player.initialPosition.x,
              y: player.initialPosition.y,
            }
          : null,
        is_goalkeeper: player.isGoalkeeper,
        is_starter: player.isStarter,
        is_team_player: player.isTeamPlayer,
        player_id: player.playerId,
        position_codes: player.positionCodes,
        shirt_number: player.shirtNumber,
        team_member_id: player.teamMemberId,
      })),
      starters_count: payload.startersCount,
    },
  });

  if (error) {
    throw error;
  }

  return mapMatchLineup(data as RpcMatchLineupPayload | null);
}

export async function fetchMatchLineup(matchId: string): Promise<MatchLineup> {
  const { data, error } = await supabase.rpc('get_match_lineup', {
    p_match_id: matchId,
  });

  if (error) {
    throw error;
  }

  return mapMatchLineup(data as RpcMatchLineupPayload | null);
}

export async function fetchMatchLiveEvents(matchId: string): Promise<MatchLiveEventsPayload> {
  const { data, error } = await supabase.rpc('get_match_live_events', {
    p_match_id: matchId,
  });

  if (error) {
    throw error;
  }

  return mapMatchLiveEvents(data as RpcMatchLiveEventsPayload | null);
}

export async function seedMatchLiveEvents(matchId: string, payload: {
  events: DevMatchLiveMatchEvent[];
  opponentPlayers: MatchLiveOpponentPlayer[];
}): Promise<MatchLiveEventsPayload> {
  const { data, error } = await supabase.rpc('seed_match_live_events', {
    p_match_id: matchId,
    p_payload: {
      events: payload.events,
      opponent_players: payload.opponentPlayers.map((player) => ({
        display_name: player.displayName,
        id: player.id,
        shirt_number: player.shirtNumber,
      })),
    },
  });

  if (error) {
    throw error;
  }

  return mapMatchLiveEvents(data as RpcMatchLiveEventsPayload | null);
}

export async function applyMatchOperationCommand(
  matchId: string,
  command: MatchOperationCommand,
  payload: { clockSecond?: number; metadata?: Record<string, unknown> } = {},
): Promise<MatchOperationCommandResult> {
  const { data, error } = await supabase.rpc('apply_match_operation_command', {
    p_command: command,
    p_match_id: matchId,
    p_payload: {
      clock_second: payload.clockSecond ?? null,
      metadata: payload.metadata ?? {},
    },
  });

  if (error) {
    throw error;
  }

  return mapMatchOperationCommandResult(data as RpcMatchOperationCommandResult | null);
}

export async function fetchLatestTeamMatchLineup(teamId: string): Promise<MatchLineup | null> {
  const { data, error } = await supabase
    .from('matches')
    .select('id')
    .eq('team_id', teamId)
    .eq('operation_phase', 'READY_TO_START')
    .order('updated_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(5);

  if (error) {
    throw error;
  }

  const rows = (data ?? []) as Array<{ id?: string | null }>;

  for (const row of rows) {
    if (!row.id) {
      continue;
    }

    try {
      const lineup = await fetchMatchLineup(row.id);

      if (lineup.relatedPlayers.some((player) => player.isStarter)) {
        return lineup;
      }
    } catch (error) {
      console.warn('Could not hydrate candidate match lineup.', error);
    }
  }

  return null;
}

function mapMatchLineup(payload: RpcMatchLineupPayload | null): MatchLineup {
  const match = payload?.match;

  if (!match?.id) {
    throw new Error('MATCH_LINEUP_NOT_RETURNED');
  }

  return {
    match: {
      away_score: Number(match.opponent_score ?? 0),
      frame_type: match.frame_type ?? 'UNIQUE_FRAME',
      home_score: Number(match.home_score ?? 0),
      id: match.id,
      match_date: match.match_date ?? null,
      match_time: match.match_time ?? null,
      operation_phase: match.operation_phase ?? null,
      opponent_name_snapshot: match.opponent_name_snapshot ?? 'Adversario',
      starters_count: Number(match.starters_count ?? 5),
      status: match.status ?? null,
    },
    opponentSummary: {
      crestUrl: payload?.opponent_summary?.crest_url ?? null,
      name: payload?.opponent_summary?.name ?? match.opponent_name_snapshot ?? 'Adversario',
    },
    relatedPlayers: (payload?.related_players ?? []).map(mapMatchLineupPlayer),
  };
}

function mapMatchLineupPlayer(player: RpcMatchLineupPlayer): MatchLineupPlayer {
  return {
    avatarUrl: player.avatar_url ?? null,
    displayName: player.display_name ?? 'Atleta',
    initialPosition: mapCourtPoint(player.initial_position),
    isGoalkeeper: player.is_goalkeeper === true,
    isStarter: player.is_starter === true,
    isTeamPlayer: player.is_team_player !== false,
    matchPlayerId: player.match_player_id ?? '',
    personId: player.person_id ?? '',
    playerId: player.player_id ?? '',
    positionLabels: Array.isArray(player.position_labels)
      ? player.position_labels.filter((label): label is string => typeof label === 'string')
      : [],
    shirtNumber: Number(player.shirt_number ?? 0),
    teamMemberId: player.team_member_id ?? null,
  };
}

function mapMatchLiveEvents(payload: RpcMatchLiveEventsPayload | null): MatchLiveEventsPayload {
  return {
    currentClockSecond: Number(payload?.current_clock_second ?? 0),
    events: (payload?.events ?? []).map(mapMatchLiveEvent),
    opponentPlayers: (payload?.opponent_players ?? []).map((player) => ({
      displayName: player.display_name ?? null,
      id: player.id ?? '',
      shirtNumber: Number(player.shirt_number ?? 0),
    })),
  };
}

function mapMatchLiveEvent(event: RpcMatchLiveEvent): DevMatchLiveMatchEvent {
  return {
    body_part: event.body_part ?? null,
    clock_second: Number(event.clock_second ?? 0),
    completion_stage: event.completion_stage ?? 'MINIMAL',
    context_side: event.context_side ?? null,
    event_order: Number(event.event_order ?? 0),
    event_type: event.event_type ?? 'PERIOD_START',
    id: event.id ?? '',
    is_quick_mode: event.is_quick_mode === true,
    marking_failure_match_player_id: event.marking_failure_match_player_id ?? null,
    metadata: event.metadata ?? undefined,
    origin_x: mapPercentPoint(event.origin_x),
    origin_y: mapPercentPoint(event.origin_y),
    participant_side: event.participant_side ?? 'HOME',
    period_phase: event.period_phase ?? 'FIRST_HALF',
    primary_match_opponent_player_id: event.primary_match_opponent_player_id ?? null,
    primary_match_player_id: event.primary_match_player_id ?? null,
    raw_clock_second: event.raw_clock_second === null || event.raw_clock_second === undefined ? null : Number(event.raw_clock_second),
    save_difficulty: event.save_difficulty ?? null,
    secondary_match_opponent_player_id: event.secondary_match_opponent_player_id ?? null,
    secondary_match_player_id: event.secondary_match_player_id ?? null,
    shot_outcome: event.shot_outcome ?? null,
    target_x: mapPercentPoint(event.target_x),
    target_y: mapPercentPoint(event.target_y),
    time_confidence: event.time_confidence ?? 'MEDIUM',
  };
}

function mapMatchOperationCommandResult(payload: RpcMatchOperationCommandResult | null): MatchOperationCommandResult {
  const match = payload?.match;

  if (!match?.id || !match.operation_phase || !match.status) {
    throw new Error('MATCH_OPERATION_COMMAND_NOT_RETURNED');
  }

  return {
    match: {
      endedAt: match.ended_at ?? null,
      homeScore: Number(match.home_score ?? 0),
      id: match.id,
      operationPhase: match.operation_phase,
      opponentScore: Number(match.opponent_score ?? 0),
      startedAt: match.started_at ?? null,
      status: match.status,
    },
  };
}

function mapPercentPoint(value: number | string | null | undefined) {
  if (value === null || value === undefined) {
    return null;
  }

  const numericValue = Number(value);

  if (!Number.isFinite(numericValue)) {
    return null;
  }

  return numericValue / 100;
}

function mapCourtPoint(point: RpcMatchLineupPlayer['initial_position']): CourtPoint | null {
  if (!point) {
    return null;
  }

  const x = Number(point.x);
  const y = Number(point.y);

  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return null;
  }

  return { x, y };
}
