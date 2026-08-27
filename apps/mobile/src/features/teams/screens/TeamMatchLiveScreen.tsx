import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { PerspectiveCourt, type PerspectiveCourtPlayer } from '../../../components/court/PerspectiveCourt';
import { getCourtQuadrant, type CourtOrientation } from '../../../components/court/courtPerspective';
import { resolveResponsiveCourtSize, resolveResponsiveCourtTokenSizing, useResponsiveCourtLayout } from '../../../components/court/useResponsiveCourtLayout';
import { DiagonalBand } from '../../../components/layout/DiagonalBand';
import { AngledImage } from '../../../components/media/AngledImage';
import { MatchEventIcon, type MatchEventIconName } from '../../../components/icons/matchEvents';
import {
  buildDevMatchLiveMomentumArea,
  buildDevMatchLiveMomentumPoints,
  DEV_MATCH_LIVE_EVENTS,
  DEV_MATCH_LIVE_OPPONENT_PLAYERS,
  type DevMatchLiveMatchEvent,
  type DevMatchLiveMomentumAreaPoint,
  type DevMatchLiveMomentumEventType,
  type DevMatchLiveMomentumPoint,
} from '../../../config/devMatchLiveEvents';
import { DEV_MATCH_LIVE_SHORTCUT, type DevMatchLiveReservePlayer } from '../../../config/devMatchLiveShortcut';
import { supabase } from '../../../lib/supabase';
import type { TeamExperienceThemeOverrides, UserThemePreferenceKey } from '../../../theme/teamExperienceTheme';
import { resolveTeamExperienceTheme } from '../../../theme/teamExperienceTheme';
import { PreMatchPlayerFrameCard } from '../components/prematch/PreMatchPlayerFrameCard';
import { hookProps } from '../components/profile/teamProfileUtils';
import { fetchMatchLineup, fetchMatchLiveEvents, seedMatchLiveEvents, type MatchLineup, type MatchLineupPlayer } from '../services/teamMatchOperationService';
import type { TeamSummary } from '../services/teamService';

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

type MatchLiveBenchLayout = {
  cardGap: number;
  cardHeight: number;
  cardWidth: number;
  mode: MatchLiveBenchLayoutMode;
  rowGap: number;
};

type IoniconName = ComponentProps<typeof Ionicons>['name'];

const MOMENTUM_FILTERS: Array<{ icon: MatchEventIconName; label: string; value: DevMatchLiveMomentumEventType }> = [
  { icon: 'all', label: 'Todos', value: 'ALL' },
  { icon: 'shot', label: 'Chutes', value: 'SHOTS' },
  { icon: 'goal', label: 'Gols', value: 'GOALS' },
  { icon: 'foul', label: 'Faltas', value: 'FOULS' },
  { icon: 'save', label: 'Defesas', value: 'SAVES' },
  { icon: 'dribble', label: 'Dribles', value: 'DRIBBLES' },
];
const MOMENTUM_WINDOWS = [5, 10, 15] as const;
type MomentumWindowMinutes = typeof MOMENTUM_WINDOWS[number];
const APP_DIAGONAL_ANGLE = 9;
const LIVE_SCORE_BOTTOM_BACKGROUND = '#3A3A3A';
const LIVE_SCORE_DIAGONAL_WIDTH = 14;
const LIVE_SCORE_CELL_DIRECTION = 'in' as const;
const MATCH_LIVE_HORIZONTAL_COURT_ASPECT_RATIO = 641 / 276.6;
const MATCH_LIVE_VERTICAL_COURT_ASPECT_RATIO = 376.48 / 422.1;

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
  courtTokenSizing: ReturnType<typeof resolveResponsiveCourtTokenSizing>;
  opponentCrestUrl: string | null;
  opponentName: string;
  onContextTabChange: (tab: MatchLiveContextTab) => void;
  onToggleCourtOrientation: () => void;
  momentumAreaPoints: DevMatchLiveMomentumAreaPoint[];
  momentumPoints: DevMatchLiveMomentumPoint[];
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
  const [matchLineup, setMatchLineup] = useState<MatchLineup | null>(initialLineup);
  const [matchEvents, setMatchEvents] = useState<DevMatchLiveMatchEvent[]>([]);
  const [tabletCourtOrientationOverride, setTabletCourtOrientationOverride] = useState<CourtOrientation | null>(null);
  const [hydratedPlayersByMemberId, setHydratedPlayersByMemberId] = useState<Map<string, HydratedLivePlayer>>(new Map());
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
  const sizing = resolveMatchLiveSizing(layout.width, layout.height, layout.isLandscape, layout.isTabletLike, courtOrientation);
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
  const teamName = team.name || DEV_MATCH_LIVE_SHORTCUT.teamNameFallback;
  const opponentName = activeLineup?.opponentSummary.name ?? (matchId ? 'Adversario' : DEV_MATCH_LIVE_SHORTCUT.opponent.shortName);
  const opponentCrestUrl = activeLineup?.opponentSummary.crestUrl ?? (matchId ? null : DEV_MATCH_LIVE_SHORTCUT.opponent.crestUrl);
  const score = activeLineup ? buildMatchLiveScoreState(activeLineup, matchEvents) : matchId ? buildPendingMatchLiveScoreState(matchEvents) : DEV_MATCH_LIVE_SHORTCUT.match;
  const starters = useMemo(
    () => {
      if (activeLineup) {
        return buildLiveCourtPlayersFromLineup(activeLineup.relatedPlayers);
      }

      return matchId ? [] : hydrateCourtPlayers(DEV_MATCH_LIVE_SHORTCUT.starters, hydratedPlayersByMemberId);
    },
    [activeLineup, hydratedPlayersByMemberId, matchId],
  );
  const reserves = useMemo(
    () => {
      if (activeLineup) {
        return buildLiveReservePlayersFromLineup(activeLineup.relatedPlayers);
      }

      return matchId ? [] : hydrateReservePlayers(DEV_MATCH_LIVE_SHORTCUT.reserves, hydratedPlayersByMemberId);
    },
    [activeLineup, hydratedPlayersByMemberId, matchId],
  );
  const momentumPoints = useMemo(
    () => {
      if (!matchId) {
        return DEV_MATCH_LIVE_SHORTCUT.timeline;
      }

      return buildDevMatchLiveMomentumPoints({
        currentClockSecond: resolveMatchCurrentClockSecond(matchEvents),
        events: matchEvents,
      });
    },
    [matchEvents, matchId],
  );
  const momentumAreaPoints = useMemo(
    () => {
      if (!matchId) {
        return DEV_MATCH_LIVE_SHORTCUT.momentumArea;
      }

      return buildDevMatchLiveMomentumArea({
        currentClockSecond: resolveMatchCurrentClockSecond(matchEvents),
        events: matchEvents,
      });
    },
    [matchEvents, matchId],
  );
  const layoutProps: MatchLiveLayoutProps = {
    activeContextTab,
    court,
    courtOrientation,
    courtTokenSizing,
    momentumAreaPoints,
    momentumPoints,
    opponentCrestUrl,
    opponentName,
    onContextTabChange: setActiveContextTab,
    onToggleCourtOrientation: toggleTabletCourtOrientation,
    reserves,
    score,
    sizing,
    starters,
    team,
    teamName,
    theme,
  };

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
      setMatchEvents(DEV_MATCH_LIVE_EVENTS);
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
              setMatchEvents(seededPayload.events);
            }

            return;
          }

          setMatchEvents(payload.events);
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

  function toggleTabletCourtOrientation() {
    setTabletCourtOrientationOverride((current) => {
      const activeOrientation = current ?? courtOrientation;

      return activeOrientation === 'horizontal' ? 'vertical' : 'horizontal';
    });
  }

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: theme.surfaceBase }} {...hookProps('team-match-live-screen')}>
      {sizing.layoutMode === 'phoneLandscape' ? (
        <PhoneLandscapeMatchLiveLayout {...layoutProps} />
      ) : sizing.layoutMode === 'tabletLandscape' ? (
        <TabletLandscapeMatchLiveLayout {...layoutProps} />
      ) : sizing.layoutMode === 'tabletPortrait' ? (
        <TabletPortraitMatchLiveLayout {...layoutProps} />
      ) : (
        <PhonePortraitMatchLiveLayout {...layoutProps} />
      )}
    </SafeAreaView>
  );
}

function PhonePortraitMatchLiveLayout(props: MatchLiveLayoutProps) {
  return (
    <View className="flex-1 overflow-hidden" {...hookProps('team-match-live-layout-phonePortrait')}>
      <MatchLiveScoreStrip
        height={props.sizing.scoreStripHeight}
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
        courtTokenSizing={props.courtTokenSizing}
        justifyContent="flex-start"
        onToggleCourtOrientation={props.onToggleCourtOrientation}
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
        height={props.sizing.momentumHeight}
        momentumAreaPoints={props.momentumAreaPoints}
        momentumPoints={props.momentumPoints}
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
        courtTokenSizing={props.courtTokenSizing}
        justifyContent="flex-start"
        onToggleCourtOrientation={props.onToggleCourtOrientation}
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
        height={props.sizing.momentumHeight}
        momentumAreaPoints={props.momentumAreaPoints}
        momentumPoints={props.momentumPoints}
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
            courtTokenSizing={props.courtTokenSizing}
            justifyContent="center"
            onToggleCourtOrientation={props.onToggleCourtOrientation}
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
        height={props.sizing.momentumHeight}
        momentumAreaPoints={props.momentumAreaPoints}
        momentumPoints={props.momentumPoints}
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
            courtTokenSizing={props.courtTokenSizing}
            justifyContent="center"
            onToggleCourtOrientation={props.onToggleCourtOrientation}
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
          height={props.sizing.momentumHeight}
          momentumAreaPoints={props.momentumAreaPoints}
          momentumPoints={props.momentumPoints}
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

function MatchLiveContextPanel({
  activeTab,
  cardGap,
  cardHeight,
  cardWidth,
  height,
  momentumAreaPoints,
  momentumPoints,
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
  height: number;
  momentumAreaPoints: DevMatchLiveMomentumAreaPoint[];
  momentumPoints: DevMatchLiveMomentumPoint[];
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
          players={players}
          preferVerticalScroll={preferVerticalBenchScroll}
          theme={theme}
          connectedToTabs
        />
      )}
    </View>
  );
}

function MatchLiveCourtPanel({
  children,
  court,
  courtOrientation,
  courtTokenSizing,
  justifyContent,
  onToggleCourtOrientation,
  showCourtOrientationToggle,
  sizing,
  starters,
  theme,
}: {
  children?: ReactNode;
  court: ReturnType<typeof resolveResponsiveCourtSize>;
  courtOrientation: CourtOrientation;
  courtTokenSizing: ReturnType<typeof resolveResponsiveCourtTokenSizing>;
  justifyContent: 'center' | 'flex-start';
  onToggleCourtOrientation: () => void;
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
      <View style={{ height: court.height, width: court.width }} {...hookProps('team-match-live-court-frame')}>
        <PerspectiveCourt
          badgeSize={courtTokenSizing.courtBadgeSize}
          hookId="team-match-live-court"
          orientation={courtOrientation}
          players={starters}
          style={{ height: '100%', width: '100%' }}
          theme={theme}
          tokenSize={courtTokenSizing.courtTokenSize}
        />
      </View>
      {children}
    </View>
  );
}

function PhoneLandscapeMatchLiveScoreStrip({
  height,
  match,
  opponentCrestUrl,
  opponentName,
  teamCrestUrl,
  teamName,
  theme,
  width,
}: {
  height: number;
  match: MatchLiveScoreState;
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
      <View className="ml-[-5px] flex-row" {...hookProps('team-match-live-phone-landscape-score-clock-period-container')}>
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
      </View>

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
  opponentCrestUrl,
  opponentName,
  teamCrestUrl,
  teamName,
  theme,
  width,
}: {
  height: number;
  match: MatchLiveScoreState;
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
        <View className="items-center justify-center px-1" style={{ width: topClockWidth }} {...hookProps('team-match-live-score-clock')}>
          <Text className="font-slab text-4xl font-bold uppercase leading-8" style={{ color: theme.accentPrimary }}>
            {match.clockLabel}
          </Text>
        </View>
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

function MatchMomentumTimelinePreview({
  areaPoints,
  connectedToTabs = false,
  height,
  opponentName,
  points,
  teamName,
  theme,
  variant = 'default',
}: {
  areaPoints: DevMatchLiveMomentumAreaPoint[];
  connectedToTabs?: boolean;
  height: number;
  opponentName: string;
  points: DevMatchLiveMomentumPoint[];
  teamName: string;
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
  variant?: 'default' | 'compact';
}) {
  const [selectedFilter, setSelectedFilter] = useState<DevMatchLiveMomentumEventType>('ALL');
  const [selectedWindowMinutes, setSelectedWindowMinutes] = useState<MomentumWindowMinutes>(10);
  const [chartViewportWidth, setChartViewportWidth] = useState(0);
  const isCompact = variant === 'compact';
  const chartHeight = Math.max(isCompact ? 54 : 58, height - (isCompact ? 78 : 88));
  const axisHeight = isCompact ? 18 : 22;
  const eventAreaHeight = Math.max(36, chartHeight - axisHeight);
  const eventIconSize = Math.round(Math.max(20, Math.min(isCompact ? 30 : 40, eventAreaHeight * 0.18)));
  const eventGlyphSize = Math.round(Math.max(16, Math.min(32, eventIconSize * 0.82)));
  const eventIconGap = Math.max(2, Math.round(eventIconSize * 0.12));
  const eventBarWidth = Math.round(Math.max(5, Math.min(9, eventIconSize * 0.2)));
  const maxBarHeight = Math.max(10, eventAreaHeight / 2 - eventIconSize - eventIconGap);
  const visiblePoints = selectedFilter === 'ALL' ? points : points.filter((point) => point.eventType === selectedFilter);
  const totalMinutes = Math.max(
    selectedWindowMinutes,
    Math.ceil(Math.max(0, ...points.map((point) => point.minute), ...areaPoints.map((point) => point.minute))),
  );
  const effectiveViewportWidth = Math.max(1, chartViewportWidth);
  const chartContentWidth = Math.max(effectiveViewportWidth, (effectiveViewportWidth / selectedWindowMinutes) * totalMinutes);
  const minuteMarkers = buildMomentumMinuteMarkers(totalMinutes, selectedWindowMinutes);
  const homeAreaPaths = buildMomentumAreaPaths(areaPoints, totalMinutes, chartContentWidth, eventAreaHeight, 'team');
  const opponentAreaPaths = buildMomentumAreaPaths(areaPoints, totalMinutes, chartContentWidth, eventAreaHeight, 'opponent');

  function handleChartLayout(event: LayoutChangeEvent) {
    setChartViewportWidth(event.nativeEvent.layout.width);
  }

  return (
    <View
      className="overflow-hidden rounded-xl border px-3 py-2 justify-between"
      style={{
        backgroundColor: theme.surfaceCard,
        borderColor: theme.borderDefault,
        borderTopLeftRadius: connectedToTabs ? 0 : 12,
        borderTopRightRadius: connectedToTabs ? 0 : 12,
        height,
      }}
      {...hookProps('team-match-live-momentum')}
    >
      <View className="shrink-0" {...hookProps('team-match-live-momentum-header')}>
        <View className="flex-row items-center">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0, minWidth: 0, width: '100%' }}
            contentContainerStyle={{ alignItems: 'center', gap: 6 }}
            {...hookProps('team-match-live-momentum-filters')}
          >
            {MOMENTUM_FILTERS.map((filter) => {
              const isActive = filter.value === selectedFilter;
              return (
                <Pressable
                  accessibilityRole="button"
                  className="h-7 flex-row items-center gap-1 rounded-md border px-2"
                  key={filter.value}
                  onPress={() => setSelectedFilter(filter.value)}
                  style={{
                    backgroundColor: isActive ? theme.accentPrimary : theme.surfaceBase,
                    borderColor: theme.borderDefault,
                  }}
                  {...hookProps(`team-match-live-momentum-filter-${filter.value.toLowerCase()}`)}
                >
                  <MatchEventIcon
                    backgroundColor={isActive ? theme.accentPrimary : theme.surfaceBase}
                    color={isActive ? theme.accentOnPrimary : theme.textMuted}
                    name={filter.icon}
                    size={isCompact ? 14 : 16}
                  />
                  <Text className={`font-slab font-bold ${isCompact ? 'text-sm' : 'text-base'}`} style={{ color: isActive ? theme.accentOnPrimary : theme.textMuted }}>
                    {filter.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>

      <View className="overflow-hidden" onLayout={handleChartLayout} style={{ height: chartHeight }} {...hookProps('team-match-live-momentum-chart')}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="relative" style={{ height: chartHeight, width: chartContentWidth }} {...hookProps('team-match-live-momentum-chart-content')}>
            <View className="relative overflow-hidden" style={{ height: eventAreaHeight }} {...hookProps('team-match-live-momentum-event-area')}>
              <Svg height={eventAreaHeight} style={{ left: 0, position: 'absolute', top: 0 }} width={chartContentWidth}>
                {homeAreaPaths.map((path, index) => (
                  <Path d={path} fill={`${theme.accentPrimary}33`} key={`home-area-${index}`} />
                ))}
                {opponentAreaPaths.map((path, index) => (
                  <Path d={path} fill={`${theme.textMuted}40`} key={`opponent-area-${index}`} />
                ))}
              </Svg>
              <View className="absolute inset-x-0 top-1/2 h-[2px]" style={{ backgroundColor: `${theme.textMuted}80` }} />
              {minuteMarkers.map((minute) => (
                <View
                  className="absolute top-0 h-full border-l border-dashed"
                  key={minute}
                  style={{ borderColor: `${theme.textMuted}45`, left: `${(minute / totalMinutes) * 100}%` }}
                />
              ))}
              {visiblePoints.map((point) => {
                const isTeam = point.side === 'team';
                const barHeight = Math.max(10, point.value * maxBarHeight);
                const iconPosition = Math.max(0, barHeight - eventIconGap);
                const pointColor = isTeam ? theme.accentPrimary : point.eventType === 'FOULS' ? '#B74335' : theme.textMuted;
                const iconName = getMomentumPointIcon(point.eventType);
                return (
                  <View
                    className="absolute items-center"
                    key={point.id}
                    style={{
                      bottom: isTeam ? eventAreaHeight / 2 : undefined,
                      height: barHeight,
                      left: `${Math.min(99, (point.minute / totalMinutes) * 100)}%`,
                      marginLeft: -eventIconSize / 2,
                      top: isTeam ? undefined : eventAreaHeight / 2,
                      width: eventIconSize,
                    }}
                    {...hookProps(`team-match-live-momentum-point-${point.id}`)}
                  >
                    <View
                      className="h-full rounded-t"
                      style={{ backgroundColor: pointColor, width: eventBarWidth }}
                    />
                    <View
                      className="absolute items-center justify-center rounded-full border"
                      style={{
                        backgroundColor: theme.surfaceCard,
                        borderColor: pointColor,
                        bottom: isTeam ? iconPosition : undefined,
                        height: eventIconSize,
                        top: isTeam ? undefined : iconPosition,
                        width: eventIconSize,
                      }}
                    >
                      <MatchEventIcon backgroundColor={theme.surfaceCard} color={pointColor} name={iconName} size={eventGlyphSize} />
                    </View>
                  </View>
                );
              })}
            </View>
            <View className="relative" style={{ height: axisHeight }} {...hookProps('team-match-live-momentum-time-axis')}>
              {minuteMarkers.map((minute) => (
                <Text
                  className={`absolute top-0 font-slab ${isCompact ? 'text-sm' : 'text-base'}`}
                  key={`label-${minute}`}
                  style={{ color: theme.textMuted, left: `${(minute / totalMinutes) * 100}%` }}
                >
                  {formatMomentumMinuteLabel(minute)}
                </Text>
              ))}
            </View>
          </View>
        </ScrollView>
      </View>

      <View className="mt-1 flex-row items-center justify-between gap-3" {...hookProps('team-match-live-momentum-footer')}>
        <View className={`min-w-0 flex-1 flex-row items-center ${isCompact ? 'gap-3' : 'gap-5'}`} {...hookProps('team-match-live-momentum-legend')}>
          <MomentumLegend color={theme.accentPrimary} label={teamName} theme={theme} />
          <MomentumLegend color={theme.textMuted} label={opponentName} theme={theme} />
        </View>
        <View className="shrink-0 flex-row gap-1" {...hookProps('team-match-live-momentum-time-zoom')}>
          {MOMENTUM_WINDOWS.map((windowMinutes) => {
            const isActive = windowMinutes === selectedWindowMinutes;

            return (
              <Pressable
                accessibilityRole="button"
                className={`items-center rounded border ${isCompact ? 'min-w-[34px] px-1 py-0.5' : 'min-w-[38px] px-2 py-1'}`}
                key={windowMinutes}
                onPress={() => setSelectedWindowMinutes(windowMinutes)}
                style={{
                  backgroundColor: isActive ? theme.accentPrimary : theme.surfaceBase,
                  borderColor: theme.borderDefault,
                }}
              >
                <Text className={`font-slab font-bold ${isCompact ? 'text-sm' : 'text-base'}`} style={{ color: isActive ? theme.accentOnPrimary : theme.textMuted }}>
                  {windowMinutes}m
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

function MomentumLegend({ color, label, theme }: { color: string; label: string; theme: ReturnType<typeof resolveTeamExperienceTheme> }) {
  return (
    <View className="flex-row items-center gap-2">
      <View className="h-[5px] w-8 rounded-full" style={{ backgroundColor: color }} />
      <Text className="font-slab text-base font-bold" style={{ color: theme.textMuted }}>
        {label}
      </Text>
    </View>
  );
}

function resolveMatchCurrentClockSecond(events: DevMatchLiveMatchEvent[]) {
  if (!events.length) {
    return 0;
  }

  return Math.max(0, ...events.map((event) => event.clock_second));
}

function buildMomentumAreaPaths(
  areaPoints: DevMatchLiveMomentumAreaPoint[],
  totalMinutes: number,
  width: number,
  height: number,
  side: 'team' | 'opponent',
) {
  if (!areaPoints.length || totalMinutes <= 0 || width <= 0 || height <= 0) {
    return [];
  }

  const middleY = height / 2;
  const maxAreaHeight = Math.max(0, middleY - 4);
  const renderedPoints = areaPoints
    .slice()
    .sort((a, b) => a.minute - b.minute)
    .map((point) => {
      const x = Math.max(0, Math.min(width, (point.minute / totalMinutes) * width));
      const normalizedValue = side === 'team' ? Math.max(0, point.value) : Math.abs(Math.min(0, point.value));
      const y = side === 'team' ? middleY - normalizedValue * maxAreaHeight : middleY + normalizedValue * maxAreaHeight;

      return { normalizedValue, x, y };
    });

  if (!renderedPoints.some((point) => point.normalizedValue > 0.01)) {
    return [];
  }

  return [buildSmoothAreaPath(renderedPoints, middleY)];
}

function buildSmoothAreaPath(points: Array<{ x: number; y: number }>, baselineY: number) {
  if (!points.length) {
    return '';
  }

  const firstPoint = points[0];
  const lastPoint = points[points.length - 1];

  if (points.length === 1) {
    const halfWidth = 3;

    return [
      `M ${Math.max(0, firstPoint.x - halfWidth).toFixed(1)} ${baselineY.toFixed(1)}`,
      `L ${firstPoint.x.toFixed(1)} ${firstPoint.y.toFixed(1)}`,
      `L ${(firstPoint.x + halfWidth).toFixed(1)} ${baselineY.toFixed(1)}`,
      'Z',
    ].join(' ');
  }

  const commands = [
    `M ${firstPoint.x.toFixed(1)} ${baselineY.toFixed(1)}`,
    `L ${firstPoint.x.toFixed(1)} ${firstPoint.y.toFixed(1)}`,
  ];

  for (let index = 1; index < points.length; index += 1) {
    const beforePreviousPoint = points[Math.max(0, index - 2)];
    const previousPoint = points[index - 1];
    const point = points[index];
    const nextPoint = points[Math.min(points.length - 1, index + 1)];
    const controlPointOneX = previousPoint.x + (point.x - beforePreviousPoint.x) / 6;
    const controlPointOneY = previousPoint.y + (point.y - beforePreviousPoint.y) / 6;
    const controlPointTwoX = point.x - (nextPoint.x - previousPoint.x) / 6;
    const controlPointTwoY = point.y - (nextPoint.y - previousPoint.y) / 6;

    commands.push([
      'C',
      controlPointOneX.toFixed(1),
      controlPointOneY.toFixed(1),
      controlPointTwoX.toFixed(1),
      controlPointTwoY.toFixed(1),
      point.x.toFixed(1),
      point.y.toFixed(1),
    ].join(' '));
  }

  commands.push(`L ${lastPoint.x.toFixed(1)} ${baselineY.toFixed(1)}`);
  commands.push('Z');

  return commands.join(' ');
}

function buildMomentumMinuteMarkers(totalMinutes: number, windowMinutes: MomentumWindowMinutes) {
  const step = windowMinutes / 4;
  const markers: number[] = [];

  for (let minute = 0; minute <= totalMinutes; minute += step) {
    markers.push(Number(minute.toFixed(2)));
  }

  if (markers[markers.length - 1] !== totalMinutes) {
    markers.push(totalMinutes);
  }

  return markers;
}

function formatMomentumMinuteLabel(minute: number) {
  if (Number.isInteger(minute)) {
    return `${minute}’`;
  }

  const fullMinutes = Math.floor(minute);
  const seconds = Math.round((minute - fullMinutes) * 60);

  return `${fullMinutes}’${String(seconds).padStart(2, '0')}`;
}

function getMomentumPointIcon(eventType: DevMatchLiveMomentumEventType): MatchEventIconName {
  switch (eventType) {
    case 'GOALS':
      return 'goal';
    case 'SHOTS':
      return 'shot';
    case 'FOULS':
      return 'foul';
    case 'SAVES':
      return 'save';
    case 'DRIBBLES':
      return 'dribble';
    default:
      return 'all';
  }
}

function MatchLiveBenchPanel({
  cardGap,
  cardHeight,
  cardWidth,
  connectedToTabs = false,
  height,
  players,
  preferVerticalScroll = false,
  theme,
}: {
  cardGap: number;
  cardHeight: number;
  cardWidth: number;
  connectedToTabs?: boolean;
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
                <PreMatchPlayerFrameCard
                  avatarUrl={player.avatarUrl}
                  height={benchLayout.cardHeight}
                  hookId={`team-match-live-reserve-player-${player.memberId}`}
                  jerseyNumber={player.jerseyNumber}
                  key={player.memberId}
                  mutedWhenUnselected={false}
                  name={player.displayName}
                  positionLabels={player.positionLabels}
                  selected={false}
                  theme={theme}
                  usePrimaryFrameWhenUnselected
                  width={benchLayout.cardWidth}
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
                  <PreMatchPlayerFrameCard
                    avatarUrl={player.avatarUrl}
                    height={benchLayout.cardHeight}
                    hookId={`team-match-live-reserve-player-${player.memberId}`}
                    jerseyNumber={player.jerseyNumber}
                    key={player.memberId}
                    mutedWhenUnselected={false}
                    name={player.displayName}
                    positionLabels={player.positionLabels}
                    selected={false}
                    theme={theme}
                    usePrimaryFrameWhenUnselected
                    width={benchLayout.cardWidth}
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
                <PreMatchPlayerFrameCard
                  avatarUrl={player.avatarUrl}
                  height={benchLayout.cardHeight}
                  hookId={`team-match-live-reserve-player-${player.memberId}`}
                  jerseyNumber={player.jerseyNumber}
                  key={player.memberId}
                  mutedWhenUnselected={false}
                  name={player.displayName}
                  positionLabels={player.positionLabels}
                  selected={false}
                  theme={theme}
                  usePrimaryFrameWhenUnselected
                  width={benchLayout.cardWidth}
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

function resolveMatchLiveLayoutMode(isLandscape: boolean, isTabletLike: boolean): MatchLiveLayoutMode {
  if (isTabletLike) {
    return isLandscape ? 'tabletLandscape' : 'tabletPortrait';
  }

  return isLandscape ? 'phoneLandscape' : 'phonePortrait';
}

function buildMatchLiveScoreState(lineup: MatchLineup, events: DevMatchLiveMatchEvent[] = []): MatchLiveScoreState {
  if (events.length > 0) {
    return buildMatchLiveScoreStateFromEvents(events, {
      awayScore: lineup.match.away_score,
      homeScore: lineup.match.home_score,
      operationPhase: lineup.match.operation_phase,
    });
  }

  return {
    awayFouls: 0,
    awayScore: lineup.match.away_score,
    clockLabel: '--:--',
    homeFouls: 0,
    homeScore: lineup.match.home_score,
    periodLabel: resolveMatchLivePeriodLabel(lineup.match.operation_phase),
  };
}

function buildPendingMatchLiveScoreState(events: DevMatchLiveMatchEvent[] = []): MatchLiveScoreState {
  if (events.length > 0) {
    return buildMatchLiveScoreStateFromEvents(events, {
      awayScore: 0,
      homeScore: 0,
      operationPhase: null,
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
  fallback: { awayScore: number; homeScore: number; operationPhase: string | null },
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
  const currentClockSecond = resolveMatchCurrentClockSecond(events);
  const latestPeriodPhase = resolveLatestMatchEventPeriodPhase(events);

  return {
    awayFouls: score.awayFouls,
    awayScore: score.goalEventsCount > 0 ? score.awayScore : fallback.awayScore,
    clockLabel: currentClockSecond > 0 ? formatMatchClockLabel(currentClockSecond) : '--:--',
    homeFouls: score.homeFouls,
    homeScore: score.goalEventsCount > 0 ? score.homeScore : fallback.homeScore,
    periodLabel: latestPeriodPhase ? resolveMatchLivePeriodLabel(latestPeriodPhase) : resolveMatchLivePeriodLabel(fallback.operationPhase),
  };
}

function isGoalEvent(event: DevMatchLiveMatchEvent) {
  return event.event_type === 'GOAL' || (event.event_type === 'SHOT' && event.shot_outcome === 'GOAL');
}

function resolveCommittedFoulSide(event: DevMatchLiveMatchEvent) {
  if (event.metadata?.foul_context === 'SUFFERED') {
    return event.participant_side === 'HOME' ? 'OPPONENT' : 'HOME';
  }

  return event.participant_side;
}

function resolveLatestMatchEventPeriodPhase(events: DevMatchLiveMatchEvent[]) {
  const latestEvent = [...events]
    .filter((event) => event.period_phase)
    .sort((a, b) => a.clock_second - b.clock_second || a.event_order - b.event_order)
    .at(-1);

  return latestEvent?.period_phase ?? null;
}

function formatMatchClockLabel(clockSecond: number) {
  const safeClockSecond = Math.max(0, Math.floor(clockSecond));
  const minutes = Math.floor(safeClockSecond / 60);
  const seconds = safeClockSecond % 60;

  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function resolveMatchLivePeriodLabel(operationPhase: string | null) {
  if (operationPhase === 'FIRST_HALF') {
    return '1º tempo';
  }

  if (operationPhase === 'SECOND_HALF') {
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
