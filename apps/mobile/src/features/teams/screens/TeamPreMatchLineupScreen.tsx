import { Ionicons } from '@expo/vector-icons';
import { useMemo, useRef, useState, type RefObject } from 'react';
import { Image, Modal, PanResponder, Pressable, SafeAreaView, ScrollView, Text, View, type GestureResponderEvent, type ViewStyle } from 'react-native';

import { PerspectiveCourt, type PerspectiveCourtPlayer } from '../../../components/court/PerspectiveCourt';
import { CourtPlayerTokenVisual, type CourtPlayerTokenVisualSizing } from '../../../components/court/CourtPlayerToken';
import { resolveCourtArtworkColors } from '../../../components/court/courtArtworkColors';
import {
  getCourtQuadrant,
  isPointInsideBounds,
  screenPointToCourtPoint,
  type CourtOrientation,
  type CourtPoint,
  type CourtQuadrant,
} from '../../../components/court/courtPerspective';
import { DiagonalSectionTitleBar } from '../../../components/layout/DiagonalSectionTitleBar';
import { DiagonalBand } from '../../../components/layout/DiagonalBand';
import { AngledImage } from '../../../components/media/AngledImage';
import { BackCircleButton } from '../../../components/navigation/BackCircleButton';
import type { TeamExperienceTheme } from '../../../theme/teamExperienceTheme';
import { MatchupRibbon } from '../components/matchup/MatchupRibbon';
import { AngledPersonBanner } from '../components/prematch/AngledPersonBanner';
import { PreMatchPlayerFrameCard } from '../components/prematch/PreMatchPlayerFrameCard';
import { hookProps } from '../components/profile/teamProfileUtils';
import { usePreMatchResponsiveLayout, type PreMatchCourtOrientation, type PreMatchResponsiveLayout } from '../hooks/usePreMatchResponsiveLayout';
import { saveMatchLineup, type MatchLineup, type MatchLineupPlayerPayload } from '../services/teamMatchOperationService';
import type { TeamScheduleItem } from '../services/teamScheduleService';
import type { TeamRosterMember } from '../services/teamRosterService';
import type { TeamSummary } from '../services/teamService';
const fallbackPlayerAthleteImage = require('../../../assets/player-frames/fallback-player-athlete.png');
const LINEUP_SAVE_ERROR_COLOR = '#FF7B7B';

const webDragLockStyle = {
  overscrollBehavior: 'contain',
  touchAction: 'none',
  userSelect: 'none',
  WebkitUserSelect: 'none',
} as unknown as ViewStyle;

export type TeamPreMatchLineupPlayer = {
  avatarUrl: string | null;
  displayName: string;
  jerseyNumber: number;
  memberId: string;
  personId: string;
  playerId: string;
  positionLabels: string[];
};

type TeamPreMatchLineupScreenProps = {
  coach: TeamRosterMember | null;
  item: TeamScheduleItem;
  matchId: string;
  onBack: () => void;
  onContinue?: (lineup: MatchLineup) => void;
  onCreatePlayerPress?: () => void;
  players: TeamPreMatchLineupPlayer[];
  team: TeamSummary;
  theme: TeamExperienceTheme;
};

type LayoutBounds = {
  height: number;
  width: number;
  x: number;
  y: number;
};

type CourtPlayerPlacement = {
  courtX: number;
  courtY: number;
  quadrant: CourtQuadrant;
};

type DragPreview = {
  isGoalkeeper: boolean;
  player: TeamPreMatchLineupPlayer;
  x: number;
  y: number;
};

type GoalkeeperModalMode = 'suggest' | 'required';

type LineupInteractionProps = {
  benchDropRef: RefObject<View | null>;
  courtDropRef: RefObject<View | null>;
  onBenchLayout: () => void;
  onCourtLayout: () => void;
  onPlayerDragEnd: (playerId: string, screenPoint: CourtPoint) => void;
  onPlayerDragMove: (playerId: string, screenPoint: CourtPoint) => void;
  onPlayerDragStart: (playerId: string, screenPoint: CourtPoint) => void;
  draggingPlayerId: string | null;
};

export function TeamPreMatchLineupScreen({
  coach,
  item,
  matchId,
  onBack,
  onContinue,
  onCreatePlayerPress,
  players,
  team,
  theme,
}: TeamPreMatchLineupScreenProps) {
  const [tabletCourtOrientationOverride, setTabletCourtOrientationOverride] = useState<PreMatchCourtOrientation | null>(null);
  const [dragPreview, setDragPreview] = useState<DragPreview | null>(null);
  const [draggingPlayerId, setDraggingPlayerId] = useState<string | null>(null);
  const [confirmedGoalkeeperId, setConfirmedGoalkeeperId] = useState<string | null>(null);
  const [goalkeeperModalCandidateId, setGoalkeeperModalCandidateId] = useState<string | null>(null);
  const [goalkeeperModalMode, setGoalkeeperModalMode] = useState<GoalkeeperModalMode | null>(null);
  const [isSavingLineup, setIsSavingLineup] = useState(false);
  const [saveFeedbackMessage, setSaveFeedbackMessage] = useState<string | null>(null);
  const [selectedGoalkeeperId, setSelectedGoalkeeperId] = useState<string | null>(null);
  const [placedPlayers, setPlacedPlayers] = useState<Record<string, CourtPlayerPlacement>>({});
  const benchBoundsRef = useRef<LayoutBounds | null>(null);
  const benchDropRef = useRef<View>(null);
  const courtBoundsRef = useRef<LayoutBounds | null>(null);
  const courtDropRef = useRef<View>(null);
  const responsiveLayout = usePreMatchResponsiveLayout({ courtOrientationOverride: tabletCourtOrientationOverride });
  const courtOrientation: CourtOrientation = responsiveLayout.court.orientation;
  const courtTokenVisualSizing = resolvePreMatchCourtTokenVisualSizing(responsiveLayout.sizing);
  const playersById = useMemo(() => new Map(players.map((player) => [player.memberId, player])), [players]);
  const benchPlayers = useMemo(() => players.filter((player) => !placedPlayers[player.memberId]), [placedPlayers, players]);
  const courtPlayers = useMemo(() => buildCourtPlayers(players, placedPlayers, confirmedGoalkeeperId), [confirmedGoalkeeperId, placedPlayers, players]);
  const minimumLineupPlayers = getMinimumLineupPlayers(item.modality);
  const hasMinimumLineupPlayers = courtPlayers.length >= minimumLineupPlayers;
  const goalkeeperModalPlayers = useMemo(
    () => sortGoalkeeperModalPlayers(players.filter((player) => placedPlayers[player.memberId])),
    [placedPlayers, players],
  );
  const goalkeeperModalCandidate = goalkeeperModalCandidateId ? playersById.get(goalkeeperModalCandidateId) ?? null : null;
  const interactions: LineupInteractionProps = {
    benchDropRef,
    courtDropRef,
    onBenchLayout: measureBenchBounds,
    onCourtLayout: measureCourtBounds,
    onPlayerDragEnd: handlePlayerDragEnd,
    onPlayerDragMove: handlePlayerDragMove,
    onPlayerDragStart: handlePlayerDragStart,
    draggingPlayerId,
  };

  function toggleTabletCourtOrientation() {
    setTabletCourtOrientationOverride((current) => {
      const activeOrientation = current ?? responsiveLayout.court.orientation;

      return activeOrientation === 'horizontal' ? 'vertical' : 'horizontal';
    });
  }

  function measureBenchBounds() {
    measureBounds(benchDropRef, (bounds) => {
      benchBoundsRef.current = bounds;
    });
  }

  function measureCourtBounds() {
    measureBounds(courtDropRef, (bounds) => {
      courtBoundsRef.current = bounds;
    });
  }

  function handlePlayerDragStart(playerId: string, screenPoint: CourtPoint) {
    const player = playersById.get(playerId);

    if (!player) {
      return;
    }

    setDragPreview({ isGoalkeeper: playerId === confirmedGoalkeeperId, player, x: screenPoint.x, y: screenPoint.y });
    setDraggingPlayerId(playerId);
  }

  function handlePlayerDragMove(playerId: string, screenPoint: CourtPoint) {
    const player = playersById.get(playerId);

    if (!player) {
      return;
    }

    setDragPreview({ isGoalkeeper: playerId === confirmedGoalkeeperId, player, x: screenPoint.x, y: screenPoint.y });
    setDraggingPlayerId(playerId);
  }

  function handlePlayerDragEnd(playerId: string, screenPoint: CourtPoint) {
    const wasPlaced = Boolean(placedPlayers[playerId]);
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
      const nextPlacement = {
        courtX: courtPoint.x,
        courtY: courtPoint.y,
        quadrant: getCourtQuadrant(courtPoint),
      };

      setPlacedPlayers((current) => ({
        ...current,
        [playerId]: nextPlacement,
      }));

      if (!wasPlaced && !confirmedGoalkeeperId && isGoalkeeperCandidate(playersById.get(playerId) ?? null)) {
        openGoalkeeperModal('suggest', playerId);
      }

      return;
    }

    if (isPointInsideBounds(screenPoint, benchBoundsRef.current)) {
      setPlacedPlayers((current) => {
        const next = { ...current };
        delete next[playerId];

        return next;
      });

      if (confirmedGoalkeeperId === playerId) {
        setConfirmedGoalkeeperId(null);
      }
    }
  }

  function openGoalkeeperModal(mode: GoalkeeperModalMode, candidateId: string | null = null) {
    setGoalkeeperModalMode(mode);
    setGoalkeeperModalCandidateId(candidateId);
    setSelectedGoalkeeperId(candidateId);
  }

  function closeGoalkeeperModal() {
    setGoalkeeperModalMode(null);
    setGoalkeeperModalCandidateId(null);
    setSelectedGoalkeeperId(null);
  }

  function confirmGoalkeeper(playerId: string | null = selectedGoalkeeperId, shouldContinue = false) {
    if (!playerId) {
      return;
    }

    setConfirmedGoalkeeperId(playerId);
    const nextPlacedPlayers = buildGoalkeeperPlacedPlayers(placedPlayers, playerId);

    setPlacedPlayers(nextPlacedPlayers);
    closeGoalkeeperModal();

    if (shouldContinue) {
      void saveAndContinue(playerId, nextPlacedPlayers);
    }
  }

  async function saveAndContinue(goalkeeperId: string = confirmedGoalkeeperId ?? '', lineupPlacedPlayers = placedPlayers) {
    if (!hasMinimumLineupPlayers) {
      return;
    }

    if (!goalkeeperId) {
      openGoalkeeperModal('required', null);
      return;
    }

    try {
      setIsSavingLineup(true);
      setSaveFeedbackMessage(null);

      const lineup = await saveMatchLineup(matchId, {
        confirmedCoachPersonId: coach?.personId ?? null,
        players: buildLineupSavePlayers(players, lineupPlacedPlayers, goalkeeperId),
        startersCount: minimumLineupPlayers,
      });

      onContinue?.(lineup);
    } catch (error) {
      console.warn('Could not save match lineup.', error);
      setSaveFeedbackMessage('Não foi possível salvar a escalação agora.');
    } finally {
      setIsSavingLineup(false);
    }
  }

  function handleContinuePress() {
    void saveAndContinue();
  }

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: theme.surfaceBase }} {...hookProps('team-pre-match-lineup-screen')}>
      {responsiveLayout.layoutMode === 'phoneLandscape' ? (
        <LandscapeLineupLayout
          coach={coach}
          continueDisabled={!hasMinimumLineupPlayers || isSavingLineup}
          courtPlayers={courtPlayers}
          item={item}
          onBack={onBack}
          onContinue={handleContinuePress}
          onCreatePlayerPress={onCreatePlayerPress}
          players={benchPlayers}
          responsiveLayout={responsiveLayout}
          interactions={interactions}
          team={team}
          theme={theme}
        />
      ) : responsiveLayout.layoutMode === 'tablet' ? (
        <TabletLineupLayout
          courtPlayers={courtPlayers}
          continueDisabled={!hasMinimumLineupPlayers || isSavingLineup}
          item={item}
          onBack={onBack}
          onContinue={handleContinuePress}
          onCreatePlayerPress={onCreatePlayerPress}
          players={benchPlayers}
          responsiveLayout={responsiveLayout}
          onToggleCourtOrientation={toggleTabletCourtOrientation}
          interactions={interactions}
          team={team}
          theme={theme}
        />
      ) : (
        <PortraitLineupLayout
          courtPlayers={courtPlayers}
          continueDisabled={!hasMinimumLineupPlayers || isSavingLineup}
          item={item}
          onBack={onBack}
          onContinue={handleContinuePress}
          onCreatePlayerPress={onCreatePlayerPress}
          players={benchPlayers}
          responsiveLayout={responsiveLayout}
          interactions={interactions}
          team={team}
          theme={theme}
        />
      )}
      {dragPreview ? <LineupDragPreview preview={dragPreview} sizing={courtTokenVisualSizing} theme={theme} /> : null}
      <GoalkeeperSelectionModal
        candidate={goalkeeperModalCandidate}
        mode={goalkeeperModalMode}
        onClose={closeGoalkeeperModal}
        onConfirm={() => confirmGoalkeeper(selectedGoalkeeperId, goalkeeperModalMode === 'required')}
        onConfirmCandidate={() => confirmGoalkeeper(goalkeeperModalCandidateId)}
        onSelect={setSelectedGoalkeeperId}
        players={goalkeeperModalPlayers}
        selectedPlayerId={selectedGoalkeeperId}
        theme={theme}
      />
      {saveFeedbackMessage ? (
        <View className="absolute bottom-4 left-4 right-4 rounded-lg border px-4 py-3" style={{ backgroundColor: theme.surfaceCard, borderColor: LINEUP_SAVE_ERROR_COLOR }}>
          <Text className="text-center text-sm font-bold" style={{ color: LINEUP_SAVE_ERROR_COLOR }}>
            {saveFeedbackMessage}
          </Text>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

function TabletLineupLayout({
  continueDisabled,
  courtPlayers,
  interactions,
  item,
  onBack,
  onContinue,
  onCreatePlayerPress,
  onToggleCourtOrientation,
  players,
  responsiveLayout,
  team,
  theme,
}: {
  continueDisabled: boolean;
  courtPlayers: PerspectiveCourtPlayer[];
  interactions: LineupInteractionProps;
  item: TeamScheduleItem;
  onBack: () => void;
  onContinue?: () => void;
  onCreatePlayerPress?: () => void;
  onToggleCourtOrientation: () => void;
  players: TeamPreMatchLineupPlayer[];
  responsiveLayout: PreMatchResponsiveLayout;
  team: TeamSummary;
  theme: TeamExperienceTheme;
}) {
  const { sizing } = responsiveLayout;
  const courtTokenVisualSizing = resolvePreMatchCourtTokenVisualSizing(sizing);
  // const responsiveLayout = usePreMatchResponsiveLayout();
  
  return (
    <View className="flex-1 items-center" {...hookProps('team-pre-match-lineup-container-tablet')}>
      <View className="w-full flex-1" style={{  }} {...hookProps('team-pre-match-lineup-container-tablet-shell')}>
        <View className="relative z-10" style={{ backgroundColor: theme.surfaceBase }}>
          <View className="min-h-[54px] items-center justify-between px-5 py-2 flex-row mb-2" {...hookProps('team-pre-match-lineup-container-tablet-header')}>
            <BackCircleButton className="" onPress={onBack} theme={theme} {...hookProps('team-pre-match-lineup-button-back')} />
            <View className="items-center">
              <Text className="font-slab text-4xl uppercase" numberOfLines={1} style={{ color: theme.accentPrimary }}>
                {resolveCompetitionLabel(item)}
              </Text>
              <Text className="font-slab text-base font-bold leading-4" style={{ color: theme.accentPrimary }}>
                {formatMatchDate(item.matchDate)} - {item.timeLabel}
              </Text>
            </View>
            <Pressable
              accessibilityLabel="Adicionar jogador"
              accessibilityRole="button"
              className="h-[42px] w-[42px] items-center justify-center rounded-lg border"
              onPress={onCreatePlayerPress}
              style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
              {...hookProps('team-pre-match-lineup-tablet-button-add-player')}
            >
              <Ionicons color={theme.accentPrimary} name="person-add-outline" size={22} />
            </Pressable>
          </View>

          <MatchupRibbon
            barHeight={70}
            crestBorderColor={theme.accentPrimary}
            crestBorderWidth={3}
            crestSize={80}
            hookId="team-pre-match-lineup-tablet-matchup-ribbon"
            leftCrestUrl={team.crest_url}
            leftLabel={team.name}
            nameTextClassName="font-slab text-3xl uppercase font-bold leading-5"
            rightCrestUrl={item.opponentCrestUrl}
            rightLabel={item.opponent}
            theme={theme}
          />

          <DiagonalSectionTitleBar
            label="Titulares"
            bandColor={theme.surfaceBase}
            backgroundColor={theme.surfaceCard}
            centerWidth={125}
            height={30}
            hookId="team-pre-match-lineup-tablet-container-title"
            leftBandHookId="team-pre-match-lineup-tablet-title-left-band"
            rightBandHookId="team-pre-match-lineup-tablet-title-right-band"
            textClassName="text-center font-slab text-xl font-bold uppercase"
            textColor={theme.textPrimary}
          />
        </View>

        <View
          className="relative items-center justify-center z-10"
          style={{ height: responsiveLayout.court.availableHeight + sizing.courtVerticalPadding, paddingVertical: sizing.courtVerticalPadding / 2 }}
          {...hookProps('team-pre-match-lineup-tablet-container-court')}
        >
          <Pressable
            accessibilityLabel="Alternar orientação da quadra"
            accessibilityRole="button"
            className="absolute right-4 top-4 z-20 h-[42px] w-[42px] items-center justify-center rounded-lg border"
            onPress={onToggleCourtOrientation}
            style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
            {...hookProps('team-pre-match-lineup-tablet-button-toggle-court-orientation')}
          >
            <Ionicons
              color={theme.accentPrimary}
              name={responsiveLayout.court.orientation === 'horizontal' ? 'phone-portrait-outline' : 'phone-landscape-outline'}
              size={22}
            />
          </Pressable>
          <View
            ref={interactions.courtDropRef}
            onLayout={interactions.onCourtLayout}
            style={{ height: responsiveLayout.court.height, width: responsiveLayout.court.width }}
          >
            <PerspectiveCourt
              badgeFontSize={courtTokenVisualSizing.badgeFontSize}
              badgeSize={courtTokenVisualSizing.badgeSize}
              courtColors={resolveCourtArtworkColors()}
              hiddenPlayerId={interactions.draggingPlayerId}
              hookId="team-pre-match-lineup-court"
              onPlayerDragEnd={interactions.onPlayerDragEnd}
              onPlayerDragMove={interactions.onPlayerDragMove}
              onPlayerDragStart={interactions.onPlayerDragStart}
              orientation={responsiveLayout.court.orientation}
              players={courtPlayers}
              style={{ height: '100%', width: '100%' }}
              theme={theme}
              tokenSize={courtTokenVisualSizing.tokenSize}
            />
          </View>
        </View>

        <DiagonalSectionTitleBar
          label="Elenco"
          bandColor={theme.surfaceBase}
          backgroundColor={theme.surfaceCard}
          centerWidth={125}
          height={30}
          hookId="team-pre-match-lineup-tablet-container-bench-title"
          leftBandHookId="team-pre-match-lineup-tablet-bench-title-left-band"
          rightBandHookId="team-pre-match-lineup-tablet-bench-title-right-band"
          textClassName="text-center font-slab text-xl font-bold uppercase"
          textColor={theme.textPrimary}
        />

        <PlayerBenchStrip
          cardHeight={sizing.benchCardHeight}
          cardWidth={sizing.benchCardWidth}
          compact
          containerHeight={sizing.benchContainerHeight}
          gap={sizing.benchCardGap}
          mutedWhenUnselected={false}
          containerRef={interactions.benchDropRef}
          draggingPlayerId={interactions.draggingPlayerId}
          onLayout={interactions.onBenchLayout}
          onPlayerDragEnd={interactions.onPlayerDragEnd}
          onPlayerDragMove={interactions.onPlayerDragMove}
          onPlayerDragStart={interactions.onPlayerDragStart}
          paddingHorizontal={sizing.benchPaddingHorizontal}
          players={players}
          theme={theme}
        />

        <View className="mt-auto px-5 pb-4 pt-2 items-center" {...hookProps('team-pre-match-lineup-tablet-container-action')}>
          <View className="w-[170px]">
            <FixedContinueButton disabled={continueDisabled} embedded onPress={onContinue} theme={theme} />
          </View>
        </View>
      </View>
    </View>
  );
}

function PortraitLineupLayout({
  continueDisabled,
  courtPlayers,
  interactions,
  item,
  onBack,
  onContinue,
  onCreatePlayerPress,
  players,
  responsiveLayout,
  team,
  theme,
}: {
  continueDisabled: boolean;
  courtPlayers: PerspectiveCourtPlayer[];
  interactions: LineupInteractionProps;
  item: TeamScheduleItem;
  onBack: () => void;
  onContinue?: () => void;
  onCreatePlayerPress?: () => void;
  players: TeamPreMatchLineupPlayer[];
  responsiveLayout: PreMatchResponsiveLayout;
  team: TeamSummary;
  theme: TeamExperienceTheme;
}) {
  const { sizing } = responsiveLayout;
  const courtTokenVisualSizing = resolvePreMatchCourtTokenVisualSizing(sizing);

  return (
    <View className="flex-1" {...hookProps('team-pre-match-lineup-container-portrait')}>
      <View className="relative z-10" style={{ backgroundColor: theme.surfaceBase }}>
        <View className="min-h-[54px] items-center justify-between px-5 py-2 flex-row" {...hookProps('team-pre-match-lineup-container-header')}>
          <BackCircleButton className="" onPress={onBack} theme={theme} {...hookProps('team-pre-match-lineup-button-back')} />
          <View className="items-center">
            <Text className="font-slab text-4xl uppercase" numberOfLines={1} style={{ color: theme.accentPrimary }}>
              {resolveCompetitionLabel(item)}
            </Text>
            <Text className="font-slab text-base font-bold leading-4" style={{ color: theme.accentPrimary }}>
              {formatMatchDate(item.matchDate)} - {item.timeLabel}
            </Text>
          </View>
          <Pressable
            accessibilityLabel="Adicionar jogador"
            accessibilityRole="button"
            className="h-[42px] w-[42px] items-center justify-center rounded-lg border"
            onPress={onCreatePlayerPress}
            style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
            {...hookProps('team-pre-match-lineup-button-add-player')}
          >
            <Ionicons color={theme.accentPrimary} name="person-add-outline" size={22} />
          </Pressable>
        </View>

        <MatchupRibbon
          barHeight={48}
          crestBorderColor={theme.accentPrimary}
          crestBorderWidth={3}
          crestSize={60}
          hookId="team-pre-match-lineup-matchup-ribbon"
          leftCrestUrl={team.crest_url}
          leftLabel={team.name}
          nameTextClassName="font-slab text-lg font-bold leading-5 uppercase"
          // nameWidth={96}
          rightCrestUrl={item.opponentCrestUrl}
          rightLabel={item.opponent}
          theme={theme}
        />

        <DiagonalSectionTitleBar 
          label="Titulares" 
          bandColor={theme.surfaceBase}
          backgroundColor={theme.surfaceCard}
          centerWidth={125}
          height={30}
          hookId="team-pre-match-lineup-container-title"
          leftBandHookId="team-pre-match-lineup-title-left-band"
          rightBandHookId="team-pre-match-lineup-title-right-band"
          textClassName="text-center font-slab text-xl font-bold uppercase"
          textColor={theme.textPrimary}
        />
      </View>

      <View
        className="items-center justify-center px-4 z-10"
        style={{ height: responsiveLayout.court.availableHeight + sizing.courtVerticalPadding, paddingVertical: sizing.courtVerticalPadding / 2 }}
        {...hookProps('team-pre-match-lineup-container-court')}
      >
        <View
          ref={interactions.courtDropRef}
          onLayout={interactions.onCourtLayout}
          style={{ height: responsiveLayout.court.height, width: responsiveLayout.court.width }}
        >
          <PerspectiveCourt
            badgeFontSize={courtTokenVisualSizing.badgeFontSize}
            badgeSize={courtTokenVisualSizing.badgeSize}
            courtColors={resolveCourtArtworkColors()}
            hiddenPlayerId={interactions.draggingPlayerId}
            hookId="team-pre-match-lineup-court"
            onPlayerDragEnd={interactions.onPlayerDragEnd}
            onPlayerDragMove={interactions.onPlayerDragMove}
            onPlayerDragStart={interactions.onPlayerDragStart}
            orientation={responsiveLayout.court.orientation}
            players={courtPlayers}
            style={{ height: '100%', width: '100%' }}
            theme={theme}
            tokenSize={courtTokenVisualSizing.tokenSize}
          />
        </View>
      </View>

      <DiagonalSectionTitleBar 
        label="Elenco" 
        bandColor={theme.surfaceBase}
        backgroundColor={theme.surfaceCard}
        centerWidth={125}
        height={30}
        hookId="team-pre-match-lineup-container-bench-title"
        leftBandHookId="team-pre-match-lineup-bench-title-left-band"
        rightBandHookId="team-pre-match-lineup-bench-title-right-band"
        textClassName="text-center font-slab text-xl font-bold uppercase"
        textColor={theme.textPrimary}
      />
      <PlayerBenchStrip
        cardHeight={sizing.benchCardHeight}
        cardWidth={sizing.benchCardWidth}
        containerHeight={sizing.benchContainerHeight}
        gap={sizing.benchCardGap}
        containerRef={interactions.benchDropRef}
        draggingPlayerId={interactions.draggingPlayerId}
        onLayout={interactions.onBenchLayout}
        onPlayerDragEnd={interactions.onPlayerDragEnd}
        onPlayerDragMove={interactions.onPlayerDragMove}
        onPlayerDragStart={interactions.onPlayerDragStart}
        paddingHorizontal={sizing.benchPaddingHorizontal}
        players={players}
        theme={theme}
      />

      <View className="px-5 pb-5 pt-3" style={{ backgroundColor: 'rgba(10, 10, 10, 0.86)' }} {...hookProps('team-pre-match-lineup-container-fixed-action')}>
        <FixedContinueButton disabled={continueDisabled} embedded onPress={onContinue} theme={theme} />
      </View>
    </View>
  );
}

function LandscapeLineupLayout({
  coach,
  continueDisabled,
  courtPlayers,
  interactions,
  item,
  onBack,
  onContinue,
  onCreatePlayerPress,
  players,
  responsiveLayout,
  team,
  theme,
}: {
  coach: TeamRosterMember | null;
  continueDisabled: boolean;
  courtPlayers: PerspectiveCourtPlayer[];
  interactions: LineupInteractionProps;
  item: TeamScheduleItem;
  onBack: () => void;
  onContinue?: () => void;
  onCreatePlayerPress?: () => void;
  players: TeamPreMatchLineupPlayer[];
  responsiveLayout: PreMatchResponsiveLayout;
  team: TeamSummary;
  theme: TeamExperienceTheme;
}) {
  const { sizing } = responsiveLayout;
  const courtTokenVisualSizing = resolvePreMatchCourtTokenVisualSizing(sizing);

  return (
    <View className="flex-1 flex-row" {...hookProps('team-pre-match-lineup-container-landscape')}>
      <View className="w-[320px]" style={{ backgroundColor: theme.surfaceBase, width: sizing.sidePanelWidth }} {...hookProps('team-pre-match-lineup-container-side-panel')}>
        <View className="h-[44px] flex-row items-center gap-3 pl-4 my-3" {...hookProps('team-pre-match-lineup-container-side-header')}>
          <BackCircleButton onPress={onBack} theme={theme} {...hookProps('team-pre-match-lineup-button-back')} />
          <Pressable
            accessibilityLabel="Adicionar jogador"
            accessibilityRole="button"
            className="h-[42px] w-[42px] items-center justify-center rounded-lg border"
            onPress={onCreatePlayerPress}
            style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
            {...hookProps('team-pre-match-lineup-landscape-button-add-player')}
          >
            <Ionicons color={theme.accentPrimary} name="person-add-outline" size={22} />
          </Pressable>
        </View>

        <LandscapeCompetitionBanner item={item} theme={theme} />
        <LandscapeTeamMatchup item={item} team={team} theme={theme} />
        <LandscapeCoachPanel coach={coach} theme={theme} />
      </View>

      <View className="min-w-0 flex-1" {...hookProps('team-pre-match-lineup-container-main-landscape')}>
        <View
          className="items-center justify-center px-1 z-10"
          style={{ height: responsiveLayout.court.availableHeight }}
          {...hookProps('team-pre-match-lineup-container-court')}
        >
          <View
            ref={interactions.courtDropRef}
            onLayout={interactions.onCourtLayout}
            style={{ height: responsiveLayout.court.height, width: responsiveLayout.court.width }}
          >
            <PerspectiveCourt
              badgeFontSize={courtTokenVisualSizing.badgeFontSize}
              badgeSize={courtTokenVisualSizing.badgeSize}
              courtColors={resolveCourtArtworkColors()}
              hiddenPlayerId={interactions.draggingPlayerId}
              hookId="team-pre-match-lineup-court"
              onPlayerDragEnd={interactions.onPlayerDragEnd}
              onPlayerDragMove={interactions.onPlayerDragMove}
              onPlayerDragStart={interactions.onPlayerDragStart}
              orientation={responsiveLayout.court.orientation}
              players={courtPlayers}
              style={{ height: '100%', width: '100%' }}
              theme={theme}
              tokenSize={courtTokenVisualSizing.tokenSize}
            />
          </View>
        </View>
        <PlayerBenchStrip
          cardHeight={sizing.benchCardHeight}
          cardWidth={sizing.benchCardWidth}
          compact
          containerHeight={sizing.benchContainerHeight}
          gap={sizing.benchCardGap}
          mutedWhenUnselected={false}
          containerRef={interactions.benchDropRef}
          draggingPlayerId={interactions.draggingPlayerId}
          onLayout={interactions.onBenchLayout}
          onPlayerDragEnd={interactions.onPlayerDragEnd}
          onPlayerDragMove={interactions.onPlayerDragMove}
          onPlayerDragStart={interactions.onPlayerDragStart}
          paddingHorizontal={sizing.benchPaddingHorizontal}
          players={players}
          theme={theme}
        />
      </View>

      <View className="absolute bottom-3 left-[75px] w-[170px]">
        <FixedContinueButton disabled={continueDisabled} embedded onPress={onContinue} theme={theme} />
      </View>
    </View>
  );
}

function LandscapeCompetitionBanner({ item, theme }: { item: TeamScheduleItem; theme: TeamExperienceTheme }) {
  return (
    <View className="h-[66px] flex-row" {...hookProps('team-pre-match-lineup-landscape-container-competition')}>
      <View className="min-w-0 flex-1 items-center justify-center" style={{ backgroundColor: theme.accentPrimary }}>
        <Text className="font-slab text-3xl uppercase " numberOfLines={1} style={{ color: theme.accentOnPrimary }}>
          {resolveCompetitionLabel(item).toUpperCase()}
        </Text>
        <Text className="font-slab text-lg leading-4" style={{ color: theme.accentOnPrimary }}>
          {formatMatchDate(item.matchDate)} - {item.timeLabel}
        </Text>
      </View>
      <DiagonalBand
        bodyColor={theme.accentPrimary}
        cutColor={theme.surfaceBase}
        diagonalWidth={24}
        edgeColor={theme.accentPrimary}
        height={66}
        hookId="team-pre-match-lineup-landscape-competition-edge"
        rightInclined
        rightDirection="in"
      />
    </View>
  );
}

function LandscapeTeamMatchup({
  item,
  team,
  theme,
}: {
  item: TeamScheduleItem;
  team: TeamSummary;
  theme: TeamExperienceTheme;
}) {
  return (
    <View
      className="h-[126px] flex-row items-start justify-center gap-3 px-5 mt-3"
      {...hookProps('team-pre-match-lineup-landscape-matchup-ribbon')}
    >
      <LandscapeTeamBadge crestUrl={team.crest_url} hookId="team-pre-match-lineup-landscape-home-team" label={team.name} side="left" theme={theme} />
      <Text className="font-slab text-4xl uppercase leading-8" style={{ color: theme.accentPrimary }}>
        X
      </Text>
      <LandscapeTeamBadge crestUrl={item.opponentCrestUrl} hookId="team-pre-match-lineup-landscape-away-team" label={item.opponent} side="right" theme={theme} />
    </View>
  );
}

function LandscapeTeamBadge({
  crestUrl,
  hookId,
  label,
  side,
  theme,
}: {
  crestUrl?: string | null;
  hookId: string;
  label: string;
  side: 'left' | 'right';
  theme: TeamExperienceTheme;
}) {
  return (
    <View className="w-[108px] items-center" {...hookProps(hookId)}>
      <AngledImage
        backgroundColor="#FFFFFF"
        fallback={<Ionicons color={theme.accentPrimary} name="shield-outline" size={28} />}
        height={78}
        imageStyle={{ height: '100%', width: '100%' }}
        imageUri={crestUrl}
        leftBorderColor={theme.accentPrimary}
        leftBorderWidth={3}
        resizeMode="contain"
        rightBorderColor={theme.accentPrimary}
        rightBorderWidth={3}
        skewDeg={9}
        testID={`${hookId}-crest`}
        tiltDirection={side === 'left' ? 'left' : 'right'}
        width={68}
      />
      <Text className="font-slab mt-2 text-center text-xl font-bold uppercase leading-5" numberOfLines={2} style={{ color: theme.accentPrimary }}>
        {label.toUpperCase()}
      </Text>
    </View>
  );
}

function LandscapeCoachPanel({ coach, theme }: { coach: TeamRosterMember | null; theme: TeamExperienceTheme }) {
  return (
    <View className="pt-1" {...hookProps('team-pre-match-lineup-landscape-container-coach-panel')}>

      <View className="h-[28px] flex-row pe-5" {...hookProps('team-pre-match-lineup-landscape-container-title')}>
        <View className="min-w-0 flex-1 items-center justify-center" style={{ backgroundColor: theme.surfaceCard }}>
          <Text className="font-slab text-xl uppercase mt-0.5" numberOfLines={1} style={{ color: theme.accentPrimary }}>
            Escalação
          </Text>
        </View>
        <DiagonalBand
          bodyColor={theme.surfaceCard}
          cutColor={theme.surfaceBase}
          diagonalWidth={8}
          edgeColor={theme.textMuted}
          height={28}
          hookId="team-pre-match-lineup-landscape-competition-edge"
          rightInclined
          rightDirection="in"
        />
      </View>

      <View className="pl-3 pr-3.5" {...hookProps('team-pre-match-lineup-container-coach')}>
        <AngledPersonBanner
          avatarHeight={40}
          avatarTiltDirection="left"
          avatarUrl={coach?.avatarUrl}
          avatarWidth={45}
          bannerColor="#3A3A3A"
          bannerHeight={40}
          edgeColor={theme.textMuted}
          hookId="team-pre-match-lineup-card-coach"
          showActionButton={false}
          subtitle="Técnico"
          title={coach?.displayName ?? 'Técnico não configurado'}
          theme={theme}
          titleClassName="font-slab text-xl font-bold uppercase leading-4"
          subtitleClassName="font-slab text-lg font-bold uppercase  leading-4"
        />
      </View>
    </View>
  );
}

function PlayerBenchStrip({
  compact = false,
  cardHeight,
  cardWidth,
  containerRef,
  containerHeight,
  draggingPlayerId,
  gap,
  mutedWhenUnselected,
  onLayout,
  onPlayerDragEnd,
  onPlayerDragMove,
  onPlayerDragStart,
  paddingHorizontal,
  players,
  theme,
}: {
  compact?: boolean;
  cardHeight?: number;
  cardWidth?: number;
  containerRef?: RefObject<View | null>;
  containerHeight?: number;
  draggingPlayerId?: string | null;
  gap?: number;
  mutedWhenUnselected?: boolean;
  onLayout?: () => void;
  onPlayerDragEnd?: (playerId: string, screenPoint: CourtPoint) => void;
  onPlayerDragMove?: (playerId: string, screenPoint: CourtPoint) => void;
  onPlayerDragStart?: (playerId: string, screenPoint: CourtPoint) => void;
  paddingHorizontal?: number;
  players: TeamPreMatchLineupPlayer[];
  theme: TeamExperienceTheme;
}) {
  const shouldMuteUnselected = mutedWhenUnselected ?? false;
  const resolvedCardHeight = cardHeight ?? (compact ? 150 : 176);
  const resolvedCardWidth = cardWidth ?? (compact ? 102 : 119);

  return (
    <View
      className={compact ? 'py-1' : 'py-3'}
      onLayout={onLayout}
      ref={containerRef}
      style={{ backgroundColor: theme.surfaceBase, height: containerHeight }}
      {...hookProps('team-pre-match-lineup-container-bench')}
    >
      <ScrollView
        contentContainerStyle={{
          gap: gap ?? (compact ? 10 : 12),
          paddingHorizontal: paddingHorizontal ?? (compact ? 8 : 16),
        }}
        horizontal
        showsHorizontalScrollIndicator={false}
      >
        {players.map((player) => (
          <DraggableBenchPlayer
            cardHeight={resolvedCardHeight}
            cardWidth={resolvedCardWidth}
            hookId={`team-pre-match-lineup-bench-player-${player.memberId}`}
            isHidden={player.memberId === draggingPlayerId}
            key={player.memberId}
            mutedWhenUnselected={shouldMuteUnselected}
            onDragEnd={onPlayerDragEnd}
            onDragMove={onPlayerDragMove}
            onDragStart={onPlayerDragStart}
            player={player}
            theme={theme}
          />
        ))}
      </ScrollView>
    </View>
  );
}

function DraggableBenchPlayer({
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
  onDragEnd?: (playerId: string, screenPoint: CourtPoint) => void;
  onDragMove?: (playerId: string, screenPoint: CourtPoint) => void;
  onDragStart?: (playerId: string, screenPoint: CourtPoint) => void;
  player: TeamPreMatchLineupPlayer;
  theme: TeamExperienceTheme;
}) {
  const panResponder = PanResponder.create({
    onMoveShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponderCapture: () => true,
    onPanResponderGrant: (event: GestureResponderEvent) => {
      onDragStart?.(player.memberId, { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY });
    },
    onPanResponderMove: (event: GestureResponderEvent) => {
      onDragMove?.(player.memberId, { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY });
    },
    onPanResponderRelease: (event: GestureResponderEvent) => {
      onDragEnd?.(player.memberId, { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY });
    },
    onPanResponderTerminate: (event: GestureResponderEvent) => {
      onDragEnd?.(player.memberId, { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY });
    },
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
    onStartShouldSetPanResponder: () => Boolean(onDragEnd),
    onStartShouldSetPanResponderCapture: () => Boolean(onDragEnd),
  });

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

function GoalkeeperSelectionModal({
  candidate,
  mode,
  onClose,
  onConfirm,
  onConfirmCandidate,
  onSelect,
  players,
  selectedPlayerId,
  theme,
}: {
  candidate: TeamPreMatchLineupPlayer | null;
  mode: GoalkeeperModalMode | null;
  onClose: () => void;
  onConfirm: () => void;
  onConfirmCandidate: () => void;
  onSelect: (playerId: string) => void;
  players: TeamPreMatchLineupPlayer[];
  selectedPlayerId: string | null;
  theme: TeamExperienceTheme;
}) {
  const visible = Boolean(mode);
  const isSuggestMode = mode === 'suggest';
  const canConfirm = isSuggestMode ? Boolean(candidate) : Boolean(selectedPlayerId);

  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View className="flex-1 items-center justify-center bg-black/75 px-4" {...hookProps('team-pre-match-lineup-goalkeeper-modal-overlay')}>
        <View
          className="w-full max-w-[430px] overflow-hidden rounded-xl border"
          style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault, maxHeight: '86%' }}
          {...hookProps('team-pre-match-lineup-goalkeeper-modal-card')}
        >
          <View className="flex-row items-start justify-between gap-3 px-4 pt-4" {...hookProps('team-pre-match-lineup-goalkeeper-modal-header')}>
            <View className="h-10 w-10" />
            <View className="min-w-0 flex-1">
              <Text className="text-center font-slab text-4xl uppercase" style={{ color: theme.accentPrimary }}>
                Goleiro
              </Text>
            </View>
            <Pressable accessibilityRole="button" className="h-10 w-10 items-center justify-center rounded-lg" onPress={onClose} {...hookProps('team-pre-match-lineup-goalkeeper-modal-button-close')}>
              <Ionicons color={theme.accentPrimary} name="close" size={22} />
            </Pressable>
          </View>

          {isSuggestMode ? (
            <View className="gap-4 p-4" {...hookProps('team-pre-match-lineup-goalkeeper-modal-suggestion')}>
              <Text className="text-base leading-5" style={{ color: theme.textMuted }}>
                Este atleta tem posicao de goleiro configurada para este jogo. Confirmar como goleiro da partida?
              </Text>
              {candidate ? (
                <GoalkeeperPlayerOption
                  onPress={() => onSelect(candidate.memberId)}
                  player={candidate}
                  selected
                  theme={theme}
                />
              ) : null}
            </View>
          ) : (
            <>
              <View className="px-4 pt-3" {...hookProps('team-pre-match-lineup-goalkeeper-modal-required-message')}>
                <Text className="text-base leading-5" style={{ color: theme.textMuted }}>
                  Um goleiro precisa ser configurado para a partida.
                </Text>
              </View>
              <ScrollView
                contentContainerStyle={{ paddingBottom: 96 }}
                showsVerticalScrollIndicator={false}
                {...hookProps('team-pre-match-lineup-goalkeeper-modal-list')}
              >
                <View className="gap-2 p-4">
                  {players.map((player) => (
                    <GoalkeeperPlayerOption
                      key={player.memberId}
                      onPress={() => onSelect(player.memberId)}
                      player={player}
                      selected={selectedPlayerId === player.memberId}
                      theme={theme}
                    />
                  ))}
                </View>
              </ScrollView>
            </>
          )}

          <View
            className="flex-row gap-2 px-4 pb-5 pt-3"
            style={{ backgroundColor: `${theme.surfaceCard}F2` }}
            {...hookProps('team-pre-match-lineup-goalkeeper-modal-actions')}
          >
            <Pressable
              accessibilityRole="button"
              className="min-h-[54px] flex-1 items-center justify-center rounded-xl border px-4"
              onPress={onClose}
              style={{ borderColor: theme.borderDefault }}
              {...hookProps('team-pre-match-lineup-goalkeeper-modal-button-cancel')}
            >
              <Text className="text-base font-bold uppercase" style={{ color: theme.accentPrimary }}>
                {isSuggestMode ? 'Nao' : 'Cancelar'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              className="min-h-[54px] flex-1 flex-row items-center justify-center gap-2 rounded-xl px-4"
              disabled={!canConfirm}
              onPress={isSuggestMode ? onConfirmCandidate : onConfirm}
              style={{
                backgroundColor: canConfirm ? theme.accentPrimary : theme.surfaceCard,
                opacity: canConfirm ? 1 : 0.55,
              }}
              {...hookProps('team-pre-match-lineup-goalkeeper-modal-button-confirm')}
            >
              <Ionicons color={canConfirm ? theme.accentOnPrimary : theme.textMuted} name="checkmark-circle-outline" size={20} />
              <Text className="text-base font-bold uppercase" style={{ color: canConfirm ? theme.accentOnPrimary : theme.textMuted }}>
                Confirmar
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function GoalkeeperPlayerOption({
  onPress,
  player,
  selected,
  theme,
}: {
  onPress: () => void;
  player: TeamPreMatchLineupPlayer;
  selected: boolean;
  theme: TeamExperienceTheme;
}) {
  const isCandidate = isGoalkeeperCandidate(player);

  return (
    <Pressable
      accessibilityRole="button"
      className="min-h-[76px] flex-row items-center gap-3 rounded-xl border px-3 py-3"
      onPress={onPress}
      style={{
        backgroundColor: selected ? `${theme.accentPrimary}1F` : theme.surfaceBase,
        borderColor: selected ? theme.accentPrimary : theme.borderDefault,
        borderWidth: selected ? 2 : 1,
      }}
      {...hookProps(`team-pre-match-lineup-goalkeeper-modal-player-${player.memberId}`)}
    >
      <View
        className="items-center justify-center overflow-hidden rounded-full border"
        style={{
          backgroundColor: theme.surfaceCard,
          borderColor: isCandidate ? theme.accentPrimary : theme.borderDefault,
          height: 54,
          width: 54,
        }}
      >
        <Image
          resizeMode="cover"
          source={player.avatarUrl ? { uri: player.avatarUrl } : fallbackPlayerAthleteImage}
          style={{ height: '100%', width: '100%' }}
        />
      </View>
      <View className="min-w-0 flex-1">
        <View className="flex-row items-center gap-2">
          <Text className="font-slab text-xl font-bold uppercase leading-5" numberOfLines={1} style={{ color: theme.textPrimary }}>
            {player.displayName}
          </Text>
          <View className="items-center justify-center rounded-full px-2 py-0.5" style={{ backgroundColor: theme.accentPrimary }}>
            <Text className="text-xs font-bold" style={{ color: theme.accentOnPrimary }}>
              {player.jerseyNumber}
            </Text>
          </View>
        </View>
        <View className="mt-1 flex-row flex-wrap gap-1">
          {player.positionLabels.map((positionLabel) => (
            <View
              className="rounded px-2 py-0.5"
              key={positionLabel}
              style={{ backgroundColor: positionLabel === 'GOL' ? `${theme.accentPrimary}2E` : theme.surfaceCard }}
            >
              <Text className="text-xs font-bold uppercase" style={{ color: positionLabel === 'GOL' ? theme.accentPrimary : theme.textMuted }}>
                {positionLabel}
              </Text>
            </View>
          ))}
        </View>
      </View>
      {selected ? <Ionicons color={theme.accentPrimary} name="checkmark-circle" size={24} /> : null}
    </Pressable>
  );
}

function FixedContinueButton({
  disabled = false,
  embedded = false,
  onPress,
  theme,
}: {
  disabled?: boolean;
  embedded?: boolean;
  onPress?: () => void;
  theme: TeamExperienceTheme;
}) {
  const content = (
    <Pressable
      accessibilityRole="button"
      className={`${embedded ? 'min-h-[46px]' : 'min-h-[58px]'} flex-row items-center justify-center gap-2 rounded-lg px-4`}
      disabled={disabled}
      onPress={onPress}
      style={{ backgroundColor: disabled ? theme.surfaceCard : theme.accentPrimary, opacity: disabled ? 0.55 : 1 }}
      {...hookProps('team-pre-match-lineup-button-continue')}
    >
      {/*<Ionicons color={theme.accentOnPrimary} name="checkmark-circle-outline" size={18} />*/}
      <Text className="text-lg font-bold uppercase leading-6" style={{ color: disabled ? theme.textMuted : theme.accentOnPrimary }}>
        Continuar
      </Text>
    </Pressable>
  );

  if (embedded) {
    return content;
  }

  return (
    <View className="absolute inset-x-0 bottom-0 px-5 pb-5 pt-3" style={{ backgroundColor: 'rgba(10, 10, 10, 0.86)' }} {...hookProps('team-pre-match-lineup-container-fixed-action')}>
      {content}
    </View>
  );
}

function LineupDragPreview({
  preview,
  sizing,
  theme,
}: {
  preview: DragPreview;
  sizing: CourtPlayerTokenVisualSizing;
  theme: TeamExperienceTheme;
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
      {...hookProps('team-pre-match-lineup-drag-preview')}
    >
      <CourtPlayerTokenVisual
        badgeFontSize={sizing.badgeFontSize}
        badgeSize={sizing.badgeSize}
        player={{
          avatarUrl: preview.player.avatarUrl,
          id: preview.player.memberId,
          isGoalkeeper: preview.isGoalkeeper,
          label: String(preview.player.jerseyNumber),
          name: preview.player.displayName,
        }}
        theme={theme}
        tokenSize={sizing.tokenSize}
      />
    </View>
  );
}

function buildCourtPlayers(
  players: TeamPreMatchLineupPlayer[],
  placedPlayers: Record<string, CourtPlayerPlacement>,
  confirmedGoalkeeperId: string | null,
): PerspectiveCourtPlayer[] {
  return players.reduce<PerspectiveCourtPlayer[]>((courtPlayers, player) => {
    const placement = placedPlayers[player.memberId];

    if (!placement) {
      return courtPlayers;
    }

    courtPlayers.push({
        avatarUrl: player.avatarUrl,
        courtX: placement.courtX,
        courtY: placement.courtY,
        id: player.memberId,
        isGoalkeeper: player.memberId === confirmedGoalkeeperId,
        label: String(player.jerseyNumber),
        name: player.displayName,
        quadrant: placement.quadrant,
      });

    return courtPlayers;
  }, []);
}

function buildLineupSavePlayers(
  players: TeamPreMatchLineupPlayer[],
  placedPlayers: Record<string, CourtPlayerPlacement>,
  confirmedGoalkeeperId: string,
): MatchLineupPlayerPayload[] {
  return players.map((player) => {
    const placement = placedPlayers[player.memberId] ?? null;
    const isStarter = Boolean(placement);
    const isGoalkeeper = player.memberId === confirmedGoalkeeperId;

    return {
      initialPosition: placement
        ? {
            x: placement.courtX,
            y: placement.courtY,
          }
        : null,
      isGoalkeeper,
      isStarter,
      isTeamPlayer: true,
      playerId: player.playerId,
      positionCodes: isGoalkeeper ? ['GOALKEEPER'] : [],
      shirtNumber: player.jerseyNumber,
      teamMemberId: player.memberId,
    };
  });
}

function sortGoalkeeperModalPlayers(players: TeamPreMatchLineupPlayer[]) {
  return [...players].sort((firstPlayer, secondPlayer) => {
    const firstIsGoalkeeper = isGoalkeeperCandidate(firstPlayer);
    const secondIsGoalkeeper = isGoalkeeperCandidate(secondPlayer);

    if (firstIsGoalkeeper !== secondIsGoalkeeper) {
      return firstIsGoalkeeper ? -1 : 1;
    }

    return firstPlayer.displayName.localeCompare(secondPlayer.displayName, 'pt-BR');
  });
}

function isGoalkeeperCandidate(player: TeamPreMatchLineupPlayer | null) {
  return Boolean(player?.positionLabels.some((positionLabel) => positionLabel.trim().toUpperCase() === 'GOL'));
}

function buildGoalkeeperPlacedPlayers(placedPlayers: Record<string, CourtPlayerPlacement>, playerId: string) {
  if (!placedPlayers[playerId]) {
    return placedPlayers;
  }

  return {
    ...placedPlayers,
    [playerId]: getDefaultGoalkeeperPlacement(),
  };
}

function getDefaultGoalkeeperPlacement(): CourtPlayerPlacement {
  const point = { courtX: 50, courtY: 91 };

  return {
    ...point,
    quadrant: getCourtQuadrant({ x: point.courtX, y: point.courtY }),
  };
}

function resolvePreMatchCourtTokenVisualSizing(sizing: PreMatchResponsiveLayout['sizing']): CourtPlayerTokenVisualSizing {
  return {
    badgeFontSize: sizing.courtBadgeFontSize ?? Math.round(sizing.courtBadgeSize * 0.75),
    badgeSize: sizing.courtBadgeSize,
    tokenSize: sizing.courtTokenSize,
  };
}

function measureBounds(ref: RefObject<View | null>, onMeasure: (bounds: LayoutBounds) => void) {
  requestAnimationFrame(() => {
    ref.current?.measureInWindow((x, y, width, height) => {
      onMeasure({ height, width, x, y });
    });
  });
}

function getStarterPreviewCount(modality: TeamScheduleItem['modality']) {
  if (modality === 'FIELD') {
    return 11;
  }

  if (modality === 'SOCIETY') {
    return 6;
  }

  return 5;
}

function getMinimumLineupPlayers(modality: TeamScheduleItem['modality']) {
  return getStarterPreviewCount(modality);
}

function resolveCompetitionLabel(item: TeamScheduleItem) {
  return item.title.replace(' confirmado', '') || 'Pre-jogo';
}

function formatMatchDate(matchDate: string) {
  return matchDate.split('-').reverse().join('/');
}
