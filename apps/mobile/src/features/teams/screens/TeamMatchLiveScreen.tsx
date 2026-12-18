import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode, RefObject } from 'react';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  PanResponder,
  Pressable,
  SafeAreaView,
  ScrollView,
  Text,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native';

import { PerspectiveCourt, type PerspectiveCourtPlayer } from '../../../components/court/PerspectiveCourt';
import { CourtPlayerTokenVisual, type CourtPlayerTokenVisualSizing } from '../../../components/court/CourtPlayerToken';
import { MatchEventIcon, type MatchEventIconName } from '../../../components/icons/matchEvents';
import { resolveCourtArtworkColors } from '../../../components/court/courtArtworkColors';
import {
  getCourtQuadrant,
  isPointInsideBounds,
  screenPointToCourtPoint,
  type CourtOrientation,
  type CourtPoint,
} from '../../../components/court/courtPerspective';
import { resolveResponsiveCourtSize, resolveResponsiveCourtTokenSizing, useResponsiveCourtLayout } from '../../../components/court/useResponsiveCourtLayout';
import { DiagonalBand } from '../../../components/layout/DiagonalBand';
import { AngledImage } from '../../../components/media/AngledImage';
import {
  buildDevMatchLiveMomentumArea,
  buildDevMatchLiveMomentumPoints,
  DEV_MATCH_LIVE_EVENTS,
  DEV_MATCH_LIVE_OPPONENT_PLAYERS,
  type DevMatchLiveMatchEvent,
  type DevMatchLiveMomentumAreaPoint,
  type DevMatchLiveMomentumPoint,
} from '../../../config/devMatchLiveEvents';
import { DEV_MATCH_LIVE_SHORTCUT, type DevMatchLiveReservePlayer } from '../../../config/devMatchLiveShortcut';
import { supabase } from '../../../lib/supabase';
import type { TeamExperienceThemeOverrides, UserThemePreferenceKey } from '../../../theme/teamExperienceTheme';
import { resolveTeamExperienceTheme } from '../../../theme/teamExperienceTheme';
import { PreMatchPlayerFrameCard } from '../components/prematch/PreMatchPlayerFrameCard';
import { MatchMomentumTimelinePreview } from '../components/matchLive/MatchMomentumTimelinePreview';
import { hookProps } from '../components/profile/teamProfileUtils';
import {
  applyMatchOperationCommand,
  fetchMatchLineup,
  fetchMatchLiveEvents,
  seedMatchLiveEvents,
  type MatchLineup,
  type MatchLineupPlayer,
  type MatchOperationCommand,
} from '../services/teamMatchOperationService';
import type { TeamSummary } from '../services/teamService';
import { TeamMatchHalftimeSummaryScreen } from './TeamMatchHalftimeSummaryScreen';
import {
  buildMatchPeriodSummary,
  buildMatchSummaryPlayerIndex,
  formatMatchClockLabel,
  isGoalEvent,
  resolveCommittedFoulSide,
} from '../utils/matchPeriodSummary';

type TeamMatchLiveScreenProps = {
  initialLineup?: MatchLineup | null;
  matchId?: string | null;
  onBack: () => void;
  preferredThemeKey?: UserThemePreferenceKey | null;
  team: TeamSummary;
  themeOverrides?: TeamExperienceThemeOverrides | null;
};

type MatchLiveScoreState = {
  awayFouls: number;
  awayScore: number;
  clockLabel: string;
  homeFouls: number;
  homeScore: number;
  periodLabel: string;
};

type MatchLiveSizing = {
  benchCardGap: number;
  benchCardHeight: number;
  benchCardWidth: number;
  contentGap: number;
  contentHeight: number;
  courtPanelWidth: number;
  courtPaddingHorizontal: number;
  courtSectionHeight: number;
  layoutMode: MatchLiveLayoutMode;
  momentumHeight: number;
  momentumWidth: number;
  reserveButtonHeight: number;
  scoreStripHeight: number;
  screenWidth: number;
};

type MatchLiveLayoutMode = 'phonePortrait' | 'phoneLandscape' | 'tabletPortrait' | 'tabletLandscape';
type MatchLiveContextTab = 'reserves' | 'momentum';
type MatchLiveBenchLayoutMode = 'wrappedRows' | 'horizontalScroll' | 'verticalScroll';
type MatchLivePeriodPhase = DevMatchLiveMatchEvent['period_phase'];
type MatchLiveOperationPhase =
  | 'READY_TO_START'
  | 'FIRST_HALF_LIVE'
  | 'FIRST_HALF_PAUSED'
  | 'HALFTIME'
  | 'SECOND_HALF_LIVE'
  | 'SECOND_HALF_PAUSED'
  | 'COMPLETED'
  | 'CANCELLED';

type MatchLiveBenchLayout = {
  cardGap: number;
  cardHeight: number;
  cardWidth: number;
  mode: MatchLiveBenchLayoutMode;
  rowGap: number;
};

type IoniconName = ComponentProps<typeof Ionicons>['name'];

type LayoutBounds = {
  height: number;
  width: number;
  x: number;
  y: number;
};

type MatchLiveCourtPlacement = {
  courtX: number;
  courtY: number;
  quadrant: string;
};

type MatchLiveRosterPlayer = {
  avatarUrl: string | null;
  displayName: string;
  isGoalkeeper: boolean;
  jerseyNumber: number | null;
  memberId: string;
  positionLabels: string[];
};

type MatchLiveDragPreviewState = {
  player: MatchLiveRosterPlayer;
  x: number;
  y: number;
};

type MatchLiveDragInteractions = {
  benchDropRef: RefObject<View | null>;
  courtDropRef: RefObject<View | null>;
  draggingPlayerId: string | null;
  onBenchLayout: () => void;
  onCourtLayout: () => void;
  onPlayerDragEnd: (playerId: string, screenPoint: CourtPoint) => void;
  onPlayerDragMove: (playerId: string, screenPoint: CourtPoint) => void;
  onPlayerDragStart: (playerId: string, screenPoint: CourtPoint) => void;
  onPlayerPress: (playerId: string, anchorPoint: CourtPoint) => void;
};

type MatchLivePlayerActionMenuLevel = 'root' | 'attack';

type MatchLivePlayerActionMenuState = {
  anchorPoint: CourtPoint;
  level: MatchLivePlayerActionMenuLevel;
  playerId: string;
};

type MatchLivePlayerActionId =
  | 'attack'
  | 'defense'
  | 'substitution'
  | 'shot'
  | 'dribble'
  | 'foul'
  | 'pass';

type MatchLivePlayerActionItem = {
  icon: MatchEventIconName;
  id: MatchLivePlayerActionId;
  label: string;
};

const APP_DIAGONAL_ANGLE = 9;
const LIVE_SCORE_BOTTOM_BACKGROUND = '#3A3A3A';
const LIVE_SCORE_DIAGONAL_WIDTH = 14;
const LIVE_SCORE_CELL_DIRECTION = 'in' as const;
const MATCH_LIVE_HORIZONTAL_COURT_ASPECT_RATIO = 641 / 276.6;
const MATCH_LIVE_VERTICAL_COURT_ASPECT_RATIO = 376.48 / 422.1;
const webDragLockStyle = {
  overscrollBehavior: 'contain',
  touchAction: 'none',
  userSelect: 'none',
  WebkitUserSelect: 'none',
} as unknown as ViewStyle;

type HydratedLivePlayer = {
  avatarUrl: string | null;
  displayName: string;
  jerseyNumber: number | null;
  memberId: string;
  positionLabels: string[];
};

type LivePlayerHydrationRow = {
  avatar_url: string | null;
  default_jersey_number: number | null;
  display_name: string | null;
  general_position_labels: string[] | null;
  position_labels: string[] | null;
  team_member_id: string;
};

type LiveShortcutTeamMemberRow = {
  id: string;
  person_id: string;
};

type LiveShortcutPersonRow = {
  avatar_media_id: string | null;
  full_name: string | null;
  id: string;
  nickname: string | null;
};

type LiveShortcutUserRow = {
  avatar_url: string | null;
  display_name: string | null;
  person_id: string;
};

type LiveShortcutMediaRow = {
  id: string;
  public_url: string | null;
};

type LiveShortcutTeamPlayerRow = {
  id: string;
  player_id: string;
  team_member_id: string;
};

type LiveShortcutFrameAssignmentRow = {
  default_jersey_number: number | null;
  id: string;
  team_player_id: string;
};

type LiveShortcutFramePositionRow = {
  modality_position_id: string;
  team_squad_player_frame_assignment_id: string;
};

type LiveShortcutPlayerPositionRow = {
  modality_position_id: string;
  player_id: string;
};

type LiveShortcutModalityPositionRow = {
  code: string;
  id: string;
  sort_order: number;
};

type MatchLiveLayoutProps = {
  activeContextTab: MatchLiveContextTab;
  court: ReturnType<typeof resolveResponsiveCourtSize>;
  courtOrientation: CourtOrientation;
  courtTokenVisualSizing: CourtPlayerTokenVisualSizing;
  dragInteractions: MatchLiveDragInteractions;
  graphPeriodPhase: MatchLivePeriodPhase;
  hasSecondHalfContext: boolean;
  opponentCrestUrl: string | null;
  opponentName: string;
  onContextTabChange: (tab: MatchLiveContextTab) => void;
  onClockPress: () => void;
  onGraphPeriodChange: (periodPhase: MatchLivePeriodPhase) => void;
  onToggleCourtOrientation: () => void;
  momentumAreaPoints: DevMatchLiveMomentumAreaPoint[];
  momentumPoints: DevMatchLiveMomentumPoint[];
  operationPhase: MatchLiveOperationPhase | null;
  onPlayerActionSelect: (actionId: MatchLivePlayerActionId) => void;
  playerActionMenu: MatchLivePlayerActionMenuState | null;
  reserves: DevMatchLiveReservePlayer[];
  score: MatchLiveScoreState;
  sizing: MatchLiveSizing;
  starters: PerspectiveCourtPlayer[];
  team: TeamSummary;
  teamName: string;
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
};

export function TeamMatchLiveScreen({
  initialLineup = null,
  matchId = null,
  team,
  themeOverrides,
}: TeamMatchLiveScreenProps) {
  const theme = resolveTeamExperienceTheme({ overrides: themeOverrides, priority: 'team-overrides-app' });
  const layout = useResponsiveCourtLayout();
  const [activeContextTab, setActiveContextTab] = useState<MatchLiveContextTab>('momentum');
  const [activeGraphPeriodPhase, setActiveGraphPeriodPhase] = useState<MatchLivePeriodPhase>('FIRST_HALF');
  const [clockControlVisible, setClockControlVisible] = useState(false);
  const [confirmationCommand, setConfirmationCommand] = useState<MatchOperationCommand | null>(null);
  const [localClockSecond, setLocalClockSecond] = useState(0);
  const [operationPhaseOverride, setOperationPhaseOverride] = useState<MatchLiveOperationPhase | null>(null);
  const [operationCommandError, setOperationCommandError] = useState<string | null>(null);
  const [pendingOperationCommand, setPendingOperationCommand] = useState<MatchOperationCommand | null>(null);
  const [isSecondHalfStartModalVisible, setIsSecondHalfStartModalVisible] = useState(false);
  const [matchLineup, setMatchLineup] = useState<MatchLineup | null>(initialLineup);
  const [matchEvents, setMatchEvents] = useState<DevMatchLiveMatchEvent[]>([]);
  const [tabletCourtOrientationOverride, setTabletCourtOrientationOverride] = useState<CourtOrientation | null>(null);
  const [hydratedPlayersByMemberId, setHydratedPlayersByMemberId] = useState<Map<string, HydratedLivePlayer>>(new Map());
  const [liveCourtPlacements, setLiveCourtPlacements] = useState<Record<string, MatchLiveCourtPlacement>>({});
  const [dragPreview, setDragPreview] = useState<MatchLiveDragPreviewState | null>(null);
  const [draggingPlayerId, setDraggingPlayerId] = useState<string | null>(null);
  const [playerActionMenu, setPlayerActionMenu] = useState<MatchLivePlayerActionMenuState | null>(null);
  const benchDropRef = useRef<View | null>(null);
  const courtDropRef = useRef<View | null>(null);
  const benchBoundsRef = useRef<LayoutBounds | null>(null);
  const courtBoundsRef = useRef<LayoutBounds | null>(null);
  const courtOrientation: CourtOrientation = layout.isTabletLike
    ? tabletCourtOrientationOverride ?? 'horizontal'
    : layout.courtOrientation;
  const courtTokenSizing = useMemo(
    () => resolveResponsiveCourtTokenSizing({
      courtOrientation,
      deviceClass: layout.deviceClass,
      orientation: layout.orientation,
    }),
    [courtOrientation, layout.deviceClass, layout.orientation],
  );
  const sizing = useMemo(
    () => resolveMatchLiveSizing(layout.width, layout.height, layout.isLandscape, layout.isTabletLike, courtOrientation),
    [layout.width, layout.height, layout.isLandscape, layout.isTabletLike, courtOrientation],
  );
  const courtTokenVisualSizing = useMemo(
    () => resolveMatchLiveCourtTokenVisualSizing(courtTokenSizing, sizing.layoutMode, courtOrientation),
    [courtTokenSizing, sizing.layoutMode, courtOrientation],
  );
  const courtAvailableWidth = Math.max(220, sizing.courtPanelWidth - sizing.courtPaddingHorizontal * 2);
  const court = useMemo(
    () => resolveResponsiveCourtSize({
      availableHeight: sizing.courtSectionHeight,
      availableWidth: courtAvailableWidth,
      minHeight: 180,
      minWidth: 220,
      orientation: courtOrientation,
    }),
    [courtAvailableWidth, courtOrientation, sizing.courtSectionHeight],
  );
  const activeLineup = matchId && matchLineup?.match.id === matchId ? matchLineup : null;
  const operationPhase = operationPhaseOverride ?? normalizeMatchOperationPhase(activeLineup?.match.operation_phase ?? null);
  const currentPeriodPhase = resolveCurrentMatchPeriodPhase(operationPhase, matchEvents);
  const hasSecondHalfContext = hasMatchSecondHalfContext(operationPhase, matchEvents);
  const graphPeriodPhase = hasSecondHalfContext ? activeGraphPeriodPhase : currentPeriodPhase;
  const graphEvents = useMemo(
    () => matchEvents.filter((event) => event.period_phase === graphPeriodPhase),
    [graphPeriodPhase, matchEvents],
  );
  const graphClockSecond = graphPeriodPhase === currentPeriodPhase
    ? localClockSecond
    : resolveMatchCurrentClockSecond(graphEvents);
  const teamName = team.name || DEV_MATCH_LIVE_SHORTCUT.teamNameFallback;
  const opponentName = activeLineup?.opponentSummary.name ?? (matchId ? 'Adversario' : DEV_MATCH_LIVE_SHORTCUT.opponent.shortName);
  const opponentCrestUrl = activeLineup?.opponentSummary.crestUrl ?? (matchId ? null : DEV_MATCH_LIVE_SHORTCUT.opponent.crestUrl);
  const score = activeLineup
    ? buildMatchLiveScoreState(activeLineup, matchEvents, operationPhase, localClockSecond)
    : matchId
      ? buildPendingMatchLiveScoreState(matchEvents, operationPhase, localClockSecond)
      : DEV_MATCH_LIVE_SHORTCUT.match;
  const sourceStarters = useMemo(
    () => {
      if (activeLineup) {
        return buildLiveCourtPlayersFromLineup(activeLineup.relatedPlayers);
      }

      return matchId ? [] : hydrateCourtPlayers(DEV_MATCH_LIVE_SHORTCUT.starters, hydratedPlayersByMemberId);
    },
    [activeLineup, hydratedPlayersByMemberId, matchId],
  );
  const sourceReserves = useMemo(
    () => {
      if (activeLineup) {
        return buildLiveReservePlayersFromLineup(activeLineup.relatedPlayers);
      }

      return matchId ? [] : hydrateReservePlayers(DEV_MATCH_LIVE_SHORTCUT.reserves, hydratedPlayersByMemberId);
    },
    [activeLineup, hydratedPlayersByMemberId, matchId],
  );
  const liveRosterPlayers = useMemo(
    () => buildMatchLiveRosterPlayers(sourceStarters, sourceReserves),
    [sourceReserves, sourceStarters],
  );
  const liveRosterPlayersById = useMemo(
    () => new Map(liveRosterPlayers.map((player) => [player.memberId, player])),
    [liveRosterPlayers],
  );
  const liveRosterSeedKey = useMemo(
    () => [
      ...sourceStarters.map((player) => `${player.id}:${player.courtX}:${player.courtY}:${player.isGoalkeeper ? 'G' : 'P'}`),
      ...sourceReserves.map((player) => player.memberId),
    ].join('|'),
    [sourceReserves, sourceStarters],
  );
  const starters = useMemo(
    () => buildMatchLiveCourtPlayers(liveRosterPlayers, liveCourtPlacements),
    [liveCourtPlacements, liveRosterPlayers],
  );
  const reserves = useMemo(
    () => buildMatchLiveReservePlayers(liveRosterPlayers, liveCourtPlacements),
    [liveCourtPlacements, liveRosterPlayers],
  );
  const momentumPoints = useMemo(
    () => {
      if (!matchId) {
        return DEV_MATCH_LIVE_SHORTCUT.timeline;
      }

      return buildDevMatchLiveMomentumPoints({
          currentClockSecond: graphClockSecond,
          events: graphEvents,
        });
    },
    [graphClockSecond, graphEvents, matchId],
  );
  const momentumAreaPoints = useMemo(
    () => {
      if (!matchId) {
        return DEV_MATCH_LIVE_SHORTCUT.momentumArea;
      }

      return buildDevMatchLiveMomentumArea({
        currentClockSecond: graphClockSecond,
        events: graphEvents,
      });
    },
    [graphClockSecond, graphEvents, matchId],
  );
  const summaryPlayerIndex = useMemo(
    () => buildMatchSummaryPlayerIndex(activeLineup?.relatedPlayers ?? []),
    [activeLineup?.relatedPlayers],
  );
  const firstHalfSummary = useMemo(
    () => buildMatchPeriodSummary(matchEvents, 'FIRST_HALF', summaryPlayerIndex),
    [matchEvents, summaryPlayerIndex],
  );
  const shouldShowHalftimeSummary = operationPhase === 'HALFTIME' && !isSecondHalfStartModalVisible;
  useEffect(() => {
    if (matchId) {
      return;
    }

    const memberIds = uniqueValues([
      ...DEV_MATCH_LIVE_SHORTCUT.starters.map((player) => player.id),
      ...DEV_MATCH_LIVE_SHORTCUT.reserves.map((player) => player.memberId),
    ]);
    let isMounted = true;

    fetchLiveShortcutPlayers(memberIds)
      .then((players) => {
        if (isMounted) {
          setHydratedPlayersByMemberId(new Map(players.map((player) => [player.memberId, player])));
        }
      })
      .catch((error) => {
        console.warn('Could not hydrate live match shortcut players.', error);
      });

    return () => {
      isMounted = false;
    };
  }, [matchId]);

  useEffect(() => {
    setOperationPhaseOverride(normalizeMatchOperationPhase(activeLineup?.match.operation_phase ?? null));
  }, [activeLineup?.match.operation_phase]);

  useEffect(() => {
    const nextPeriodPhase = resolveCurrentMatchPeriodPhase(operationPhase, matchEvents);

    if (!hasMatchSecondHalfContext(operationPhase, matchEvents)) {
      setActiveGraphPeriodPhase(nextPeriodPhase);
      return;
    }

    if (nextPeriodPhase === 'SECOND_HALF') {
      setActiveGraphPeriodPhase('SECOND_HALF');
    }
  }, [matchEvents, operationPhase]);

  useEffect(() => {
    setLocalClockSecond(resolveMatchCurrentClockSecond(matchEvents.filter((event) => event.period_phase === currentPeriodPhase)));
  }, [currentPeriodPhase, matchEvents]);

  useEffect(() => {
    if (operationPhase !== 'FIRST_HALF_LIVE' && operationPhase !== 'SECOND_HALF_LIVE') {
      return;
    }

    const intervalId = setInterval(() => {
      setLocalClockSecond((current) => current + 1);
    }, 1000);

    return () => clearInterval(intervalId);
  }, [operationPhase]);

  useEffect(() => {
    if (operationPhase !== 'HALFTIME') {
      setIsSecondHalfStartModalVisible(false);
    }
  }, [operationPhase]);

  useEffect(() => {
    if (!matchId) {
      setMatchLineup(null);
      return;
    }

    if (initialLineup?.match.id === matchId) {
      setMatchLineup(initialLineup);
      return;
    }

    let isMounted = true;

    fetchMatchLineup(matchId)
      .then((lineup) => {
        if (isMounted) {
          setMatchLineup(lineup);
        }
      })
      .catch((error) => {
        console.warn('Could not hydrate live match lineup.', error);
      });

    return () => {
      isMounted = false;
    };
  }, [initialLineup, matchId]);

  useEffect(() => {
    if (!matchId) {
      setMatchEvents(sanitizeMatchLiveEvents(DEV_MATCH_LIVE_EVENTS));
      return;
    }

    let isMounted = true;

    fetchMatchLiveEvents(matchId)
      .then(async (payload) => {
        if (isMounted) {
          if (__DEV__ && payload.events.length === 0) {
            const seededPayload = await seedMatchLiveEvents(matchId, {
              events: DEV_MATCH_LIVE_EVENTS,
              opponentPlayers: DEV_MATCH_LIVE_OPPONENT_PLAYERS.map((player) => ({
                displayName: player.display_name,
                id: player.id,
                shirtNumber: player.shirt_number,
              })),
            });

            if (isMounted) {
              setMatchEvents(sanitizeMatchLiveEvents(seededPayload.events));
            }

            return;
          }

          setMatchEvents(sanitizeMatchLiveEvents(payload.events));
        }
      })
      .catch((error) => {
        console.warn('Could not hydrate live match events.', error);
        if (isMounted) {
          setMatchEvents([]);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [matchId]);

  useEffect(() => {
    setLiveCourtPlacements(buildInitialMatchLiveCourtPlacements(sourceStarters));
  }, [liveRosterSeedKey, sourceStarters]);

  const toggleTabletCourtOrientation = useCallback(() => {
    setTabletCourtOrientationOverride((current) => {
      const activeOrientation = current ?? courtOrientation;

      return activeOrientation === 'horizontal' ? 'vertical' : 'horizontal';
    });
  }, [courtOrientation]);

  const measureBenchBounds = useCallback(() => {
    measureBounds(benchDropRef, (bounds) => {
      benchBoundsRef.current = bounds;
    });
  }, []);

  const measureCourtBounds = useCallback(() => {
    measureBounds(courtDropRef, (bounds) => {
      courtBoundsRef.current = bounds;
    });
  }, []);

  const handlePlayerDragStart = useCallback((playerId: string, screenPoint: CourtPoint) => {
    const player = liveRosterPlayersById.get(playerId);

    if (!player) {
      return;
    }

    setPlayerActionMenu(null);
    setDragPreview({ player, x: screenPoint.x, y: screenPoint.y });
    setDraggingPlayerId(playerId);
  }, [liveRosterPlayersById]);

  const handlePlayerPress = useCallback((playerId: string, anchorPoint: CourtPoint) => {
    if (!liveCourtPlacements[playerId]) {
      return;
    }

    setPlayerActionMenu((currentMenu) => {
      if (currentMenu?.playerId === playerId && currentMenu.level === 'root') {
        return null;
      }

      return {
        anchorPoint,
        level: 'root',
        playerId,
      };
    });
  }, [liveCourtPlacements]);

  const handlePlayerActionSelect = useCallback((actionId: MatchLivePlayerActionId) => {
    if (actionId === 'attack') {
      setPlayerActionMenu((currentMenu) => currentMenu ? { ...currentMenu, level: 'attack' } : currentMenu);
      return;
    }

    setPlayerActionMenu(null);
  }, []);

  const handlePlayerDragMove = useCallback((playerId: string, screenPoint: CourtPoint) => {
    const player = liveRosterPlayersById.get(playerId);

    if (!player) {
      return;
    }

    setDragPreview({ player, x: screenPoint.x, y: screenPoint.y });
    setDraggingPlayerId(playerId);
  }, [liveRosterPlayersById]);

  const handlePlayerDragEnd = useCallback((playerId: string, screenPoint: CourtPoint) => {
    const courtPoint = courtBoundsRef.current
      ? screenPointToCourtPoint({
          courtBounds: courtBoundsRef.current,
          orientation: courtOrientation,
          screenPoint,
          tokenSize: courtTokenVisualSizing.tokenSize,
        })
      : null;

    setDragPreview(null);
    setDraggingPlayerId(null);

    if (courtPoint) {
      setLiveCourtPlacements((current) => ({
        ...current,
        [playerId]: {
          courtX: courtPoint.x,
          courtY: courtPoint.y,
          quadrant: getCourtQuadrant(courtPoint),
        },
      }));
      return;
    }

    if (isPointInsideBounds(screenPoint, benchBoundsRef.current)) {
      setLiveCourtPlacements((current) => {
        const next = { ...current };
        delete next[playerId];

        return next;
      });
    }
  }, [courtOrientation, courtTokenVisualSizing]);

  const dragInteractions = useMemo(
    () => ({
      benchDropRef,
      courtDropRef,
      draggingPlayerId,
      onBenchLayout: measureBenchBounds,
      onCourtLayout: measureCourtBounds,
      onPlayerDragEnd: handlePlayerDragEnd,
      onPlayerDragMove: handlePlayerDragMove,
      onPlayerDragStart: handlePlayerDragStart,
      onPlayerPress: handlePlayerPress,
    }),
    [
      draggingPlayerId,
      measureBenchBounds,
      measureCourtBounds,
      handlePlayerDragEnd,
      handlePlayerDragMove,
      handlePlayerDragStart,
      handlePlayerPress,
    ],
  );

  const layoutProps: MatchLiveLayoutProps = {
    activeContextTab,
    court,
    courtOrientation,
    courtTokenVisualSizing,
    dragInteractions,
    graphPeriodPhase,
    hasSecondHalfContext,
    momentumAreaPoints,
    momentumPoints,
    operationPhase,
    opponentCrestUrl,
    opponentName,
    onClockPress: () => setClockControlVisible(true),
    onContextTabChange: setActiveContextTab,
    onGraphPeriodChange: setActiveGraphPeriodPhase,
    onPlayerActionSelect: handlePlayerActionSelect,
    onToggleCourtOrientation: toggleTabletCourtOrientation,
    playerActionMenu,
    reserves,
    score,
    sizing,
    starters,
    team,
    teamName,
    theme,
  };

  async function refreshLiveMatchState() {
    if (!matchId) {
      return;
    }

    const [lineup, eventsPayload] = await Promise.all([
      fetchMatchLineup(matchId),
      fetchMatchLiveEvents(matchId),
    ]);

    setMatchLineup(lineup);
    setMatchEvents(eventsPayload.events);
  }

  async function runMatchOperationCommand(command: MatchOperationCommand) {
    if (!matchId || pendingOperationCommand) {
      return;
    }

    setOperationCommandError(null);
    setPendingOperationCommand(command);

    try {
      if (shouldApplyMatchOperationLocally(command, operationPhase)) {
        const localResult = applyLocalMatchOperationCommand({
          clockSecond: localClockSecond,
          command,
          events: matchEvents,
          matchId,
          operationPhase,
        });

        setMatchEvents(localResult.events);
        setLocalClockSecond(localResult.clockSecond);
        setOperationPhaseOverride(localResult.operationPhase);
        setActiveGraphPeriodPhase(resolveCurrentMatchPeriodPhase(localResult.operationPhase, localResult.events));
        setClockControlVisible(!shouldCloseClockControlAfterCommand(command));
        setConfirmationCommand(null);
        setIsSecondHalfStartModalVisible(false);
        return;
      }

      const result = await applyMatchOperationCommand(matchId, command, {
        clockSecond: localClockSecond,
      });

      setOperationPhaseOverride(normalizeMatchOperationPhase(result.match.operationPhase));
      await refreshLiveMatchState();
      setClockControlVisible(!shouldCloseClockControlAfterCommand(command));
      setConfirmationCommand(null);
      if (command === 'START_SECOND_HALF') {
        setIsSecondHalfStartModalVisible(false);
      }
    } catch (error) {
      console.warn('Could not apply match operation command.', error);
      setOperationCommandError('Não foi possível aplicar a ação. Verifique se a migration de operação foi aplicada.');
    } finally {
      setPendingOperationCommand(null);
    }
  }

  const startModalCommand = resolveStartModalCommand(operationPhase, isSecondHalfStartModalVisible);

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: theme.surfaceBase }} {...hookProps('team-match-live-screen')}>
      {shouldShowHalftimeSummary ? (
        <TeamMatchHalftimeSummaryScreen
          match={score}
          momentumAreaPoints={momentumAreaPoints}
          momentumPoints={momentumPoints}
          onContinue={() => setIsSecondHalfStartModalVisible(true)}
          opponentCrestUrl={opponentCrestUrl}
          opponentName={opponentName}
          summary={firstHalfSummary}
          teamCrestUrl={team.crest_url}
          teamName={teamName}
          theme={theme}
        />
      ) : sizing.layoutMode === 'phoneLandscape' ? (
        <PhoneLandscapeMatchLiveLayout {...layoutProps} />
      ) : sizing.layoutMode === 'tabletLandscape' ? (
        <TabletLandscapeMatchLiveLayout {...layoutProps} />
      ) : sizing.layoutMode === 'tabletPortrait' ? (
        <TabletPortraitMatchLiveLayout {...layoutProps} />
      ) : (
        <PhonePortraitMatchLiveLayout {...layoutProps} />
      )}
      {dragPreview ? (
        <MatchLiveDragPreview
          preview={dragPreview}
          sizing={courtTokenVisualSizing}
          theme={theme}
        />
      ) : null}
      <MatchStartPeriodModal
        command={startModalCommand}
        disabled={!matchId || Boolean(pendingOperationCommand)}
        match={score}
        onCancel={() => setIsSecondHalfStartModalVisible(false)}
        onConfirm={runMatchOperationCommand}
        opponentCrestUrl={opponentCrestUrl}
        opponentName={opponentName}
        teamCrestUrl={team.crest_url}
        teamName={teamName}
        theme={theme}
      />
      <MatchClockControlModal
        currentClockSecond={localClockSecond}
        disabled={!matchId || Boolean(pendingOperationCommand)}
        errorMessage={operationCommandError}
        onClose={() => setClockControlVisible(false)}
        onCommand={(command) => {
          if (command === 'FINISH_FIRST_HALF' || command === 'FINISH_MATCH') {
            setConfirmationCommand(command);
            return;
          }

          runMatchOperationCommand(command);
        }}
        operationPhase={operationPhase}
        pendingCommand={pendingOperationCommand}
        theme={theme}
        visible={clockControlVisible && !confirmationCommand}
      />
      <MatchOperationConfirmationModal
        command={confirmationCommand}
        disabled={!matchId || Boolean(pendingOperationCommand)}
        onCancel={() => setConfirmationCommand(null)}
        onConfirm={runMatchOperationCommand}
        theme={theme}
      />
    </SafeAreaView>
  );
}

function PhonePortraitMatchLiveLayout(props: MatchLiveLayoutProps) {
  return (
    <View className="flex-1 overflow-hidden" {...hookProps('team-match-live-layout-phonePortrait')}>
      <MatchLiveScoreStrip
        height={props.sizing.scoreStripHeight}
        onClockPress={props.onClockPress}
        opponentCrestUrl={props.opponentCrestUrl}
        opponentName={props.opponentName}
        teamCrestUrl={props.team.crest_url}
        teamName={props.teamName}
        match={props.score}
        theme={props.theme}
        width={props.sizing.screenWidth}
      />

      <MatchLiveCourtPanel
        court={props.court}
        courtOrientation={props.courtOrientation}
        courtTokenVisualSizing={props.courtTokenVisualSizing}
        dragInteractions={props.dragInteractions}
        justifyContent="flex-start"
        onPlayerActionSelect={props.onPlayerActionSelect}
        onToggleCourtOrientation={props.onToggleCourtOrientation}
        playerActionMenu={props.playerActionMenu}
        showCourtOrientationToggle={false}
        sizing={props.sizing}
        starters={props.starters}
        theme={props.theme}
      />

      <MatchLiveContextPanel
        activeTab={props.activeContextTab}
        cardGap={props.sizing.benchCardGap}
        cardHeight={props.sizing.benchCardHeight}
        cardWidth={props.sizing.benchCardWidth}
        dragInteractions={props.dragInteractions}
        graphPeriodPhase={props.graphPeriodPhase}
        hasSecondHalfContext={props.hasSecondHalfContext}
        height={props.sizing.momentumHeight}
        momentumAreaPoints={props.momentumAreaPoints}
        momentumPoints={props.momentumPoints}
        onGraphPeriodChange={props.onGraphPeriodChange}
        onTabChange={props.onContextTabChange}
        opponentName={props.opponentName}
        players={props.reserves}
        teamName={props.teamName}
        theme={props.theme}
      />
    </View>
  );
}

function TabletPortraitMatchLiveLayout(props: MatchLiveLayoutProps) {
  return (
    <View className="flex-1 overflow-hidden" {...hookProps('team-match-live-layout-tabletPortrait')}>
      <MatchLiveScoreStrip
        height={props.sizing.scoreStripHeight}
        onClockPress={props.onClockPress}
        opponentCrestUrl={props.opponentCrestUrl}
        opponentName={props.opponentName}
        teamCrestUrl={props.team.crest_url}
        teamName={props.teamName}
        match={props.score}
        theme={props.theme}
        width={props.sizing.screenWidth}
      />

      <MatchLiveCourtPanel
        court={props.court}
        courtOrientation={props.courtOrientation}
        courtTokenVisualSizing={props.courtTokenVisualSizing}
        dragInteractions={props.dragInteractions}
        justifyContent="flex-start"
        onPlayerActionSelect={props.onPlayerActionSelect}
        onToggleCourtOrientation={props.onToggleCourtOrientation}
        playerActionMenu={props.playerActionMenu}
        showCourtOrientationToggle
        sizing={props.sizing}
        starters={props.starters}
        theme={props.theme}
      />

      <MatchLiveContextPanel
        activeTab={props.activeContextTab}
        cardGap={props.sizing.benchCardGap}
        cardHeight={props.sizing.benchCardHeight}
        cardWidth={props.sizing.benchCardWidth}
        dragInteractions={props.dragInteractions}
        graphPeriodPhase={props.graphPeriodPhase}
        hasSecondHalfContext={props.hasSecondHalfContext}
        height={props.sizing.momentumHeight}
        momentumAreaPoints={props.momentumAreaPoints}
        momentumPoints={props.momentumPoints}
        onGraphPeriodChange={props.onGraphPeriodChange}
        onTabChange={props.onContextTabChange}
        opponentName={props.opponentName}
        players={props.reserves}
        teamName={props.teamName}
        theme={props.theme}
      />
    </View>
  );
}

function PhoneLandscapeMatchLiveLayout(props: MatchLiveLayoutProps) {
  return (
    <View className="flex-1 overflow-hidden" {...hookProps('team-match-live-layout-phoneLandscape')}>
      <PhoneLandscapeMatchLiveScoreStrip
        height={props.sizing.scoreStripHeight}
        onClockPress={props.onClockPress}
        opponentCrestUrl={props.opponentCrestUrl}
        opponentName={props.opponentName}
        teamCrestUrl={props.team.crest_url}
        teamName={props.teamName}
        match={props.score}
        theme={props.theme}
        width={props.sizing.screenWidth}
      />

      <View
        className="flex-row"
        style={{ gap: props.sizing.contentGap, height: props.sizing.contentHeight, paddingHorizontal: props.sizing.contentGap }}
        {...hookProps('team-match-live-layout-phoneLandscape-content')}
      >
        <View
          style={{ height: props.sizing.contentHeight, width: props.sizing.courtPanelWidth }}
          {...hookProps('team-match-live-phone-landscape-court-column')}
        >
          <MatchLiveCourtPanel
            court={props.court}
            courtOrientation={props.courtOrientation}
            courtTokenVisualSizing={props.courtTokenVisualSizing}
            dragInteractions={props.dragInteractions}
            justifyContent="center"
            onPlayerActionSelect={props.onPlayerActionSelect}
            onToggleCourtOrientation={props.onToggleCourtOrientation}
            playerActionMenu={props.playerActionMenu}
            showCourtOrientationToggle={false}
            sizing={props.sizing}
            starters={props.starters}
            theme={props.theme}
          />
        </View>

        <MatchLiveContextPanel
          activeTab={props.activeContextTab}
          cardGap={props.sizing.benchCardGap}
          cardHeight={props.sizing.benchCardHeight}
          cardWidth={props.sizing.benchCardWidth}
          dragInteractions={props.dragInteractions}
          graphPeriodPhase={props.graphPeriodPhase}
          hasSecondHalfContext={props.hasSecondHalfContext}
          height={props.sizing.momentumHeight}
          momentumAreaPoints={props.momentumAreaPoints}
          momentumPoints={props.momentumPoints}
          onGraphPeriodChange={props.onGraphPeriodChange}
          onTabChange={props.onContextTabChange}
          opponentName={props.opponentName}
          players={props.reserves}
          preferVerticalBenchScroll={props.sizing.layoutMode === 'phoneLandscape'}
          teamName={props.teamName}
          theme={props.theme}
          variant="compact"
          width={props.sizing.momentumWidth}
        />
      </View>
    </View>
  );
}

function TabletLandscapeMatchLiveLayout(props: MatchLiveLayoutProps) {
  return (
    <View className="flex-1 overflow-hidden" {...hookProps('team-match-live-layout-tabletLandscape')}>
      <MatchLiveScoreStrip
        height={props.sizing.scoreStripHeight}
        onClockPress={props.onClockPress}
        opponentCrestUrl={props.opponentCrestUrl}
        opponentName={props.opponentName}
        teamCrestUrl={props.team.crest_url}
        teamName={props.teamName}
        match={props.score}
        theme={props.theme}
        width={props.sizing.screenWidth}
      />

      <View
        className="flex-row"
        style={{ gap: props.sizing.contentGap, height: props.sizing.contentHeight, paddingHorizontal: props.sizing.contentGap }}
        {...hookProps('team-match-live-layout-tabletLandscape-content')}
      >
        <View
          style={{ height: props.sizing.contentHeight, width: props.sizing.courtPanelWidth }}
          {...hookProps('team-match-live-tablet-landscape-court-column')}
        >
          <MatchLiveCourtPanel
            court={props.court}
            courtOrientation={props.courtOrientation}
            courtTokenVisualSizing={props.courtTokenVisualSizing}
            dragInteractions={props.dragInteractions}
            justifyContent="center"
            onPlayerActionSelect={props.onPlayerActionSelect}
            onToggleCourtOrientation={props.onToggleCourtOrientation}
            playerActionMenu={props.playerActionMenu}
            showCourtOrientationToggle
            sizing={props.sizing}
            starters={props.starters}
            theme={props.theme}
          />
        </View>

        <MatchLiveContextPanel
          activeTab={props.activeContextTab}
          cardGap={props.sizing.benchCardGap}
          cardHeight={props.sizing.benchCardHeight}
          cardWidth={props.sizing.benchCardWidth}
          dragInteractions={props.dragInteractions}
          graphPeriodPhase={props.graphPeriodPhase}
          hasSecondHalfContext={props.hasSecondHalfContext}
          height={props.sizing.momentumHeight}
          momentumAreaPoints={props.momentumAreaPoints}
          momentumPoints={props.momentumPoints}
          onGraphPeriodChange={props.onGraphPeriodChange}
          onTabChange={props.onContextTabChange}
          opponentName={props.opponentName}
          players={props.reserves}
          teamName={props.teamName}
          theme={props.theme}
          variant="compact"
          width={props.sizing.momentumWidth}
        />
      </View>
    </View>
  );
}

const MatchLiveContextPanel = memo(MatchLiveContextPanelBase);

function MatchLiveContextPanelBase({
  activeTab,
  cardGap,
  cardHeight,
  cardWidth,
  dragInteractions,
  graphPeriodPhase,
  hasSecondHalfContext,
  height,
  momentumAreaPoints,
  momentumPoints,
  onGraphPeriodChange,
  onTabChange,
  opponentName,
  players,
  preferVerticalBenchScroll = false,
  teamName,
  theme,
  variant = 'default',
  width,
}: {
  activeTab: MatchLiveContextTab;
  cardGap: number;
  cardHeight: number;
  cardWidth: number;
  dragInteractions: MatchLiveDragInteractions;
  graphPeriodPhase: MatchLivePeriodPhase;
  hasSecondHalfContext: boolean;
  height: number;
  momentumAreaPoints: DevMatchLiveMomentumAreaPoint[];
  momentumPoints: DevMatchLiveMomentumPoint[];
  onGraphPeriodChange: (periodPhase: MatchLivePeriodPhase) => void;
  onTabChange: (tab: MatchLiveContextTab) => void;
  opponentName: string;
  players: DevMatchLiveReservePlayer[];
  preferVerticalBenchScroll?: boolean;
  teamName: string;
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
  variant?: 'default' | 'compact';
  width?: number;
}) {
  const isCompact = variant === 'compact';
  const panelPaddingVertical = isCompact ? 8 : 10;
  const tabBarHeight = isCompact ? 32 : 38;
  const contentHeight = Math.max(80, height - panelPaddingVertical * 2 - tabBarHeight);
  const tabs: Array<{ icon: IoniconName; label: string; value: MatchLiveContextTab }> = [
    { icon: 'analytics-outline', label: 'Ritmo do jogo', value: 'momentum' },
    { icon: 'people-outline', label: 'Banco', value: 'reserves' },
  ];

  return (
    <View
      className="px-3"
      style={{ height, paddingVertical: panelPaddingVertical, width }}
      {...hookProps('team-match-live-context-panel')}
    >
      <View className="flex-row items-end" style={{ height: tabBarHeight }} {...hookProps('team-match-live-context-tabs')}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.value;

          return (
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              className="min-w-[200px] flex-row items-center justify-center gap-1 border"
              key={tab.value}
              onPress={() => onTabChange(tab.value)}
              style={{
                backgroundColor: isActive ? theme.surfaceCard : theme.surfaceBase,
                borderBottomColor: isActive ? theme.surfaceCard : theme.borderDefault,
                borderColor: theme.borderDefault,
                borderTopLeftRadius: 8,
                borderTopRightRadius: 8,
                height: isActive ? tabBarHeight : tabBarHeight - 6,
                marginBottom: isActive ? -1 : 0,
              }}
              {...hookProps(`team-match-live-context-tab-${tab.value}`)}
            >
              <Ionicons color={isActive ? theme.accentPrimary : theme.textMuted} name={tab.icon} size={isCompact ? 14 : 17} />
              <Text
                className={`font-slab font-bold uppercase ${isCompact ? 'text-sm' : 'text-base'}`}
                style={{ color: isActive ? theme.accentPrimary : theme.textMuted }}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {activeTab === 'momentum' ? (
        <MatchMomentumTimelinePreview
          areaPoints={momentumAreaPoints}
          height={contentHeight}
          graphPeriodPhase={graphPeriodPhase}
          hasSecondHalfContext={hasSecondHalfContext}
          onGraphPeriodChange={onGraphPeriodChange}
          points={momentumPoints}
          opponentName={opponentName}
          teamName={teamName}
          theme={theme}
          variant={variant}
          connectedToTabs
        />
      ) : (
        <MatchLiveBenchPanel
          cardGap={cardGap}
          cardHeight={cardHeight}
          cardWidth={cardWidth}
          height={contentHeight}
          dragInteractions={dragInteractions}
          players={players}
          preferVerticalScroll={preferVerticalBenchScroll}
          theme={theme}
          connectedToTabs
        />
      )}
    </View>
  );
}

const MatchLiveCourtPanel = memo(MatchLiveCourtPanelBase);

function MatchLiveCourtPanelBase({
  children,
  court,
  courtOrientation,
  courtTokenVisualSizing,
  dragInteractions,
  justifyContent,
  onToggleCourtOrientation,
  onPlayerActionSelect,
  playerActionMenu,
  showCourtOrientationToggle,
  sizing,
  starters,
  theme,
}: {
  children?: ReactNode;
  court: ReturnType<typeof resolveResponsiveCourtSize>;
  courtOrientation: CourtOrientation;
  courtTokenVisualSizing: CourtPlayerTokenVisualSizing;
  dragInteractions: MatchLiveDragInteractions;
  justifyContent: 'center' | 'flex-start';
  onToggleCourtOrientation: () => void;
  onPlayerActionSelect: (actionId: MatchLivePlayerActionId) => void;
  playerActionMenu: MatchLivePlayerActionMenuState | null;
  showCourtOrientationToggle: boolean;
  sizing: MatchLiveSizing;
  starters: PerspectiveCourtPlayer[];
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
}) {
  return (
    <View
      className="relative items-center"
      style={{
        height: sizing.courtSectionHeight,
        justifyContent,
        paddingHorizontal: sizing.courtPaddingHorizontal,
        width: sizing.courtPanelWidth,
      }}
      {...hookProps('team-match-live-container-court')}
    >
      {showCourtOrientationToggle ? (
        <Pressable
          accessibilityLabel="Alternar orientação da quadra"
          accessibilityRole="button"
          className="absolute right-4 top-4 z-20 h-[42px] w-[42px] items-center justify-center rounded-lg border"
          onPress={onToggleCourtOrientation}
          style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
          {...hookProps('team-match-live-tablet-button-toggle-court-orientation')}
        >
          <Ionicons
            color={theme.accentPrimary}
            name={courtOrientation === 'horizontal' ? 'phone-portrait-outline' : 'phone-landscape-outline'}
            size={22}
          />
        </Pressable>
      ) : null}
      <View
        ref={dragInteractions.courtDropRef}
        onLayout={dragInteractions.onCourtLayout}
        style={{ height: court.height, width: court.width }}
        {...hookProps('team-match-live-court-frame')}
      >
        <PerspectiveCourt
          badgeFontSize={courtTokenVisualSizing.badgeFontSize}
          badgeSize={courtTokenVisualSizing.badgeSize}
          courtColors={resolveCourtArtworkColors()}
          hiddenPlayerId={dragInteractions.draggingPlayerId}
          hookId="team-match-live-court"
          onPlayerDragEnd={dragInteractions.onPlayerDragEnd}
          onPlayerDragMove={dragInteractions.onPlayerDragMove}
          onPlayerDragStart={dragInteractions.onPlayerDragStart}
          onPlayerPress={dragInteractions.onPlayerPress}
          orientation={courtOrientation}
          players={starters}
          style={{ height: '100%', width: '100%' }}
          theme={theme}
          tokenSize={courtTokenVisualSizing.tokenSize}
        />
        {playerActionMenu ? (
          <MatchLivePlayerActionRadialMenu
            anchorPoint={playerActionMenu.anchorPoint}
            level={playerActionMenu.level}
            onSelectAction={onPlayerActionSelect}
            theme={theme}
            tokenSize={courtTokenVisualSizing.tokenSize}
          />
        ) : null}
      </View>
      {children}
    </View>
  );
}

const MATCH_LIVE_ROOT_PLAYER_ACTIONS: MatchLivePlayerActionItem[] = [
  { icon: 'attack', id: 'attack', label: 'Ataque' },
  { icon: 'defense', id: 'defense', label: 'Defesa' },
  { icon: 'substitution', id: 'substitution', label: 'Substituição' },
];

const MATCH_LIVE_ATTACK_PLAYER_ACTIONS: MatchLivePlayerActionItem[] = [
  { icon: 'shot', id: 'shot', label: 'Chute' },
  { icon: 'dribble', id: 'dribble', label: 'Drible' },
  { icon: 'foul', id: 'foul', label: 'Falta' },
  { icon: 'pass', id: 'pass', label: 'Passe' },
];

function MatchLivePlayerActionRadialMenu({
  anchorPoint,
  level,
  onSelectAction,
  theme,
  tokenSize,
}: {
  anchorPoint: CourtPoint;
  level: MatchLivePlayerActionMenuLevel;
  onSelectAction: (actionId: MatchLivePlayerActionId) => void;
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
  tokenSize: number;
}) {
  const actions = level === 'attack' ? MATCH_LIVE_ATTACK_PLAYER_ACTIONS : MATCH_LIVE_ROOT_PLAYER_ACTIONS;
  const menuItemSize = Math.round(Math.max(36, Math.min(56, tokenSize * 0.72)));
  const iconSize = Math.round(menuItemSize * 0.7);
  const minimumClearance = Math.max(10, tokenSize * 0.18);
  const radius = Math.round(tokenSize / 2 + menuItemSize / 2 + minimumClearance);
  const horizontalDirection = anchorPoint.x > 64 ? -1 : 1;
  const verticalDirection = anchorPoint.y > 70 ? -1 : 1;
  const offsets = resolveMatchLivePlayerActionOffsets(actions.length, radius, horizontalDirection, verticalDirection);

  return (
    <View pointerEvents="box-none" className="absolute inset-0 z-40" {...hookProps('team-match-live-player-action-menu')}>
      {actions.map((action, index) => {
        const offset = offsets[index];

        return (
          <Pressable
            accessibilityLabel={action.label}
            accessibilityRole="button"
            className="absolute items-center justify-center rounded-full border"
            key={`${level}-${action.id}`}
            onPress={() => onSelectAction(action.id)}
            style={{
              backgroundColor: theme.surfaceBase,
              borderColor: theme.accentPrimary,
              borderWidth: 2,
              height: menuItemSize,
              left: `${anchorPoint.x}%`,
              marginLeft: offset.x - menuItemSize / 2,
              marginTop: offset.y - menuItemSize / 2,
              top: `${anchorPoint.y}%`,
              width: menuItemSize,
            }}
            {...hookProps(`team-match-live-player-action-${action.id}`)}
          >
            <MatchEventIcon
              backgroundColor={theme.surfaceBase}
              color={theme.accentPrimary}
              name={action.icon}
              size={iconSize}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

function resolveMatchLivePlayerActionOffsets(
  actionCount: number,
  radius: number,
  horizontalDirection: 1 | -1,
  verticalDirection: 1 | -1,
) {
  const rootAngles = verticalDirection > 0 ? [-60, 0, 60] : [60, 0, -60];
  const attackAngles = verticalDirection > 0 ? [-72, -24, 24, 72] : [72, 24, -24, -72];
  const angles = actionCount === 4 ? attackAngles : rootAngles;

  return angles.map((angle) => {
    const radians = (angle * Math.PI) / 180;

    return {
      x: Math.cos(radians) * radius * horizontalDirection,
      y: Math.sin(radians) * radius,
    };
  });
}

function PhoneLandscapeMatchLiveScoreStrip({
  height,
  match,
  onClockPress,
  opponentCrestUrl,
  opponentName,
  teamCrestUrl,
  teamName,
  theme,
  width,
}: {
  height: number;
  match: MatchLiveScoreState;
  onClockPress: () => void;
  opponentCrestUrl: string | null;
  opponentName: string;
  teamCrestUrl?: string | null;
  teamName: string;
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
  width: number;
}) {
  const scale = Math.min(1, Math.max(0.78, width / 430));
  const segmentHeight = height;
  const crestSize = Math.max(48, Math.min(52, height - 24));
  const foulWidth = Math.round(48 * scale);
  const scoreWidth = Math.round(54 * scale);
  const centerWidth = Math.round(86 * scale);

  return (
    <View
      className="flex-row items-center border-b px-1"
      style={{ height, backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
      {...hookProps('team-match-live-phone-landscape-score-strip')}
    >
      <View
        className="min-w-0 flex-1 items-end justify-center px-1"
        {...hookProps('team-match-live-phone-landscape-score-home-name')}
      >
        <Text className="font-slab text-xl font-bold uppercase leading-5" adjustsFontSizeToFit minimumFontScale={0.72} numberOfLines={1} style={{ color: theme.accentPrimary }}>
          {formatScoreHeaderTeamName(teamName)}
        </Text>
      </View>

      <ScoreCrestCell crestSize={crestSize} crestUrl={teamCrestUrl} side="left" theme={theme} />

      <ScoreSkewSegment
        bodyWidth={foulWidth}
        height={segmentHeight}
        hookId="team-match-live-phone-landscape-score-home-fouls"
        label="FALTAS"
        leftSkew="9deg"
        overlapPrevious={false}
        rightSkew="9deg"
        theme={theme}
        value={String(match.homeFouls)}
        valueClassName="text-2xl"
        className="ml-[-5px]"
      />
      <ScoreSkewSegment
        bodyWidth={scoreWidth}
        height={segmentHeight}
        hookId="team-match-live-phone-landscape-score-home-score"
        leftSkew="9deg"
        overlapPrevious
        rightSkew="9deg"
        theme={theme}
        value={String(match.homeScore)}
        valueClassName="text-[40px] leading-[40px]"
      />
      <Pressable
        accessibilityRole="button"
        className="ml-[-5px] flex-row"
        onPress={onClockPress}
        {...hookProps('team-match-live-phone-landscape-score-clock-period-container')}
      >
        <View className="w-[8px] overflow-hidden" style={{ height: segmentHeight }} {...hookProps('team-match-live-phone-landscape-score-clock-period-left-edge-container')}>
          <View
            className="ml-[4px] w-[15px]"
            style={{
              backgroundColor: theme.accentPrimary,
              height: segmentHeight,
              transform: [{ skewX: '9deg' }],
            }}
            {...hookProps('team-match-live-phone-landscape-score-clock-period-left-edge')}
          />
        </View>
        <View
          className="items-center justify-center"
          style={{ backgroundColor: theme.accentPrimary, height: segmentHeight, minWidth: Math.max(0, centerWidth - 16) }}
          {...hookProps('team-match-live-phone-landscape-score-clock-period-body')}
        >
          <Text
            adjustsFontSizeToFit
            className="font-slab text-center text-3xl font-bold uppercase "
            minimumFontScale={0.72}
            numberOfLines={1}
            style={{ color: theme.accentOnPrimary }}
            {...hookProps('team-match-live-phone-landscape-score-clock-period-clock')}
          >
            {match.clockLabel}
          </Text>
          <Text
            adjustsFontSizeToFit
            className="relative text-center font-slab text-sm font-bold uppercase "
            minimumFontScale={0.72}
            numberOfLines={1}
            style={{ color: theme.accentOnPrimary }}
            {...hookProps('team-match-live-phone-landscape-score-clock-period-label')}
          >
            {match.periodLabel}
          </Text>
        </View>
        <View className="w-[8px] overflow-hidden" style={{ height: segmentHeight }} {...hookProps('team-match-live-phone-landscape-score-clock-period-right-edge-container')}>
          <View
            className="ml-[-11px] w-[15px]"
            style={{
              backgroundColor: theme.accentPrimary,
              height: segmentHeight,
              transform: [{ skewX: '-9deg' }],
            }}
            {...hookProps('team-match-live-phone-landscape-score-clock-period-right-edge')}
          />
        </View>
      </Pressable>

      <ScoreSkewSegment
        bodyWidth={scoreWidth}
        height={segmentHeight}
        hookId="team-match-live-phone-landscape-score-away-score"
        leftSkew="-9deg"
        overlapPrevious
        rightSkew="-9deg"
        theme={theme}
        value={String(match.awayScore)}
        valueClassName="text-[40px] leading-[40px]"
      />
      <ScoreSkewSegment
        bodyWidth={foulWidth}
        height={segmentHeight}
        hookId="team-match-live-phone-landscape-score-away-fouls"
        label="FALTAS"
        leftSkew="-9deg"
        overlapPrevious
        rightSkew="-9deg"
        theme={theme}
        value={String(match.awayFouls)}
        valueClassName="text-2xl"
        className="mr-[-5px]"
      />

      <ScoreCrestCell crestSize={crestSize} crestUrl={opponentCrestUrl} side="right" theme={theme} />

      <View
        className="min-w-0 flex-1 items-start justify-center px-1"
        {...hookProps('team-match-live-phone-landscape-score-away-name')}
      >
        <Text className="font-slab text-xl font-bold uppercase leading-5" adjustsFontSizeToFit minimumFontScale={0.72} numberOfLines={1} style={{ color: theme.accentPrimary }}>
          {formatScoreHeaderTeamName(opponentName)}
        </Text>
      </View>
    </View>
  );
}

function MatchLiveScoreStrip({
  height,
  match,
  onClockPress,
  opponentCrestUrl,
  opponentName,
  teamCrestUrl,
  teamName,
  theme,
  width,
}: {
  height: number;
  match: MatchLiveScoreState;
  onClockPress: () => void;
  opponentCrestUrl: string | null;
  opponentName: string;
  teamCrestUrl?: string | null;
  teamName: string;
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
  width: number;
}) {
  const topHeight = Math.round(height * 0.58);
  const bottomHeight = height - topHeight;
  const maxScale = width >= 600 ? 1.16 : 1;
  const scale = Math.min(maxScale, Math.max(0.78, width / 430));
  const crestMaxSize = width >= 600 ? topHeight - 4 : 66;
  const crestSize = Math.max(40, Math.min(crestMaxSize, topHeight));
  const foulWidth = Math.round(56 * scale);
  const scoreWidth = Math.round(65 * scale);
  const periodWidth = Math.round(79 * scale);
  const topClockWidth = Math.round(76 * scale);

  return (
    <View style={{ height, backgroundColor: theme.surfaceBase }} {...hookProps('team-match-live-score-strip')}>
      <View
        className="flex-row items-stretch border-b"
        style={{ borderColor: theme.borderDefault, height: topHeight, backgroundColor: theme.surfaceCard }}
        {...hookProps('team-match-live-score-strip-top')}
      >
        <ScoreTeamName label={formatScoreHeaderTeamName(teamName)} side="left" theme={theme} />
        <ScoreCrestCell crestSize={crestSize} crestUrl={teamCrestUrl} side="left" theme={theme} />
        <Pressable
          accessibilityRole="button"
          className="items-center justify-center px-1"
          onPress={onClockPress}
          style={{ width: topClockWidth }}
          {...hookProps('team-match-live-score-clock')}
        >
          <Text className="font-slab text-4xl font-bold uppercase leading-8" style={{ color: theme.accentPrimary }}>
            {match.clockLabel}
          </Text>
        </Pressable>
        <ScoreCrestCell crestSize={crestSize} crestUrl={opponentCrestUrl} side="right" theme={theme} />
        <ScoreTeamName label={formatScoreHeaderTeamName(opponentName)} side="right" theme={theme} />
      </View>

      <View
        className="items-center"
        style={{ backgroundColor: theme.borderDefault }}
        {...hookProps('team-match-live-score-strip-bottom')}
      >
        <ScoreBottomStrip
          awayFouls={match.awayFouls}
          awayScore={match.awayScore}
          foulWidth={foulWidth}
          height={bottomHeight}
          homeFouls={match.homeFouls}
          homeScore={match.homeScore}
          periodLabel={match.periodLabel}
          periodWidth={periodWidth}
          scoreWidth={scoreWidth}
          theme={theme}
        />
      </View>
    </View>
  );
}

function ScoreTeamName({
  label,
  side,
  theme,
}: {
  label: string;
  side: 'left' | 'right';
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
}) {
  return (
    <View className={`min-w-0 flex-[1.35] ${side === 'left' ? 'items-end' : side === 'right' ? 'items-start' : 'items-center'} justify-center px-1`} {...hookProps(`team-match-live-score-${side}-team-name`)}>
      <Text className="font-slab text-2xl font-bold uppercase leading-7" adjustsFontSizeToFit minimumFontScale={0.72} numberOfLines={1} style={{ color: theme.accentPrimary }}>
        {label}
      </Text>
    </View>
  );
}

function ScoreCrestCell({
  crestSize,
  crestUrl,
  side,
  theme,
}: {
  crestSize: number;
  crestUrl?: string | null;
  side: 'left' | 'right';
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
}) {
  return (
    <View className="items-center justify-center" style={{ width: Math.round(crestSize * 1.08) }} {...hookProps(`team-match-live-score-${side}-crest-cell`)}>
      <AngledImage
        backgroundColor="#FFFFFF"
        fallback={<Ionicons color={theme.accentPrimary} name="shield-outline" size={24} />}
        height={crestSize}
        imageStyle={{ height: '100%', width: '100%' }}
        imageUri={crestUrl}
        leftBorderColor={theme.accentPrimary}
        leftBorderWidth={2}
        resizeMode="contain"
        rightBorderColor={theme.accentPrimary}
        rightBorderWidth={2}
        skewDeg={9}
        testID={`team-match-live-score-${side}-crest`}
        tiltDirection={side === 'left' ? 'left' : 'right'}
        width={Math.round(crestSize * 0.86)}
      />
    </View>
  );
}

/*
 * Placar ao vivo - faixa inferior:
 * - ScoreBottomStrip somente define a ordem e a largura das cinco celulas.
 * - ScoreDiagonalCell usa um corpo reto e ate dois DiagonalBand, um por lado.
 * - leftInclined/rightInclined indicam quais lados da celula recebem corte.
 * - O angulo padrao do app fica em APP_DIAGONAL_ANGLE.
 * - Ajustes finos de espessura/cor da diagonal ficam nas constantes LIVE_SCORE_*.
 */
function ScoreBottomStrip({
  awayFouls,
  awayScore,
  foulWidth,
  height,
  homeFouls,
  homeScore,
  periodLabel,
  periodWidth,
  scoreWidth,
  theme,
}: {
  awayFouls: number;
  awayScore: number;
  foulWidth: number;
  height: number;
  homeFouls: number;
  homeScore: number;
  periodLabel: string;
  periodWidth: number;
  scoreWidth: number;
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
}) {
  const totalWidth = foulWidth * 2 + scoreWidth * 2 + periodWidth;
  const segmentHeight = Math.min(40, height);
  const scoreSegments = [
    {
      bodyWidth: foulWidth,
      hookId: 'team-match-live-score-home-fouls',
      label: 'FALTAS',
      leftSkew: '9deg',
      rightSkew: '9deg',
      value: String(homeFouls),
      valueClassName: 'text-2xl leading-4',
    },
    {
      bodyWidth: scoreWidth,
      hookId: 'team-match-live-score-home-score',
      leftSkew: '9deg',
      rightSkew: '9deg',
      value: String(homeScore),
      valueClassName: 'text-[45px] leading-[45px]',
    },
    {
      bodyWidth: periodWidth,
      hookId: 'team-match-live-score-period',
      leftSkew: '9deg',
      rightSkew: '-9deg',
      value: periodLabel,
      valueClassName: 'text-lg leading-9',
    },
    {
      bodyWidth: scoreWidth,
      hookId: 'team-match-live-score-away-score',
      leftSkew: '-9deg',
      rightSkew: '-9deg',
      value: String(awayScore),
      valueClassName: 'text-[45px] leading-[45px]',
    },
    {
      bodyWidth: foulWidth,
      hookId: 'team-match-live-score-away-fouls',
      label: 'FALTAS',
      leftSkew: '-9deg',
      rightSkew: '-9deg',
      value: String(awayFouls),
      valueClassName: 'text-2xl leading-4',
    },
  ];

  return (
    <View className="h-full flex-row items-stretch justify-center" style={{ width: totalWidth }} {...hookProps('team-match-live-score-bottom-strip')}>
      {scoreSegments.map((segment, index) => (
        <ScoreSkewSegment
          bodyWidth={segment.bodyWidth}
          height={segmentHeight}
          hookId={segment.hookId}
          key={segment.hookId}
          label={segment.label}
          leftSkew={segment.leftSkew}
          overlapPrevious={index > 0}
          rightSkew={segment.rightSkew}
          theme={theme}
          value={segment.value}
          valueClassName={segment.valueClassName}
        />
      ))}
    </View>
  );
}

function ScoreSkewSegment({
  bodyWidth,
  className,
  height,
  hookId,
  label,
  leftSkew,
  overlapPrevious,
  rightSkew,
  theme,
  value,
  valueClassName,
}: {
  bodyWidth: number;
  className?: string;
  height: number;
  hookId: string;
  label?: string;
  leftSkew: string;
  overlapPrevious: boolean;
  rightSkew: string;
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
  value: string;
  valueClassName: string;
}) {
  return (
    <View className={`flex-row ${overlapPrevious ? 'ml-[-5px]' : ''} ${className ?? ''}`} {...hookProps(`${hookId}-container`)}>
      <View className="w-[8px] overflow-hidden" style={{ height }} {...hookProps(`${hookId}-left-edge-container`)}>
        <View
          className="ml-[4px] w-[15px]"
          style={{
            backgroundColor: theme.accentPrimary,
            height,
            transform: [{ skewX: leftSkew }],
          }}
          {...hookProps(`${hookId}-left-edge`)}
        />
      </View>
      <View
        className="items-center justify-center"
        style={{ backgroundColor: theme.accentPrimary, height, minWidth: Math.max(0, bodyWidth - 16) }}
        {...hookProps(`${hookId}-body`)}
      >
        <Text
          adjustsFontSizeToFit
          className={`font-slab text-center font-bold uppercase ${valueClassName}`}
          minimumFontScale={0.72}
          numberOfLines={1}
          style={{ color: theme.accentOnPrimary }}
          {...hookProps(`${hookId}-value`)}
        >
          {value}
        </Text>
        {label ? (
          <Text
            adjustsFontSizeToFit
            className="relative text-center font-slab text-base font-bold uppercase"
            minimumFontScale={0.72}
            numberOfLines={1}
            style={{ color: theme.accentOnPrimary }}
            {...hookProps(`${hookId}-label`)}
          >
            {label}
          </Text>
        ) : null}
      </View>
      <View className="w-[8px] overflow-hidden" style={{ height }} {...hookProps(`${hookId}-right-edge-container`)}>
        <View
          className="ml-[-11px] w-[15px]"
          style={{
            backgroundColor: theme.accentPrimary,
            height,
            transform: [{ skewX: rightSkew }],
          }}
          {...hookProps(`${hookId}-right-edge`)}
        />
      </View>
    </View>
  );
}

function ScoreDiagonalCell({
  children,
  height,
  hookId,
  leftInclined = false,
  rightInclined = false,
  theme,
  width,
}: {
  children: ReactNode;
  height: number;
  hookId: string;
  leftInclined?: boolean;
  rightInclined?: boolean;
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
  width: number;
}) {
  return (
    <View
      className="relative h-full items-center justify-center overflow-hidden"
      style={{ backgroundColor: theme.accentPrimary, width }}
      {...hookProps(hookId)}
    >
      {leftInclined ? (
        <DiagonalBand
          bodyColor={theme.accentPrimary}
          cutColor={LIVE_SCORE_BOTTOM_BACKGROUND}
          diagonalWidth={LIVE_SCORE_DIAGONAL_WIDTH}
          edgeColor={theme.accentPrimary}
          height={height}
          hookId={`${hookId}-left-background`}
          leftAngle={APP_DIAGONAL_ANGLE}
          leftDirection={LIVE_SCORE_CELL_DIRECTION}
          leftInclined
          style={{ bottom: 0, left: 0, position: 'absolute', top: 0 }}
        />
      ) : null}
      {rightInclined ? (
        <DiagonalBand
          bodyColor={theme.accentPrimary}
          cutColor={LIVE_SCORE_BOTTOM_BACKGROUND}
          diagonalWidth={LIVE_SCORE_DIAGONAL_WIDTH}
          edgeColor={theme.accentPrimary}
          height={height}
          hookId={`${hookId}-right-background`}
          rightAngle={APP_DIAGONAL_ANGLE}
          rightDirection={LIVE_SCORE_CELL_DIRECTION}
          rightInclined
          style={{ bottom: 0, position: 'absolute', right: 0, top: 0 }}
        />
      ) : null}
      <View className="relative z-10 h-full items-center justify-center">
        {children}
      </View>
    </View>
  );
}

function ScoreBottomText({
  label,
  large = false,
  theme,
  value,
}: {
  label?: string;
  large?: boolean;
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
  value: number;
}) {
  return (
    <View className="items-center justify-center">
      <Text className={`font-slab font-bold ${large ? 'text-5xl leading-10' : 'text-3xl leading-7'}`} style={{ color: theme.accentOnPrimary }}>
        {value}
      </Text>
      {label ? (
        <Text className="font-slab text-sm font-bold uppercase leading-3" style={{ color: theme.accentOnPrimary }}>
          {label}
        </Text>
      ) : null}
    </View>
  );
}

function resolveMatchCurrentClockSecond(events: DevMatchLiveMatchEvent[]) {
  if (!events.length) {
    return 0;
  }

  return Math.max(0, ...events.map((event) => event.clock_second));
}

const MatchLiveBenchPanel = memo(MatchLiveBenchPanelBase);

function MatchLiveBenchPanelBase({
  cardGap,
  cardHeight,
  cardWidth,
  connectedToTabs = false,
  dragInteractions,
  height,
  players,
  preferVerticalScroll = false,
  theme,
}: {
  cardGap: number;
  cardHeight: number;
  cardWidth: number;
  connectedToTabs?: boolean;
  dragInteractions: MatchLiveDragInteractions;
  height: number;
  players: DevMatchLiveReservePlayer[];
  preferVerticalScroll?: boolean;
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
}) {
  const [cardAreaSize, setCardAreaSize] = useState({ height: 0, width: 0 });
  const benchLayout = resolveBenchPanelLayout({
    availableHeight: cardAreaSize.height,
    availableWidth: cardAreaSize.width,
    preferredCardGap: cardGap,
    preferredCardHeight: cardHeight,
    preferredCardWidth: cardWidth,
    preferVerticalScroll,
    playerCount: players.length,
  });

  function handleCardAreaLayout(event: LayoutChangeEvent) {
    const nextHeight = Math.round(event.nativeEvent.layout.height);
    const nextWidth = Math.round(event.nativeEvent.layout.width);

    setCardAreaSize((currentSize) => {
      if (currentSize.height === nextHeight && currentSize.width === nextWidth) {
        return currentSize;
      }

      return { height: nextHeight, width: nextWidth };
    });
  }

  return (
    <View
      className="overflow-hidden rounded-xl border px-3 py-2"
      ref={dragInteractions.benchDropRef}
      onLayout={dragInteractions.onBenchLayout}
      style={{
        backgroundColor: theme.surfaceCard,
        borderColor: theme.borderDefault,
        borderTopLeftRadius: connectedToTabs ? 0 : 12,
        borderTopRightRadius: connectedToTabs ? 0 : 12,
        height,
      }}
      {...hookProps('team-match-live-bench-panel')}
    >
      <View className="mb-2 flex-row items-center gap-2" {...hookProps('team-match-live-bench-panel-header')}>
        <Ionicons color={theme.accentPrimary} name="people-outline" size={16} />
        <Text className="font-slab text-lg font-bold uppercase" style={{ color: theme.accentPrimary }}>
          Banco de reservas
        </Text>
      </View>
      <View className="flex-1 overflow-hidden" onLayout={handleCardAreaLayout} {...hookProps('team-match-live-bench-panel-card-area')}>
        {players.length > 0 ? (
          benchLayout.mode === 'wrappedRows' ? (
            <View
              className="flex-row flex-wrap content-start items-start"
              style={{ columnGap: benchLayout.cardGap, rowGap: benchLayout.rowGap }}
              {...hookProps('team-match-live-bench-panel-grid')}
            >
              {players.map((player) => (
                <MatchLiveDraggableBenchPlayerCard
                  cardHeight={benchLayout.cardHeight}
                  cardWidth={benchLayout.cardWidth}
                  hookId={`team-match-live-reserve-player-${player.memberId}`}
                  isHidden={dragInteractions.draggingPlayerId === player.memberId}
                  key={player.memberId}
                  mutedWhenUnselected={false}
                  onDragEnd={dragInteractions.onPlayerDragEnd}
                  onDragMove={dragInteractions.onPlayerDragMove}
                  onDragStart={dragInteractions.onPlayerDragStart}
                  player={player}
                  theme={theme}
                />
              ))}
            </View>
          ) : benchLayout.mode === 'verticalScroll' ? (
            <ScrollView showsVerticalScrollIndicator={false}>
              <View
                className="flex-row flex-wrap content-start items-start"
                style={{ columnGap: benchLayout.cardGap, rowGap: benchLayout.rowGap }}
                {...hookProps('team-match-live-bench-panel-vertical-grid')}
              >
                {players.map((player) => (
                  <MatchLiveDraggableBenchPlayerCard
                    cardHeight={benchLayout.cardHeight}
                    cardWidth={benchLayout.cardWidth}
                    hookId={`team-match-live-reserve-player-${player.memberId}`}
                    isHidden={dragInteractions.draggingPlayerId === player.memberId}
                    key={player.memberId}
                    mutedWhenUnselected={false}
                    onDragEnd={dragInteractions.onPlayerDragEnd}
                    onDragMove={dragInteractions.onPlayerDragMove}
                    onDragStart={dragInteractions.onPlayerDragStart}
                    player={player}
                    theme={theme}
                  />
                ))}
              </View>
            </ScrollView>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ alignItems: 'flex-start', gap: benchLayout.cardGap, paddingRight: 4 }}
            >
              {players.map((player) => (
                <MatchLiveDraggableBenchPlayerCard
                  cardHeight={benchLayout.cardHeight}
                  cardWidth={benchLayout.cardWidth}
                  hookId={`team-match-live-reserve-player-${player.memberId}`}
                  isHidden={dragInteractions.draggingPlayerId === player.memberId}
                  key={player.memberId}
                  mutedWhenUnselected={false}
                  onDragEnd={dragInteractions.onPlayerDragEnd}
                  onDragMove={dragInteractions.onPlayerDragMove}
                  onDragStart={dragInteractions.onPlayerDragStart}
                  player={player}
                  theme={theme}
                />
              ))}
            </ScrollView>
          )
        ) : (
          <View className="h-full justify-center">
            <Text className="font-slab text-base font-bold uppercase" style={{ color: theme.textMuted }}>
              Sem reservas
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const MatchLiveDraggableBenchPlayerCard = memo(MatchLiveDraggableBenchPlayerCardBase);

function MatchLiveDraggableBenchPlayerCardBase({
  cardHeight,
  cardWidth,
  hookId,
  isHidden,
  mutedWhenUnselected,
  onDragEnd,
  onDragMove,
  onDragStart,
  player,
  theme,
}: {
  cardHeight: number;
  cardWidth: number;
  hookId: string;
  isHidden: boolean;
  mutedWhenUnselected: boolean;
  onDragEnd: (playerId: string, screenPoint: CourtPoint) => void;
  onDragMove: (playerId: string, screenPoint: CourtPoint) => void;
  onDragStart: (playerId: string, screenPoint: CourtPoint) => void;
  player: DevMatchLiveReservePlayer;
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
}) {
  const panResponder = useMemo(
    () => PanResponder.create({
      onMoveShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderGrant: (event: GestureResponderEvent) => {
        onDragStart(player.memberId, { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY });
      },
      onPanResponderMove: (event: GestureResponderEvent) => {
        onDragMove(player.memberId, { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY });
      },
      onPanResponderRelease: (event: GestureResponderEvent) => {
        onDragEnd(player.memberId, { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY });
      },
      onPanResponderTerminate: (event: GestureResponderEvent) => {
        onDragEnd(player.memberId, { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY });
      },
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
    }),
    [onDragStart, onDragMove, onDragEnd, player.memberId],
  );

  return (
    <View style={[webDragLockStyle, { opacity: isHidden ? 0 : 1 }]} {...panResponder.panHandlers}>
      <PreMatchPlayerFrameCard
        avatarUrl={player.avatarUrl}
        height={cardHeight}
        hookId={hookId}
        jerseyNumber={player.jerseyNumber}
        mutedWhenUnselected={mutedWhenUnselected}
        name={player.displayName}
        positionLabels={player.positionLabels}
        selected={false}
        theme={theme}
        usePrimaryFrameWhenUnselected
        width={cardWidth}
      />
    </View>
  );
}

function MatchLiveDragPreview({
  preview,
  sizing,
  theme,
}: {
  preview: MatchLiveDragPreviewState;
  sizing: CourtPlayerTokenVisualSizing;
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
}) {
  return (
    <View
      pointerEvents="none"
      className="absolute z-50 items-center justify-center"
      style={{
        height: sizing.tokenSize,
        left: preview.x - sizing.tokenSize / 2,
        top: preview.y - sizing.tokenSize / 2,
        width: sizing.tokenSize,
      }}
      {...hookProps('team-match-live-drag-preview')}
    >
      <CourtPlayerTokenVisual
        badgeFontSize={sizing.badgeFontSize}
        badgeSize={sizing.badgeSize}
        player={{
          avatarUrl: preview.player.avatarUrl,
          id: preview.player.memberId,
          isGoalkeeper: preview.player.isGoalkeeper,
          label: preview.player.jerseyNumber ? String(preview.player.jerseyNumber) : '',
          name: preview.player.displayName,
        }}
        theme={theme}
        tokenSize={sizing.tokenSize}
      />
    </View>
  );
}

function resolveBenchPanelLayout({
  availableHeight,
  availableWidth,
  playerCount,
  preferredCardGap,
  preferredCardHeight,
  preferredCardWidth,
  preferVerticalScroll = false,
}: {
  availableHeight: number;
  availableWidth: number;
  playerCount: number;
  preferredCardGap: number;
  preferredCardHeight: number;
  preferredCardWidth: number;
  preferVerticalScroll?: boolean;
}) {
  const minCardHeight = 82;
  const minCardWidth = 56;
  const rowGap = Math.max(8, preferredCardGap);
  const cardGap = Math.max(8, preferredCardGap);

  if (playerCount <= 0 || availableHeight <= 0 || availableWidth <= 0) {
    return {
      cardGap,
      cardHeight: Math.max(minCardHeight, preferredCardHeight),
      cardWidth: Math.max(minCardWidth, preferredCardWidth),
      mode: 'horizontalScroll',
      rowGap,
    } satisfies MatchLiveBenchLayout;
  }

  const cardAspectRatio = preferredCardWidth / preferredCardHeight;
  const maxCardHeight = Math.round(preferredCardHeight * 1.18);

  if (preferVerticalScroll) {
    const maxColumns = Math.max(1, Math.floor((availableWidth + cardGap) / (minCardWidth + cardGap)));
    const columnCount = Math.max(1, Math.min(2, maxColumns));
    const columnBoundWidth = Math.floor((availableWidth - cardGap * (columnCount - 1)) / columnCount);
    const cardHeightFromWidth = Math.floor(columnBoundWidth / cardAspectRatio);
    const verticalCardHeight = Math.max(minCardHeight, Math.min(maxCardHeight, cardHeightFromWidth));
    const verticalCardWidth = Math.max(minCardWidth, Math.min(columnBoundWidth, Math.round(verticalCardHeight * cardAspectRatio)));

    return {
      cardGap,
      cardHeight: verticalCardHeight,
      cardWidth: verticalCardWidth,
      mode: 'verticalScroll',
      rowGap,
    } satisfies MatchLiveBenchLayout;
  }

  const maxRows = Math.max(1, Math.min(playerCount, 4, Math.floor((availableHeight + rowGap) / (minCardHeight + rowGap))));
  let bestWrappedLayout: MatchLiveBenchLayout | null = null;

  for (let rowCount = maxRows; rowCount >= 1; rowCount -= 1) {
    const columnCount = Math.ceil(playerCount / rowCount);
    const columnBoundWidth = Math.floor((availableWidth - cardGap * (columnCount - 1)) / columnCount);
    const rowBoundHeight = Math.floor((availableHeight - rowGap * (rowCount - 1)) / rowCount);
    const candidateHeight = Math.min(maxCardHeight, rowBoundHeight, Math.floor(columnBoundWidth / cardAspectRatio));
    const candidateWidth = Math.min(Math.round(candidateHeight * cardAspectRatio), columnBoundWidth);

    if (candidateHeight < minCardHeight || candidateWidth < minCardWidth) {
      continue;
    }

    bestWrappedLayout = {
      cardGap,
      cardHeight: candidateHeight,
      cardWidth: candidateWidth,
      mode: 'wrappedRows',
      rowGap,
    };
    break;
  }

  if (bestWrappedLayout) {
    return bestWrappedLayout;
  }

  const scrollCardHeight = Math.max(minCardHeight, Math.min(maxCardHeight, availableHeight));
  const scrollCardWidth = Math.max(minCardWidth, Math.round(scrollCardHeight * cardAspectRatio));

  return {
    cardGap,
    cardHeight: scrollCardHeight,
    cardWidth: scrollCardWidth,
    mode: 'horizontalScroll',
    rowGap,
  } satisfies MatchLiveBenchLayout;
}

function resolveMatchLiveSizing(
  width: number,
  height: number,
  isLandscape: boolean,
  isTabletLike: boolean,
  courtOrientation: CourtOrientation,
): MatchLiveSizing {
  const layoutMode = resolveMatchLiveLayoutMode(isLandscape, isTabletLike);

  if (layoutMode === 'phoneLandscape') {
    const scoreStripHeight = 48;
    const reserveButtonHeight = 0;
    const contentGap = 8;
    const contentHeight = Math.max(190, height - scoreStripHeight);
    const courtSectionHeight = Math.max(140, contentHeight);
    const momentumWidth = Math.max(220, Math.min(270, width * 0.34));
    const courtPanelWidth = Math.max(360, width - momentumWidth - contentGap * 3);

    return {
      benchCardGap: 8,
      benchCardHeight: 112,
      benchCardWidth: 76,
      contentGap,
      contentHeight,
      courtPanelWidth,
      courtPaddingHorizontal: 10,
      courtSectionHeight,
      layoutMode,
      momentumHeight: contentHeight - 12,
      momentumWidth,
      reserveButtonHeight,
      scoreStripHeight,
      screenWidth: width,
    };
  }

  if (layoutMode === 'tabletLandscape') {
    const scoreStripHeight = 112;
    const reserveButtonHeight = 0;
    const contentGap = 12;
    const contentHeight = Math.max(420, height - scoreStripHeight);
    const courtSectionHeight = Math.max(260, contentHeight);
    const momentumWidth = Math.max(330, Math.min(430, width * 0.32));
    const courtPanelWidth = Math.max(520, width - momentumWidth - contentGap * 3);

    return {
      benchCardGap: 10,
      benchCardHeight: 132,
      benchCardWidth: 90,
      contentGap,
      contentHeight,
      courtPanelWidth,
      courtPaddingHorizontal: 18,
      courtSectionHeight,
      layoutMode,
      momentumHeight: contentHeight - 16,
      momentumWidth,
      reserveButtonHeight,
      scoreStripHeight,
      screenWidth: width,
    };
  }

  if (layoutMode === 'phonePortrait') {
    const scoreStripHeight = 120;
    const reserveButtonHeight = 0;
    const courtPaddingHorizontal = 14;
    const availableBelowHeader = Math.max(0, height - scoreStripHeight);
    const courtAvailableWidth = Math.max(220, width - courtPaddingHorizontal * 2);
    const widthBoundCourtHeight = Math.round(courtAvailableWidth / MATCH_LIVE_VERTICAL_COURT_ASPECT_RATIO);
    const minMomentumHeight = 164;
    const courtSectionGap = 5;
    const courtSectionHeight = Math.max(210, Math.min(widthBoundCourtHeight - courtSectionGap, Math.max(210, availableBelowHeader - minMomentumHeight)));
    const momentumHeight = Math.max(minMomentumHeight, availableBelowHeader - courtSectionHeight);

    return {
      benchCardGap: 8,
      benchCardHeight: 118,
      benchCardWidth: 80,
      contentGap: 0,
      contentHeight: availableBelowHeader,
      courtPanelWidth: width,
      courtPaddingHorizontal,
      courtSectionHeight,
      layoutMode,
      momentumHeight,
      momentumWidth: width,
      reserveButtonHeight,
      scoreStripHeight,
      screenWidth: width,
    };
  }

  if (layoutMode === 'tabletPortrait' && courtOrientation === 'horizontal') {
    const scoreStripHeight = 148;
    const reserveButtonHeight = 0;
    const courtPaddingHorizontal = 24;
    const availableBelowHeader = Math.max(0, height - scoreStripHeight);
    const courtAvailableWidth = Math.max(520, width - courtPaddingHorizontal * 2);
    const widthBoundCourtHeight = Math.round(courtAvailableWidth / MATCH_LIVE_HORIZONTAL_COURT_ASPECT_RATIO);
    const courtSectionGap = 12;
    const minMomentumHeight = 260;
    const courtSectionHeight = Math.max(
      260,
      Math.min(widthBoundCourtHeight + courtSectionGap, Math.max(260, availableBelowHeader - minMomentumHeight)),
    );
    const momentumHeight = Math.max(minMomentumHeight, availableBelowHeader - courtSectionHeight);

    return {
      benchCardGap: 10,
      benchCardHeight: 132,
      benchCardWidth: 90,
      contentGap: 0,
      contentHeight: availableBelowHeader,
      courtPanelWidth: width,
      courtPaddingHorizontal,
      courtSectionHeight,
      layoutMode,
      momentumHeight,
      momentumWidth: width,
      reserveButtonHeight,
      scoreStripHeight,
      screenWidth: width,
    };
  }

  const scoreStripHeight = 132;
  const reserveButtonHeight = 0;
  const availableBelowHeader = Math.max(0, height - scoreStripHeight);
  const momentumTargetHeight = 260;
  const momentumHeight = Math.max(164, Math.min(momentumTargetHeight, availableBelowHeader * 0.34));
  const courtSectionHeight = Math.max(210, availableBelowHeader - momentumHeight);

  return {
    benchCardGap: 10,
    benchCardHeight: 132,
    benchCardWidth: 90,
    contentGap: 0,
    contentHeight: availableBelowHeader,
    courtPanelWidth: width,
    courtPaddingHorizontal: Math.max(18, width * 0.08),
    courtSectionHeight,
    layoutMode,
    momentumHeight,
    momentumWidth: width,
    reserveButtonHeight,
    scoreStripHeight,
    screenWidth: width,
  };
}

function MatchStartPeriodModal({
  command,
  disabled,
  match,
  onCancel,
  onConfirm,
  opponentCrestUrl,
  opponentName,
  teamCrestUrl,
  teamName,
  theme,
}: {
  command: MatchOperationCommand | null;
  disabled: boolean;
  match: MatchLiveScoreState;
  onCancel: () => void;
  onConfirm: (command: MatchOperationCommand) => void;
  opponentCrestUrl: string | null;
  opponentName: string;
  teamCrestUrl?: string | null;
  teamName: string;
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
}) {
  if (!command) {
    return null;
  }

  const isSecondHalf = command === 'START_SECOND_HALF';

  return (
    <Modal animationType="fade" transparent visible>
      <View className="flex-1 items-center justify-center px-5" style={{ backgroundColor: 'rgba(0,0,0,0.72)' }}>
        <View className="w-full max-w-[380px] rounded-xl border p-4" style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}>
          {/*<Text className="mb-3 text-center font-slab text-4xl font-bold uppercase" style={{ color: theme.accentPrimary }}>
            {isSecondHalf ? 'Iniciar 2º tempo' : 'Iniciar 1º tempo'}
          </Text>*/}

          <View className="mb-4 flex-row items-center justify-center gap-3 mt-5">
            <MatchStartPeriodTeam name={teamName} crestUrl={teamCrestUrl} theme={theme} direction="left"/>
            {isSecondHalf ? (
              <View className="flex-row items-center mt-[-30px]">
                <Text className="font-slab text-[60px] font-bold" style={{ color: theme.accentPrimary }}>
                  {match.homeScore}
                </Text>
                <Text className="font-slab text-4xl font-bold w-[30px] text-center" style={{ color: theme.accentPrimary }}>
                  x
                </Text>
                <Text className="font-slab text-[60px] font-bold" style={{ color: theme.accentPrimary }}>
                  {match.awayScore}
                </Text>
              </View>
            ) : (
              <Text className="font-slab text-4xl font-bold uppercase leading-4 w-[50px] text-center" style={{ color: theme.accentPrimary }}>
                x
              </Text>
            )}
            <MatchStartPeriodTeam name={opponentName} crestUrl={opponentCrestUrl} theme={theme} direction="right"/>
          </View>

          {isSecondHalf ? (
            <Pressable
              accessibilityRole="button"
              className="mb-2 min-h-[44px] items-center justify-center rounded-lg border px-4"
              disabled={disabled}
              onPress={onCancel}
              style={{
                backgroundColor: 'transparent',
                borderColor: `${theme.borderDefault}66`,
              }}
              {...hookProps('team-match-live-start-second-half-cancel')}
            >
              <Text className="text-base font-bold leading-5" style={{ color: theme.textMuted }}>
                Cancelar
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            accessibilityRole="button"
            className="h-12 items-center justify-center rounded-md"
            disabled={disabled}
            onPress={() => onConfirm(command)}
            style={{ backgroundColor: disabled ? theme.textMuted : theme.accentPrimary }}
            {...hookProps(`team-match-live-start-${isSecondHalf ? 'second' : 'first'}-half`)}
          >
            <Text className="font-slab text-lg font-bold uppercase" style={{ color: theme.accentOnPrimary }}>
              {isSecondHalf ? 'Iniciar 2º tempo' : 'Iniciar 1º tempo'}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function MatchStartPeriodTeam({
  crestUrl,
  name,
  theme,
  direction,
}: {
  crestUrl?: string | null;
  name: string;
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
  direction: 'left' | 'right';
}) {
  return (
    <View className="w-[96px] items-center gap-2">
      <AngledImage
        backgroundColor="#FFFFFF"
        fallback={<Ionicons color={theme.accentPrimary} name="shield-outline" size={28} />}
        height={100}
        imageStyle={{ height: '105%', width: '105%' }}
        imageUri={crestUrl}
        leftBorderColor={theme.accentPrimary}
        leftBorderWidth={2}
        resizeMode="contain"
        rightBorderColor={theme.accentPrimary}
        rightBorderWidth={2}
        skewDeg={9}
        tiltDirection={direction}
        width={90}
      />
      <Text adjustsFontSizeToFit className="text-center font-slab text-2xl font-bold uppercase" minimumFontScale={0.7} numberOfLines={1} style={{ color: theme.accentPrimary }}>
        {formatScoreHeaderTeamName(name)}
      </Text>
    </View>
  );
}

function MatchClockControlModal({
  currentClockSecond,
  disabled,
  errorMessage,
  onClose,
  onCommand,
  operationPhase,
  pendingCommand,
  theme,
  visible,
}: {
  currentClockSecond: number;
  disabled: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onCommand: (command: MatchOperationCommand) => void;
  operationPhase: MatchLiveOperationPhase | null;
  pendingCommand: MatchOperationCommand | null;
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
  visible: boolean;
}) {
  const actions = resolveClockControlActions(operationPhase);
  const primaryAction = actions.find((action) => action.command === 'FINISH_FIRST_HALF');
  const secondaryActions = primaryAction ? actions.filter((action) => action.command !== primaryAction.command) : actions;

  return (
    <Modal animationType="fade" transparent visible={visible}>
      <View className="flex-1 items-center justify-center px-5" style={{ backgroundColor: 'rgba(0,0,0,0.72)' }}>
        <View className="w-full max-w-[360px] rounded-xl border p-4" style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}>
          <View className="relative mb-4 items-center">
            <Pressable
              accessibilityRole="button"
              className="absolute right-0 top-0 h-9 w-9 items-center justify-center rounded-lg"
              onPress={onClose}
              {...hookProps('team-match-live-clock-close')}
            >
              <Ionicons color={theme.textPrimary} name="close" size={22} />
            </Pressable>
            <View className="items-center pt-1">
              <Text className="font-slab text-4xl font-bold uppercase" style={{ color: theme.accentPrimary }}>
                Cronômetro
              </Text>
              <Text className="mt-3 font-slab text-[52px] font-bold uppercase leading-[54px]" style={{ color: theme.textPrimary }}>
                {formatMatchClockLabel(currentClockSecond)}
              </Text>
            </View>
          </View>

          <View className="gap-2">
            <View className="flex-row gap-2">
              {secondaryActions.map((action) => (
                <ClockControlActionButton
                  action={action}
                  disabled={disabled}
                  key={action.command}
                  onCommand={onCommand}
                  pending={pendingCommand === action.command}
                  theme={theme}
                  variant="secondary"
                />
              ))}
            </View>
            {primaryAction ? (
              <ClockControlActionButton
                action={primaryAction}
                disabled={disabled}
                onCommand={onCommand}
                pending={pendingCommand === primaryAction.command}
                theme={theme}
                variant="primary"
              />
            ) : null}
          </View>
          {errorMessage ? (
            <Text className="mt-3 text-center font-slab text-base font-bold uppercase" style={{ color: '#FF6B5F' }}>
              {errorMessage}
            </Text>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

function ClockControlActionButton({
  action,
  disabled,
  onCommand,
  pending,
  theme,
  variant,
}: {
  action: {
    command: MatchOperationCommand;
    danger?: boolean;
    icon: IoniconName;
    label: string;
  };
  disabled: boolean;
  onCommand: (command: MatchOperationCommand) => void;
  pending: boolean;
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
  variant: 'primary' | 'secondary';
}) {
  const isPrimary = variant === 'primary';
  const iconColor = action.danger ? '#FF6B5F' : isPrimary ? theme.accentOnPrimary : theme.accentPrimary;
  const textColor = action.danger ? '#FF6B5F' : isPrimary ? theme.accentOnPrimary : theme.textPrimary;

  return (
    <Pressable
      accessibilityRole="button"
      className={`${isPrimary ? 'w-full' : 'flex-1'} min-h-[54px] flex-row items-center justify-center gap-2 rounded-lg border px-4`}
      disabled={disabled}
      onPress={() => onCommand(action.command)}
      style={{
        backgroundColor: action.danger ? '#3A1612' : isPrimary ? theme.accentPrimary : theme.surfaceBase,
        borderColor: action.danger ? '#B74335' : isPrimary ? theme.accentPrimary : theme.borderDefault,
        opacity: pending ? 0.65 : 1,
      }}
      {...hookProps(`team-match-live-clock-action-${action.command.toLowerCase()}`)}
    >
      <Ionicons color={iconColor} name={action.icon} size={20} />
      <Text className="font-slab text-base font-bold uppercase" style={{ color: textColor }}>
        {pending ? 'Aplicando...' : action.label}
      </Text>
    </Pressable>
  );
}

function MatchOperationConfirmationModal({
  command,
  disabled,
  onCancel,
  onConfirm,
  theme,
}: {
  command: MatchOperationCommand | null;
  disabled: boolean;
  onCancel: () => void;
  onConfirm: (command: MatchOperationCommand) => void;
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
}) {
  if (!command) {
    return null;
  }

  const title = command === 'FINISH_FIRST_HALF' ? 'Confirmar fim do 1º tempo' : 'Confirmar término da partida';
  const body = command === 'FINISH_FIRST_HALF'
    ? 'Essa ação leva a partida para o intervalo.'
    : 'Essa ação encerra a operação ao vivo da partida.';

  return (
    <Modal animationType="fade" transparent visible>
      <View className="flex-1 items-center justify-center px-5" style={{ backgroundColor: 'rgba(0,0,0,0.78)' }}>
        <View className="w-full max-w-[360px] rounded-xl border p-4" style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}>
          <Text className="text-center font-slab text-4xl font-bold uppercase" style={{ color: theme.accentPrimary }}>
            {title}
          </Text>
          <Text className="mb-5 mt-3 text-center text-base" style={{ color: theme.textMuted }}>
            {body}
          </Text>
          <View className="flex-row gap-2">
            <Pressable
              accessibilityRole="button"
              className="min-h-[54px] flex-1 items-center justify-center rounded-lg border px-4"
              disabled={disabled}
              onPress={onCancel}
              style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault }}
              {...hookProps('team-match-live-confirmation-cancel')}
            >
              <Text className="font-slab text-base font-bold uppercase" style={{ color: theme.textPrimary }}>
                Cancelar
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              className="min-h-[54px] flex-1 items-center justify-center rounded-lg px-4"
              disabled={disabled}
              onPress={() => onConfirm(command)}
              style={{ backgroundColor: disabled ? theme.textMuted : theme.accentPrimary }}
              {...hookProps('team-match-live-confirmation-confirm')}
            >
              <Text className="font-slab text-base font-bold uppercase" style={{ color: theme.accentOnPrimary }}>
                Confirmar
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function resolveMatchLiveLayoutMode(isLandscape: boolean, isTabletLike: boolean): MatchLiveLayoutMode {
  if (isTabletLike) {
    return isLandscape ? 'tabletLandscape' : 'tabletPortrait';
  }

  return isLandscape ? 'phoneLandscape' : 'phonePortrait';
}

function buildMatchLiveScoreState(
  lineup: MatchLineup,
  events: DevMatchLiveMatchEvent[] = [],
  operationPhase: MatchLiveOperationPhase | null = normalizeMatchOperationPhase(lineup.match.operation_phase),
  currentClockSecond = resolveMatchCurrentClockSecond(events.filter((event) => event.period_phase === resolveCurrentMatchPeriodPhase(operationPhase, events))),
): MatchLiveScoreState {
  if (events.length > 0) {
    return buildMatchLiveScoreStateFromEvents(events, {
      awayScore: lineup.match.away_score,
      currentClockSecond,
      homeScore: lineup.match.home_score,
      operationPhase,
    });
  }

  return {
    awayFouls: 0,
    awayScore: lineup.match.away_score,
    clockLabel: currentClockSecond > 0 ? formatMatchClockLabel(currentClockSecond) : '--:--',
    homeFouls: 0,
    homeScore: lineup.match.home_score,
    periodLabel: resolveMatchLivePeriodLabel(operationPhase),
  };
}

function buildPendingMatchLiveScoreState(
  events: DevMatchLiveMatchEvent[] = [],
  operationPhase: MatchLiveOperationPhase | null = null,
  currentClockSecond = resolveMatchCurrentClockSecond(events),
): MatchLiveScoreState {
  if (events.length > 0) {
    return buildMatchLiveScoreStateFromEvents(events, {
      awayScore: 0,
      currentClockSecond,
      homeScore: 0,
      operationPhase,
    });
  }

  return {
    awayFouls: 0,
    awayScore: 0,
    clockLabel: '--:--',
    homeFouls: 0,
    homeScore: 0,
    periodLabel: 'Partida',
  };
}

function buildMatchLiveScoreStateFromEvents(
  events: DevMatchLiveMatchEvent[],
  fallback: { awayScore: number; currentClockSecond: number; homeScore: number; operationPhase: MatchLiveOperationPhase | null },
): MatchLiveScoreState {
  const score = events.reduce(
    (current, event) => {
      if (isGoalEvent(event)) {
        current.goalEventsCount += 1;

        if (event.participant_side === 'HOME') {
          current.homeScore += 1;
        } else {
          current.awayScore += 1;
        }
      }

      if (event.event_type === 'FOUL') {
        const committedBy = resolveCommittedFoulSide(event);

        if (committedBy === 'HOME') {
          current.homeFouls += 1;
        } else if (committedBy === 'OPPONENT') {
          current.awayFouls += 1;
        }
      }

      return current;
    },
    { awayFouls: 0, awayScore: 0, goalEventsCount: 0, homeFouls: 0, homeScore: 0 },
  );
  const latestPeriodPhase = resolveLatestMatchEventPeriodPhase(events);

  return {
    awayFouls: score.awayFouls,
    awayScore: score.goalEventsCount > 0 ? score.awayScore : fallback.awayScore,
    clockLabel: fallback.currentClockSecond > 0 ? formatMatchClockLabel(fallback.currentClockSecond) : '--:--',
    homeFouls: score.homeFouls,
    homeScore: score.goalEventsCount > 0 ? score.homeScore : fallback.homeScore,
    periodLabel: resolveMatchLivePeriodLabel(fallback.operationPhase ?? latestPeriodPhase),
  };
}

function resolveLatestMatchEventPeriodPhase(events: DevMatchLiveMatchEvent[]) {
  const latestEvent = [...events]
    .filter((event) => event.period_phase)
    .sort((a, b) => a.clock_second - b.clock_second || a.event_order - b.event_order)
    .at(-1);

  return latestEvent?.period_phase ?? null;
}

function sanitizeMatchLiveEvents(events: DevMatchLiveMatchEvent[]) {
  return events.filter((event) => !isDevSeedOperationalEvent(event));
}

function isDevSeedOperationalEvent(event: DevMatchLiveMatchEvent) {
  return event.metadata?.source === 'dev_match_live_seed' && isOperationalMatchEvent(event.event_type);
}

function isOperationalMatchEvent(eventType: DevMatchLiveMatchEvent['event_type']) {
  return eventType === 'PERIOD_START'
    || eventType === 'PERIOD_END'
    || eventType === 'CLOCK_PAUSE'
    || eventType === 'CLOCK_RESUME'
    || eventType === 'MATCH_END';
}

function normalizeMatchOperationPhase(value: string | null): MatchLiveOperationPhase | null {
  switch (value) {
    case 'READY_TO_START':
    case 'FIRST_HALF_LIVE':
    case 'FIRST_HALF_PAUSED':
    case 'HALFTIME':
    case 'SECOND_HALF_LIVE':
    case 'SECOND_HALF_PAUSED':
    case 'COMPLETED':
    case 'CANCELLED':
      return value;
    default:
      return null;
  }
}

function resolveCurrentMatchPeriodPhase(
  operationPhase: MatchLiveOperationPhase | null,
  events: DevMatchLiveMatchEvent[] = [],
): MatchLivePeriodPhase {
  switch (operationPhase) {
    case 'SECOND_HALF_LIVE':
    case 'SECOND_HALF_PAUSED':
      return 'SECOND_HALF';
    case 'COMPLETED':
      return events.some((event) => event.period_phase === 'SECOND_HALF') ? 'SECOND_HALF' : 'FIRST_HALF';
    case 'HALFTIME':
      return 'FIRST_HALF';
    default:
      return 'FIRST_HALF';
  }
}

function hasMatchSecondHalfContext(operationPhase: MatchLiveOperationPhase | null, events: DevMatchLiveMatchEvent[]) {
  return operationPhase === 'SECOND_HALF_LIVE'
    || operationPhase === 'SECOND_HALF_PAUSED'
    || operationPhase === 'COMPLETED'
    || events.some((event) => event.period_phase === 'SECOND_HALF');
}

function shouldApplyMatchOperationLocally(command: MatchOperationCommand, operationPhase: MatchLiveOperationPhase | null) {
  return command === 'START_SECOND_HALF'
    || operationPhase === 'SECOND_HALF_LIVE'
    || operationPhase === 'SECOND_HALF_PAUSED';
}

function applyLocalMatchOperationCommand({
  clockSecond,
  command,
  events,
  matchId,
  operationPhase,
}: {
  clockSecond: number;
  command: MatchOperationCommand;
  events: DevMatchLiveMatchEvent[];
  matchId: string;
  operationPhase: MatchLiveOperationPhase | null;
}) {
  const nextOperationPhase = resolveLocalMatchOperationPhase(command, operationPhase);
  const nextClockSecond = command === 'START_SECOND_HALF' ? 0 : clockSecond;
  const nextEvent = buildLocalMatchOperationEvent({
    clockSecond: nextClockSecond,
    command,
    events,
    matchId,
  });
  const nextEvents = nextEvent ? [...events, nextEvent] : events;

  return {
    clockSecond: nextClockSecond,
    events: nextEvents,
    operationPhase: nextOperationPhase,
  };
}

function resolveLocalMatchOperationPhase(
  command: MatchOperationCommand,
  operationPhase: MatchLiveOperationPhase | null,
): MatchLiveOperationPhase {
  switch (command) {
    case 'START_SECOND_HALF':
    case 'RESUME':
      return 'SECOND_HALF_LIVE';
    case 'TECHNICAL_TIMEOUT':
    case 'PAUSE':
      return 'SECOND_HALF_PAUSED';
    case 'FINISH_MATCH':
      return 'COMPLETED';
    default:
      return operationPhase ?? 'SECOND_HALF_LIVE';
  }
}

function buildLocalMatchOperationEvent({
  clockSecond,
  command,
  events,
  matchId,
}: {
  clockSecond: number;
  command: MatchOperationCommand;
  events: DevMatchLiveMatchEvent[];
  matchId: string;
}): DevMatchLiveMatchEvent | null {
  const eventType = resolveLocalMatchOperationEventType(command);

  if (!eventType) {
    return null;
  }

  return {
    clock_second: Math.max(0, Math.floor(clockSecond)),
    completion_stage: 'MINIMAL',
    event_order: resolveNextMatchEventOrder(events),
    event_type: eventType,
    id: `local-${matchId}-${command.toLowerCase()}-${Date.now()}`,
    is_quick_mode: true,
    metadata: {
      description: `Local operation command: ${command}`,
      source: 'local_match_operation',
    },
    participant_side: 'HOME',
    period_phase: 'SECOND_HALF',
    raw_clock_second: Math.max(0, Math.floor(clockSecond)),
    time_confidence: 'HIGH',
  };
}

function resolveLocalMatchOperationEventType(command: MatchOperationCommand): DevMatchLiveMatchEvent['event_type'] | null {
  switch (command) {
    case 'START_SECOND_HALF':
      return 'PERIOD_START';
    case 'TECHNICAL_TIMEOUT':
    case 'PAUSE':
      return 'CLOCK_PAUSE';
    case 'RESUME':
      return 'CLOCK_RESUME';
    case 'FINISH_MATCH':
      return 'MATCH_END';
    default:
      return null;
  }
}

function resolveNextMatchEventOrder(events: DevMatchLiveMatchEvent[]) {
  return events.reduce((maxOrder, event) => Math.max(maxOrder, event.event_order), 0) + 1;
}

function resolveStartModalCommand(operationPhase: MatchLiveOperationPhase | null, isSecondHalfStartModalVisible: boolean): MatchOperationCommand | null {
  if (operationPhase === 'READY_TO_START') {
    return 'START_FIRST_HALF';
  }

  if (operationPhase === 'HALFTIME' && isSecondHalfStartModalVisible) {
    return 'START_SECOND_HALF';
  }

  return null;
}

function resolveClockControlActions(operationPhase: MatchLiveOperationPhase | null): Array<{
  command: MatchOperationCommand;
  danger?: boolean;
  icon: IoniconName;
  label: string;
}> {
  switch (operationPhase) {
    case 'FIRST_HALF_LIVE':
      return [
        { command: 'TECHNICAL_TIMEOUT', icon: 'timer-outline', label: 'Pausa técnica' },
        { command: 'PAUSE', icon: 'pause', label: 'Pausar' },
        { command: 'FINISH_FIRST_HALF', icon: 'flag-outline', label: 'Fim do 1º tempo' },
      ];
    case 'FIRST_HALF_PAUSED':
      return [
        { command: 'RESUME', icon: 'play', label: 'Retomar 1º tempo' },
        { command: 'FINISH_FIRST_HALF', icon: 'flag-outline', label: 'Fim do 1º tempo' },
      ];
    case 'SECOND_HALF_LIVE':
      return [
        { command: 'TECHNICAL_TIMEOUT', icon: 'timer-outline', label: 'Pausa técnica' },
        { command: 'PAUSE', icon: 'pause', label: 'Pausar' },
        { command: 'FINISH_MATCH', danger: true, icon: 'stop-circle-outline', label: 'Terminar partida' },
      ];
    case 'SECOND_HALF_PAUSED':
      return [
        { command: 'RESUME', icon: 'play', label: 'Retomar 2º tempo' },
        { command: 'FINISH_MATCH', danger: true, icon: 'stop-circle-outline', label: 'Terminar partida' },
      ];
    default:
      return [];
  }
}

function shouldCloseClockControlAfterCommand(command: MatchOperationCommand) {
  return command === 'RESUME'
    || command === 'FINISH_FIRST_HALF'
    || command === 'START_SECOND_HALF'
    || command === 'FINISH_MATCH';
}

function resolveMatchLiveCourtTokenVisualSizing(
  baseSizing: ReturnType<typeof resolveResponsiveCourtTokenSizing>,
  layoutMode: MatchLiveLayoutMode,
  courtOrientation: CourtOrientation,
): CourtPlayerTokenVisualSizing {
  if (layoutMode === 'tabletPortrait') {
    return courtOrientation === 'vertical'
      ? {
          badgeFontSize: 24,
          badgeSize: baseSizing.courtBadgeSize + 20,
          tokenSize: baseSizing.courtTokenSize + 30,
        }
      : {
          badgeFontSize: 18,
          badgeSize: baseSizing.courtBadgeSize + 10,
          tokenSize: baseSizing.courtTokenSize + 15,
        };
  }

  if (layoutMode === 'tabletLandscape') {
    return courtOrientation === 'vertical'
      ? {
          badgeFontSize: 24,
          badgeSize: baseSizing.courtBadgeSize + 20,
          tokenSize: baseSizing.courtTokenSize + 30,
        }
      : {
          badgeFontSize: 18,
          badgeSize: baseSizing.courtBadgeSize + 10,
          tokenSize: baseSizing.courtTokenSize,
        };
  }

  return {
    badgeFontSize: baseSizing.courtBadgeFontSize ?? Math.round(baseSizing.courtBadgeSize * 0.75),
    badgeSize: baseSizing.courtBadgeSize,
    tokenSize: baseSizing.courtTokenSize,
  };
}

function resolveMatchLivePeriodLabel(operationPhase: string | null) {
  if (operationPhase === 'FIRST_HALF' || operationPhase === 'FIRST_HALF_LIVE' || operationPhase === 'FIRST_HALF_PAUSED') {
    return '1º tempo';
  }

  if (operationPhase === 'SECOND_HALF' || operationPhase === 'SECOND_HALF_LIVE' || operationPhase === 'SECOND_HALF_PAUSED') {
    return '2º tempo';
  }

  if (operationPhase === 'HALFTIME') {
    return 'Intervalo';
  }

  if (operationPhase === 'READY_TO_START') {
    return 'Pré-jogo';
  }

  return 'Partida';
}

function formatScoreHeaderTeamName(name: string) {
  return name
    .replace(/\s+F\.?\s*C\.?$/i, '')
    .replace(/\s+Futebol\s+Clube$/i, '')
    .trim();
}

async function fetchLiveShortcutPlayers(memberIds: string[]): Promise<HydratedLivePlayer[]> {
  if (!memberIds.length) {
    return [];
  }

  const { data: memberRows, error: membersError } = await supabase
    .from('team_members')
    .select('id, person_id')
    .in('id', memberIds)
    .eq('membership_status', 'ACTIVE');

  if (membersError) {
    throw membersError;
  }

  const members = (memberRows ?? []) as LiveShortcutTeamMemberRow[];
  const personIds = uniqueValues(members.map((member) => member.person_id));

  if (!members.length || !personIds.length) {
    return [];
  }

  const [
    { data: personRows, error: personsError },
    { data: userRows, error: usersError },
    { data: teamPlayerRows, error: teamPlayersError },
  ] = await Promise.all([
    supabase
      .from('persons')
      .select('id, full_name, nickname, avatar_media_id')
      .in('id', personIds),
    supabase
      .from('users')
      .select('person_id, display_name, avatar_url')
      .in('person_id', personIds)
      .is('deleted_at', null),
    supabase
      .from('team_players')
      .select('id, team_member_id, player_id')
      .in('team_member_id', members.map((member) => member.id))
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

  const people = (personRows ?? []) as LiveShortcutPersonRow[];
  const users = (userRows ?? []) as LiveShortcutUserRow[];
  const teamPlayers = (teamPlayerRows ?? []) as LiveShortcutTeamPlayerRow[];
  const avatarMediaIds = uniqueValues(people.map((person) => person.avatar_media_id).filter(Boolean) as string[]);
  const teamPlayerIds = uniqueValues(teamPlayers.map((teamPlayer) => teamPlayer.id));
  const playerIds = uniqueValues(teamPlayers.map((teamPlayer) => teamPlayer.player_id));

  const [
    { data: mediaRows, error: mediaError },
    { data: frameAssignmentRows, error: frameAssignmentsError },
    { data: generalPlayerPositionRows, error: generalPositionsError },
  ] = await Promise.all([
    avatarMediaIds.length
      ? supabase
          .from('media_assets')
          .select('id, public_url')
          .in('id', avatarMediaIds)
      : Promise.resolve({ data: [], error: null }),
    teamPlayerIds.length
      ? supabase
          .from('team_squad_player_frame_assignments')
          .select('id, team_player_id, default_jersey_number')
          .in('team_player_id', teamPlayerIds)
          .eq('frame_type', 'SECOND_FRAME')
          .eq('status', 'ACTIVE')
      : Promise.resolve({ data: [], error: null }),
    playerIds.length
      ? supabase
          .from('player_positions')
          .select('player_id, modality_position_id')
          .in('player_id', playerIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (mediaError) {
    throw mediaError;
  }

  if (frameAssignmentsError) {
    throw frameAssignmentsError;
  }

  if (generalPositionsError) {
    throw generalPositionsError;
  }

  const frameAssignments = (frameAssignmentRows ?? []) as LiveShortcutFrameAssignmentRow[];
  const frameAssignmentIds = uniqueValues(frameAssignments.map((assignment) => assignment.id));
  const { data: framePositionRows, error: framePositionsError } = frameAssignmentIds.length
    ? await supabase
        .from('team_squad_player_frame_positions')
        .select('team_squad_player_frame_assignment_id, modality_position_id')
        .in('team_squad_player_frame_assignment_id', frameAssignmentIds)
    : { data: [], error: null };

  if (framePositionsError) {
    throw framePositionsError;
  }

  const framePositions = (framePositionRows ?? []) as LiveShortcutFramePositionRow[];
  const generalPlayerPositions = (generalPlayerPositionRows ?? []) as LiveShortcutPlayerPositionRow[];
  const modalityPositionIds = uniqueValues([
    ...framePositions.map((position) => position.modality_position_id),
    ...generalPlayerPositions.map((position) => position.modality_position_id),
  ]);
  const { data: modalityPositionRows, error: modalityPositionsError } = modalityPositionIds.length
    ? await supabase
        .from('modality_positions')
        .select('id, code, sort_order')
        .in('id', modalityPositionIds)
        .eq('modality', 'FUTSAL')
        .eq('is_active', true)
    : { data: [], error: null };

  if (modalityPositionsError) {
    throw modalityPositionsError;
  }

  const personById = new Map(people.map((person) => [person.id, person]));
  const userByPersonId = new Map(users.map((user) => [user.person_id, user]));
  const mediaById = new Map(((mediaRows ?? []) as LiveShortcutMediaRow[]).map((media) => [media.id, media]));
  const teamPlayerByMemberId = new Map(teamPlayers.map((teamPlayer) => [teamPlayer.team_member_id, teamPlayer]));
  const frameAssignmentByTeamPlayerId = new Map(frameAssignments.map((assignment) => [assignment.team_player_id, assignment]));
  const modalityPositionById = new Map(((modalityPositionRows ?? []) as LiveShortcutModalityPositionRow[]).map((position) => [position.id, position]));
  const framePositionLabelsByAssignmentId = groupFramePositionLabelsByAssignmentId(framePositions, modalityPositionById);
  const generalPositionLabelsByPlayerId = groupGeneralPositionLabelsByPlayerId(generalPlayerPositions, modalityPositionById);

  return members.map((member) => {
    const person = personById.get(member.person_id);
    const user = userByPersonId.get(member.person_id);
    const teamPlayer = teamPlayerByMemberId.get(member.id);
    const frameAssignment = teamPlayer ? frameAssignmentByTeamPlayerId.get(teamPlayer.id) : null;
    const framePositionLabels = frameAssignment ? framePositionLabelsByAssignmentId.get(frameAssignment.id) ?? [] : [];
    const generalPositionLabels = teamPlayer ? generalPositionLabelsByPlayerId.get(teamPlayer.player_id) ?? [] : [];

    return {
      avatarUrl: user?.avatar_url ?? (person?.avatar_media_id ? mediaById.get(person.avatar_media_id)?.public_url ?? null : null),
      displayName: normalizeLivePlayerName(user?.display_name, person?.nickname, person?.full_name),
      jerseyNumber: frameAssignment?.default_jersey_number ?? null,
      memberId: member.id,
      positionLabels: framePositionLabels.length ? framePositionLabels : generalPositionLabels,
    };
  });
}

function hydrateCourtPlayers(players: PerspectiveCourtPlayer[], hydratedPlayersByMemberId: Map<string, HydratedLivePlayer>) {
  return players.map((player) => {
    const hydratedPlayer = hydratedPlayersByMemberId.get(player.id);

    if (!hydratedPlayer) {
      return player;
    }

    return {
      ...player,
      avatarUrl: hydratedPlayer.avatarUrl ?? player.avatarUrl,
      isGoalkeeper: player.isGoalkeeper ?? hydratedPlayer.positionLabels.some(isGoalkeeperLabel),
      label: hydratedPlayer.jerseyNumber ? String(hydratedPlayer.jerseyNumber) : player.label,
      name: hydratedPlayer.displayName || player.name,
    };
  });
}

function buildLiveCourtPlayersFromLineup(players: MatchLineupPlayer[]): PerspectiveCourtPlayer[] {
  return players
    .filter((player) => player.isStarter && player.initialPosition)
    .map((player) => ({
      avatarUrl: player.avatarUrl,
      courtX: player.initialPosition?.x ?? 50,
      courtY: player.initialPosition?.y ?? 50,
      id: player.matchPlayerId,
      isGoalkeeper: player.isGoalkeeper,
      label: String(player.shirtNumber),
      name: player.displayName,
      quadrant: getCourtQuadrant({
        x: player.initialPosition?.x ?? 50,
        y: player.initialPosition?.y ?? 50,
      }),
    }));
}

function buildLiveReservePlayersFromLineup(players: MatchLineupPlayer[]): DevMatchLiveReservePlayer[] {
  return players
    .filter((player) => !player.isStarter)
    .map((player) => ({
      avatarUrl: player.avatarUrl,
      displayName: player.displayName,
      jerseyNumber: player.shirtNumber,
      memberId: player.matchPlayerId,
      positionLabels: player.positionLabels,
    }));
}

function buildInitialMatchLiveCourtPlacements(players: PerspectiveCourtPlayer[]): Record<string, MatchLiveCourtPlacement> {
  return players.reduce<Record<string, MatchLiveCourtPlacement>>((placements, player) => {
    placements[player.id] = {
      courtX: player.courtX,
      courtY: player.courtY,
      quadrant: player.quadrant ?? getCourtQuadrant({ x: player.courtX, y: player.courtY }),
    };

    return placements;
  }, {});
}

function buildMatchLiveRosterPlayers(
  starters: PerspectiveCourtPlayer[],
  reserves: DevMatchLiveReservePlayer[],
): MatchLiveRosterPlayer[] {
  const playersById = new Map<string, MatchLiveRosterPlayer>();

  starters.forEach((player) => {
    playersById.set(player.id, {
      avatarUrl: player.avatarUrl ?? null,
      displayName: player.name,
      isGoalkeeper: Boolean(player.isGoalkeeper),
      jerseyNumber: Number.isFinite(Number(player.label)) ? Number(player.label) : null,
      memberId: player.id,
      positionLabels: player.isGoalkeeper ? ['GOL'] : [],
    });
  });

  reserves.forEach((player) => {
    playersById.set(player.memberId, {
      avatarUrl: player.avatarUrl,
      displayName: player.displayName,
      isGoalkeeper: player.positionLabels.some(isGoalkeeperLabel),
      jerseyNumber: player.jerseyNumber,
      memberId: player.memberId,
      positionLabels: player.positionLabels,
    });
  });

  return Array.from(playersById.values());
}

function buildMatchLiveCourtPlayers(
  players: MatchLiveRosterPlayer[],
  placements: Record<string, MatchLiveCourtPlacement>,
): PerspectiveCourtPlayer[] {
  return players.reduce<PerspectiveCourtPlayer[]>((courtPlayers, player) => {
    const placement = placements[player.memberId];

    if (!placement) {
      return courtPlayers;
    }

    courtPlayers.push({
      avatarUrl: player.avatarUrl,
      courtX: placement.courtX,
      courtY: placement.courtY,
      id: player.memberId,
      isGoalkeeper: player.isGoalkeeper,
      label: player.jerseyNumber ? String(player.jerseyNumber) : '',
      name: player.displayName,
      quadrant: placement.quadrant,
    });

    return courtPlayers;
  }, []);
}

function buildMatchLiveReservePlayers(
  players: MatchLiveRosterPlayer[],
  placements: Record<string, MatchLiveCourtPlacement>,
): DevMatchLiveReservePlayer[] {
  return players
    .filter((player) => !placements[player.memberId])
    .map((player) => ({
      avatarUrl: player.avatarUrl,
      displayName: player.displayName,
      jerseyNumber: player.jerseyNumber,
      memberId: player.memberId,
      positionLabels: player.positionLabels,
    }));
}

function measureBounds(ref: RefObject<View | null>, onMeasure: (bounds: LayoutBounds) => void) {
  requestAnimationFrame(() => {
    ref.current?.measureInWindow((x, y, width, height) => {
      onMeasure({ height, width, x, y });
    });
  });
}

function hydrateReservePlayers(players: DevMatchLiveReservePlayer[], hydratedPlayersByMemberId: Map<string, HydratedLivePlayer>) {
  return players.map((player) => {
    const hydratedPlayer = hydratedPlayersByMemberId.get(player.memberId);

    if (!hydratedPlayer) {
      return player;
    }

    return {
      ...player,
      avatarUrl: hydratedPlayer.avatarUrl ?? player.avatarUrl,
      displayName: hydratedPlayer.displayName || player.displayName,
      jerseyNumber: hydratedPlayer.jerseyNumber ?? player.jerseyNumber,
      positionLabels: hydratedPlayer.positionLabels.length ? hydratedPlayer.positionLabels : player.positionLabels,
    };
  });
}

function mapLivePlayerHydrationRows(rows: LivePlayerHydrationRow[]) {
  return rows.map((row) => ({
    avatarUrl: row.avatar_url ?? null,
    displayName: normalizeLivePlayerName(row.display_name),
    jerseyNumber: row.default_jersey_number ?? null,
    memberId: row.team_member_id,
    positionLabels: row.position_labels?.length ? row.position_labels : row.general_position_labels ?? [],
  }));
}

function groupFramePositionLabelsByAssignmentId(
  rows: LiveShortcutFramePositionRow[],
  modalityPositionById: Map<string, LiveShortcutModalityPositionRow>,
) {
  const grouped = new Map<string, string[]>();

  for (const row of rows) {
    const position = modalityPositionById.get(row.modality_position_id);

    if (!position) {
      continue;
    }

    grouped.set(row.team_squad_player_frame_assignment_id, uniquePositionLabels([
      ...(grouped.get(row.team_squad_player_frame_assignment_id) ?? []),
      getFutsalPositionShortLabel(position.code),
    ]));
  }

  return grouped;
}

function groupGeneralPositionLabelsByPlayerId(
  rows: LiveShortcutPlayerPositionRow[],
  modalityPositionById: Map<string, LiveShortcutModalityPositionRow>,
) {
  const grouped = new Map<string, string[]>();

  for (const row of rows) {
    const position = modalityPositionById.get(row.modality_position_id);

    if (!position) {
      continue;
    }

    grouped.set(row.player_id, uniquePositionLabels([
      ...(grouped.get(row.player_id) ?? []),
      getFutsalPositionShortLabel(position.code),
    ]));
  }

  return grouped;
}

function getFutsalPositionShortLabel(code: string) {
  switch (code) {
    case 'GOALKEEPER':
      return 'GOL';
    case 'FIXED_DEFENDER':
      return 'FIX';
    case 'RIGHT_WINGER':
      return 'AD';
    case 'LEFT_WINGER':
      return 'AE';
    case 'PIVOT':
      return 'PIV';
    default:
      return code;
  }
}

function uniquePositionLabels(values: string[]) {
  return Array.from(new Set(values)).sort((a, b) => getFutsalPositionSortOrder(a) - getFutsalPositionSortOrder(b));
}

function getFutsalPositionSortOrder(label: string) {
  switch (label) {
    case 'GOL':
      return 1;
    case 'FIX':
      return 2;
    case 'AD':
      return 3;
    case 'AE':
      return 4;
    case 'PIV':
      return 5;
    default:
      return 999;
  }
}

function normalizeLivePlayerName(...values: Array<string | null | undefined>) {
  return values.map((value) => value?.trim()).find(Boolean) ?? 'Integrante sem nome';
}

function isGoalkeeperLabel(label: string) {
  return label.trim().toUpperCase() === 'GOL';
}

function uniqueValues<T>(values: T[]) {
  return Array.from(new Set(values));
}
