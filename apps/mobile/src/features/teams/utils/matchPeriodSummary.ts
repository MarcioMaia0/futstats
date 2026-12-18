import type { ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';

import type { MatchEventIconName } from '../../../components/icons/matchEvents';
import type { DevMatchLiveMatchEvent } from '../../../config/devMatchLiveEvents';
import type { MatchLineupPlayer } from '../services/teamMatchOperationService';

export type MatchPeriodSummarySideKey = 'home' | 'opponent';

export type MatchPeriodSummarySideStats = {
  corners: number;
  dribbles: number;
  fouls: number;
  goals: number;
  possessionPercent: number | null;
  redCards: number;
  saves: number;
  shots: number;
  shotsOffTarget: number;
  shotsOnTarget: number;
  yellowCards: number;
};

export type MatchPeriodSummaryTimelineItem = {
  clockSecond: number;
  icon: MatchEventIconName;
  id: string;
  label: string;
  side: MatchPeriodSummarySideKey;
};

export type MatchPeriodSummaryGoalGroup = {
  avatarUrl: string | null;
  clockSeconds: number[];
  groupKey: string;
  id: string;
  playerName: string;
  side: MatchPeriodSummarySideKey;
};

export type MatchPeriodSummary = {
  goalGroups: MatchPeriodSummaryGoalGroup[];
  home: MatchPeriodSummarySideStats;
  opponent: MatchPeriodSummarySideStats;
  timeline: MatchPeriodSummaryTimelineItem[];
};

export type MatchSummaryPlayerIndex = {
  byMatchPlayerId: Map<string, { avatarUrl: string | null; displayName: string }>;
  byTeamMemberId: Map<string, { avatarUrl: string | null; displayName: string }>;
};

export type MatchSummaryMetricIcon = MatchEventIconName | ComponentProps<typeof Ionicons>['name'];

export type MatchSummaryMetricRow = {
  homeValue: string;
  icon: MatchSummaryMetricIcon;
  isMatchEventIcon?: boolean;
  label: string;
  opponentValue: string;
};

export function buildMatchPeriodSummary(
  events: DevMatchLiveMatchEvent[],
  periodPhase: DevMatchLiveMatchEvent['period_phase'],
  playerIndex: MatchSummaryPlayerIndex,
): MatchPeriodSummary {
  const periodEvents = events
    .filter((event) => event.period_phase === periodPhase && !isOperationalMatchEvent(event.event_type))
    .sort((a, b) => a.clock_second - b.clock_second || a.event_order - b.event_order);
  const summary: MatchPeriodSummary = {
    goalGroups: [],
    home: createEmptyMatchPeriodSummarySideStats(),
    opponent: createEmptyMatchPeriodSummarySideStats(),
    timeline: [],
  };

  periodEvents.forEach((event) => {
    const side = resolveSummarySideKey(event.participant_side);
    const stats = summary[side];

    if (isGoalEvent(event)) {
      stats.goals += 1;
      pushMatchPeriodGoalGroup(summary.goalGroups, event, playerIndex);
    }

    if (isShotAttemptEvent(event)) {
      stats.shots += 1;
    }

    if (isShotOnTargetEvent(event)) {
      stats.shotsOnTarget += 1;
    }

    if (event.event_type === 'SHOT' && event.shot_outcome === 'OFF_TARGET') {
      stats.shotsOffTarget += 1;
    }

    if (event.event_type === 'SAVE') {
      stats.saves += 1;
    }

    if (event.event_type === 'FOUL') {
      const committedBy = resolveCommittedFoulSide(event);

      if (committedBy === 'HOME') {
        summary.home.fouls += 1;
      } else if (committedBy === 'OPPONENT') {
        summary.opponent.fouls += 1;
      }
    }

    if (event.event_type === 'DRIBBLE') {
      stats.dribbles += 1;
    }

    if (isCornerEvent(event)) {
      stats.corners += 1;
    }

    if (event.event_type === 'CARD') {
      const cardColor = event.metadata?.card_color;

      if (cardColor === 'RED') {
        stats.redCards += 1;
      } else {
        stats.yellowCards += 1;
      }
    }

    const timelineItem = buildMatchPeriodSummaryTimelineItem(event);

    if (timelineItem) {
      summary.timeline.push(timelineItem);
    }
  });

  applyPossessionSummary(summary, periodEvents);

  return summary;
}

export function buildMatchSummaryPlayerIndex(players: MatchLineupPlayer[]): MatchSummaryPlayerIndex {
  const byMatchPlayerId = new Map<string, { avatarUrl: string | null; displayName: string }>();
  const byTeamMemberId = new Map<string, { avatarUrl: string | null; displayName: string }>();

  players.forEach((player) => {
    const summaryPlayer = {
      avatarUrl: player.avatarUrl,
      displayName: player.displayName,
    };

    if (player.matchPlayerId) {
      byMatchPlayerId.set(player.matchPlayerId, summaryPlayer);
    }

    if (player.teamMemberId) {
      byTeamMemberId.set(player.teamMemberId, summaryPlayer);
    }
  });

  return { byMatchPlayerId, byTeamMemberId };
}

export function buildMatchPeriodSummaryRows(summary: MatchPeriodSummary): MatchSummaryMetricRow[] {
  const rows: MatchSummaryMetricRow[] = [
    {
      homeValue: String(summary.home.goals),
      icon: 'goal',
      isMatchEventIcon: true,
      label: 'Gols',
      opponentValue: String(summary.opponent.goals),
    },
  ];

  pushSummaryCountRow(rows, summary, 'shots', 'Finalizações', 'shot');
  pushSummaryCountRow(rows, summary, 'shotsOnTarget', 'No alvo', 'locate-outline');
  pushSummaryCountRow(rows, summary, 'shotsOffTarget', 'Para fora', 'radio-button-off-outline');

  const homePrecision = calculateShotPrecision(summary.home);
  const opponentPrecision = calculateShotPrecision(summary.opponent);

  if (homePrecision !== null || opponentPrecision !== null) {
    rows.push({
      homeValue: homePrecision === null ? '-' : `${homePrecision}%`,
      icon: 'analytics-outline',
      label: 'Precisão',
      opponentValue: opponentPrecision === null ? '-' : `${opponentPrecision}%`,
    });
  }

  pushSummaryCountRow(rows, summary, 'corners', 'Escanteios', 'flag-outline');
  pushSummaryCountRow(rows, summary, 'saves', 'Defesas', 'save');
  pushSummaryCountRow(rows, summary, 'fouls', 'Faltas', 'foul');
  pushSummaryCountRow(rows, summary, 'dribbles', 'Dribles', 'dribble');
  pushSummaryCountRow(rows, summary, 'yellowCards', 'Cartões amarelos', 'card-yellow');
  pushSummaryCountRow(rows, summary, 'redCards', 'Cartões vermelhos', 'card-red');

  if (summary.home.possessionPercent !== null || summary.opponent.possessionPercent !== null) {
    rows.push({
      homeValue: summary.home.possessionPercent === null ? '-' : `${summary.home.possessionPercent}%`,
      icon: 'possession',
      isMatchEventIcon: true,
      label: 'Posse de bola',
      opponentValue: summary.opponent.possessionPercent === null ? '-' : `${summary.opponent.possessionPercent}%`,
    });
  }

  return rows;
}

export function formatMatchClockLabel(clockSecond: number) {
  const safeClockSecond = Math.max(0, Math.floor(clockSecond));
  const minutes = Math.floor(safeClockSecond / 60);
  const seconds = safeClockSecond % 60;

  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function isGoalEvent(event: DevMatchLiveMatchEvent) {
  return event.event_type === 'GOAL' || (event.event_type === 'SHOT' && event.shot_outcome === 'GOAL');
}

export function resolveCommittedFoulSide(event: DevMatchLiveMatchEvent) {
  if (event.metadata?.foul_context === 'SUFFERED') {
    return event.participant_side === 'HOME' ? 'OPPONENT' : 'HOME';
  }

  return event.participant_side;
}

function isOperationalMatchEvent(eventType: DevMatchLiveMatchEvent['event_type']) {
  return eventType === 'PERIOD_START'
    || eventType === 'PERIOD_END'
    || eventType === 'CLOCK_PAUSE'
    || eventType === 'CLOCK_RESUME'
    || eventType === 'MATCH_END';
}

function createEmptyMatchPeriodSummarySideStats(): MatchPeriodSummarySideStats {
  return {
    corners: 0,
    dribbles: 0,
    fouls: 0,
    goals: 0,
    possessionPercent: null,
    redCards: 0,
    saves: 0,
    shots: 0,
    shotsOffTarget: 0,
    shotsOnTarget: 0,
    yellowCards: 0,
  };
}

function pushMatchPeriodGoalGroup(
  goalGroups: MatchPeriodSummaryGoalGroup[],
  event: DevMatchLiveMatchEvent,
  playerIndex: MatchSummaryPlayerIndex,
) {
  const side = resolveSummarySideKey(event.participant_side);
  const scorer = resolveMatchGoalScorer(event, playerIndex);
  const groupKey = `${side}-${scorer.id}`;
  const previousGroup = goalGroups[goalGroups.length - 1];

  if (previousGroup?.groupKey === groupKey) {
    previousGroup.clockSeconds.push(event.clock_second);
    return;
  }

  goalGroups.push({
    avatarUrl: scorer.avatarUrl,
    clockSeconds: [event.clock_second],
    groupKey,
    id: `${groupKey}-${event.clock_second}-${goalGroups.length}`,
    playerName: scorer.displayName,
    side,
  });
}

function resolveMatchGoalScorer(event: DevMatchLiveMatchEvent, playerIndex: MatchSummaryPlayerIndex) {
  if (event.participant_side === 'HOME') {
    const byMatchPlayer = event.primary_match_player_id ? playerIndex.byMatchPlayerId.get(event.primary_match_player_id) : null;
    const byTeamMember = event.metadata?.primary_team_member_id ? playerIndex.byTeamMemberId.get(event.metadata.primary_team_member_id) : null;
    const player = byMatchPlayer ?? byTeamMember;

    if (player) {
      return {
        avatarUrl: player.avatarUrl,
        displayName: player.displayName,
        id: event.primary_match_player_id ?? event.metadata?.primary_team_member_id ?? player.displayName,
      };
    }
  }

  const opponentLabel = event.metadata?.opponent_label;

  return {
    avatarUrl: null,
    displayName: opponentLabel || 'Adversário',
    id: event.primary_match_opponent_player_id ?? opponentLabel ?? event.id,
  };
}

function pushSummaryCountRow(
  rows: MatchSummaryMetricRow[],
  summary: MatchPeriodSummary,
  key: keyof Omit<MatchPeriodSummarySideStats, 'possessionPercent'>,
  label: string,
  icon: MatchSummaryMetricIcon,
) {
  const homeValue = summary.home[key];
  const opponentValue = summary.opponent[key];

  if (!homeValue && !opponentValue) {
    return;
  }

  rows.push({
    homeValue: String(homeValue),
    icon,
    isMatchEventIcon: isSummaryMatchEventIcon(icon),
    label,
    opponentValue: String(opponentValue),
  });
}

function calculateShotPrecision(stats: MatchPeriodSummarySideStats) {
  const measuredShots = stats.shotsOnTarget + stats.shotsOffTarget;

  if (measuredShots <= 0) {
    return null;
  }

  return Math.round((stats.shotsOnTarget / measuredShots) * 100);
}

function applyPossessionSummary(summary: MatchPeriodSummary, periodEvents: DevMatchLiveMatchEvent[]) {
  const possessionEvents = periodEvents
    .filter((event) => event.event_type === 'POSSESSION_CHANGE')
    .sort((a, b) => a.clock_second - b.clock_second || a.event_order - b.event_order);

  if (!possessionEvents.length) {
    return;
  }

  const periodEndSecond = Math.max(...periodEvents.map((event) => event.clock_second));
  const possessionSeconds = { home: 0, opponent: 0 };

  possessionEvents.forEach((event, index) => {
    const nextEvent = possessionEvents[index + 1];
    const intervalEndSecond = nextEvent?.clock_second ?? periodEndSecond;
    const intervalSeconds = Math.max(0, intervalEndSecond - event.clock_second);

    possessionSeconds[resolveSummarySideKey(event.participant_side)] += intervalSeconds;
  });

  const totalPossessionSeconds = possessionSeconds.home + possessionSeconds.opponent;

  if (totalPossessionSeconds <= 0) {
    return;
  }

  summary.home.possessionPercent = Math.round((possessionSeconds.home / totalPossessionSeconds) * 100);
  summary.opponent.possessionPercent = 100 - summary.home.possessionPercent;
}

function buildMatchPeriodSummaryTimelineItem(event: DevMatchLiveMatchEvent): MatchPeriodSummaryTimelineItem | null {
  if (isCornerEvent(event)) {
    return {
      clockSecond: event.clock_second,
      icon: 'foul',
      id: event.id,
      label: 'Escanteio',
      side: resolveSummarySideKey(event.participant_side),
    };
  }

  if (event.event_type === 'CARD') {
    const isRedCard = event.metadata?.card_color === 'RED';

    return {
      clockSecond: event.clock_second,
      icon: isRedCard ? 'card-red' : 'card-yellow',
      id: event.id,
      label: isRedCard ? 'Cartão vermelho' : 'Cartão amarelo',
      side: resolveSummarySideKey(event.participant_side),
    };
  }

  switch (event.event_type) {
    case 'GOAL':
      return { clockSecond: event.clock_second, icon: 'goal', id: event.id, label: 'Gol', side: resolveSummarySideKey(event.participant_side) };
    case 'SHOT':
      return { clockSecond: event.clock_second, icon: 'shot', id: event.id, label: 'Finalização', side: resolveSummarySideKey(event.participant_side) };
    case 'SAVE':
      return { clockSecond: event.clock_second, icon: 'save', id: event.id, label: 'Defesa', side: resolveSummarySideKey(event.participant_side) };
    case 'FOUL':
      return { clockSecond: event.clock_second, icon: 'foul', id: event.id, label: 'Falta', side: resolveSummarySideKey(event.participant_side) };
    case 'DRIBBLE':
      return { clockSecond: event.clock_second, icon: 'dribble', id: event.id, label: 'Drible', side: resolveSummarySideKey(event.participant_side) };
    default:
      return null;
  }
}

function isShotAttemptEvent(event: DevMatchLiveMatchEvent) {
  return event.event_type === 'SHOT' || isGoalEvent(event);
}

function isShotOnTargetEvent(event: DevMatchLiveMatchEvent) {
  return isGoalEvent(event) || (event.event_type === 'SHOT' && event.shot_outcome === 'SAVED');
}

function isCornerEvent(event: DevMatchLiveMatchEvent) {
  return event.metadata?.corner === true
    || event.metadata?.event_kind === 'CORNER'
    || event.metadata?.set_piece === 'CORNER';
}

function resolveSummarySideKey(side: DevMatchLiveMatchEvent['participant_side']): MatchPeriodSummarySideKey {
  return side === 'HOME' ? 'home' : 'opponent';
}

function isSummaryMatchEventIcon(icon: MatchSummaryMetricIcon): icon is MatchEventIconName {
  return icon === 'all'
    || icon === 'card-red'
    || icon === 'card-yellow'
    || icon === 'dribble'
    || icon === 'foul'
    || icon === 'goal'
    || icon === 'possession'
    || icon === 'save'
    || icon === 'shot';
}
