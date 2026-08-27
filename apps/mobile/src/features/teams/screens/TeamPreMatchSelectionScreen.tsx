import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, SafeAreaView, ScrollView, Text, TextInput, View } from 'react-native';

import { DiagonalSectionTitleBar } from '../../../components/layout/DiagonalSectionTitleBar';
import { BackCircleButton } from '../../../components/navigation/BackCircleButton';
import { PersonAvatarSummary } from '../../../components/person/PersonAvatarSummary';
import {
  QuickPersonFlow,
  INITIAL_QUICK_PERSON_DRAFT,
  type QuickPersonDraft,
  type QuickPersonSearchCandidate,
} from '../../../components/person/QuickPersonFlow';
import type { TeamExperienceTheme } from '../../../theme/teamExperienceTheme';
import { MatchupRibbon } from '../components/matchup/MatchupRibbon';
import { AngledPersonBanner } from '../components/prematch/AngledPersonBanner';
import { PreMatchPlayerFrameCard } from '../components/prematch/PreMatchPlayerFrameCard';
import { hookProps } from '../components/profile/teamProfileUtils';
import { usePreMatchResponsiveLayout } from '../hooks/usePreMatchResponsiveLayout';
import type { MatchLineup } from '../services/teamMatchOperationService';
import type { ScheduleAttendanceMember, TeamScheduleItem } from '../services/teamScheduleService';
import { createQuickTeamRosterPerson, searchQuickPersonCandidates, type TeamRosterMember } from '../services/teamRosterService';
import type { TeamSquad, TeamSummary } from '../services/teamService';
import * as teamRosterPresentation from '../utils/teamRosterPresentation';
import { TeamPreMatchLineupScreen, type TeamPreMatchLineupPlayer } from './TeamPreMatchLineupScreen';

export type PreMatchFrameType = 'UNIQUE_FRAME' | 'SECOND_FRAME' | 'FIRST_FRAME';

type TeamPreMatchSelectionScreenProps = {
  frameType: PreMatchFrameType;
  initialLineupOpen?: boolean;
  item: TeamScheduleItem;
  matchId: string;
  onBack: () => void;
  onContinue?: (lineup: MatchLineup) => void;
  onRosterChanged?: () => void | Promise<void>;
  rosterMembers: TeamRosterMember[];
  squad: TeamSquad | null;
  squads: TeamSquad[];
  team: TeamSummary;
  theme: TeamExperienceTheme;
};

type PreMatchPlayerItem = {
  attendanceStatus: ScheduleAttendanceMember['responseStatus'];
  avatarUrl: string | null;
  currentFrame: boolean;
  displayName: string;
  jerseyNumber: number | null;
  memberId: string;
  personId: string;
  playerId: string | null;
  positionLabels: string[];
};

const PRE_MATCH_BOTTOM_ACTION_HEIGHT = 86;
const COACH_SELECTION_BOTTOM_ACTION_HEIGHT = 92;
const JERSEY_NUMBER_MODAL_BOTTOM_ACTION_HEIGHT = 92;

export function TeamPreMatchSelectionScreen({
  frameType,
  initialLineupOpen = false,
  item,
  matchId,
  onBack,
  onContinue,
  onRosterChanged,
  rosterMembers,
  squad,
  squads,
  team,
  theme,
}: TeamPreMatchSelectionScreenProps) {
  const responsiveLayout = usePreMatchResponsiveLayout();
  const selectedSquadId = squad?.id ?? null;
  const rosterFrameType = mapPreMatchFrameToRosterFrame(frameType);
  const coach = useMemo(
    () =>
      teamRosterPresentation.getFrameHeadCoachMembers(
        rosterMembers,
        item.modality,
        rosterFrameType,
        squads,
        selectedSquadId,
      )[0] ?? null,
    [item.modality, rosterFrameType, rosterMembers, selectedSquadId, squads],
  );
  const [selectedCoachMemberId, setSelectedCoachMemberId] = useState<string | null>(null);
  const [draftCoachMemberId, setDraftCoachMemberId] = useState<string | null>(null);
  const [isCoachModalOpen, setIsCoachModalOpen] = useState(false);
  const selectedCoach = useMemo(
    () => rosterMembers.find((member) => member.id === selectedCoachMemberId) ?? coach,
    [coach, rosterMembers, selectedCoachMemberId],
  );
  const coachSelectionMembers = useMemo(
    () =>
      buildCoachSelectionMembers({
        frameType: rosterFrameType,
        item,
        rosterMembers,
        scheduleSquad: squad,
        selectedSquadId,
        squads,
      }),
    [item, rosterFrameType, rosterMembers, selectedSquadId, squad, squads],
  );
  const playerItems = useMemo(
    () =>
      buildPreMatchPlayerItems({
        frameType: rosterFrameType,
        item,
        rosterMembers,
        selectedSquadId,
        squads,
      }),
    [item, rosterFrameType, rosterMembers, selectedSquadId, squads],
  );
  const [selectedMemberIds, setSelectedMemberIds] = useState<Set<string>>(() => buildInitialSelectedMemberIds(playerItems));
  const [confirmedJerseyNumbersByMemberId, setConfirmedJerseyNumbersByMemberId] = useState<Record<string, number>>(() =>
    buildConfirmedJerseyNumbers(playerItems, selectedMemberIds),
  );
  const [draftJerseyNumbersByMemberId, setDraftJerseyNumbersByMemberId] = useState<Record<string, string>>({});
  const [jerseyNumberFeedbackMessage, setJerseyNumberFeedbackMessage] = useState<string | null>(null);
  const [isJerseyNumberModalOpen, setIsJerseyNumberModalOpen] = useState(false);
  const [isLineupScreenOpen, setIsLineupScreenOpen] = useState(initialLineupOpen);
  const [isQuickAddPlayerOpen, setIsQuickAddPlayerOpen] = useState(false);
  const [isQuickAddPlayerSaving, setIsQuickAddPlayerSaving] = useState(false);
  const [quickAddPlayerFeedbackMessage, setQuickAddPlayerFeedbackMessage] = useState<string | null>(null);
  const quickAddPlayerInitialDraft = useMemo(
    () => buildPreMatchQuickPlayerDraft({ frameType: rosterFrameType, item, squad }),
    [item, rosterFrameType, squad],
  );

  useEffect(() => {
    const nextSelectedMemberIds = buildInitialSelectedMemberIds(playerItems);

    setSelectedMemberIds(nextSelectedMemberIds);
    setConfirmedJerseyNumbersByMemberId(buildConfirmedJerseyNumbers(playerItems, nextSelectedMemberIds));
    setDraftJerseyNumbersByMemberId({});
    setJerseyNumberFeedbackMessage(null);
    setIsJerseyNumberModalOpen(false);
    setIsLineupScreenOpen(initialLineupOpen);
  }, [frameType, initialLineupOpen, item.id, playerItems]);

  const selectedPlayersMissingJerseyNumber = useMemo(
    () =>
      playerItems.filter((player) =>
        selectedMemberIds.has(player.memberId)
        && !resolvePlayerJerseyNumber(player, confirmedJerseyNumbersByMemberId),
      ),
    [confirmedJerseyNumbersByMemberId, playerItems, selectedMemberIds],
  );
  const lineupPlayers = useMemo(
    () => buildLineupPlayers(playerItems, selectedMemberIds, confirmedJerseyNumbersByMemberId),
    [confirmedJerseyNumbersByMemberId, playerItems, selectedMemberIds],
  );
  const unavailableQuickAddShirtNumbers = useMemo(
    () => buildUnavailableQuickAddShirtNumbers(playerItems, selectedMemberIds, confirmedJerseyNumbersByMemberId),
    [confirmedJerseyNumbersByMemberId, playerItems, selectedMemberIds],
  );
  const handleSearchQuickAddCandidates = useMemo(
    () => (query: string) => searchQuickPersonCandidates(team.id, query),
    [team.id],
  );

  function togglePlayer(memberId: string) {
    setSelectedMemberIds((current) => {
      const next = new Set(current);

      if (next.has(memberId)) {
        next.delete(memberId);
      } else {
        next.add(memberId);
      }

      return next;
    });
  }

  function openCoachModal() {
    setDraftCoachMemberId(selectedCoach?.id ?? null);
    setIsCoachModalOpen(true);
  }

  function closeCoachModal() {
    setIsCoachModalOpen(false);
  }

  function confirmCoachSelection() {
    if (!draftCoachMemberId) {
      return;
    }

    setSelectedCoachMemberId(draftCoachMemberId);
    setIsCoachModalOpen(false);
  }

  function handleContinuePress() {
    if (selectedPlayersMissingJerseyNumber.length) {
      setJerseyNumberFeedbackMessage(null);
      setDraftJerseyNumbersByMemberId(
        Object.fromEntries(
          selectedPlayersMissingJerseyNumber.map((player) => [
            player.memberId,
            confirmedJerseyNumbersByMemberId[player.memberId]?.toString() ?? '',
          ]),
        ),
      );
      setIsJerseyNumberModalOpen(true);
      return;
    }

    setIsLineupScreenOpen(true);
  }

  function updateDraftJerseyNumber(memberId: string, value: string) {
    const numericValue = value.replace(/\D/g, '').slice(0, 3);

    setJerseyNumberFeedbackMessage(null);
    setDraftJerseyNumbersByMemberId((current) => ({
      ...current,
      [memberId]: numericValue,
    }));
  }

  function confirmMissingJerseyNumbers() {
    const nextNumbers = { ...confirmedJerseyNumbersByMemberId };

    for (const player of selectedPlayersMissingJerseyNumber) {
      const parsedNumber = Number(draftJerseyNumbersByMemberId[player.memberId]);

      if (!Number.isInteger(parsedNumber) || parsedNumber <= 0) {
        setJerseyNumberFeedbackMessage(`Informe um numero valido para ${player.displayName}.`);
        return;
      }

      nextNumbers[player.memberId] = parsedNumber;
    }

    const conflict = findSelectedJerseyNumberConflict(
      playerItems,
      selectedMemberIds,
      nextNumbers,
      new Set(selectedPlayersMissingJerseyNumber.map((player) => player.memberId)),
    );

    if (conflict) {
      setJerseyNumberFeedbackMessage(
        `A camisa ${conflict.jerseyNumber} ja esta sendo usada por ${conflict.ownerName}. Escolha outro numero para ${conflict.duplicateName}.`,
      );
      return;
    }

    setConfirmedJerseyNumbersByMemberId(nextNumbers);
    setJerseyNumberFeedbackMessage(null);
    setIsJerseyNumberModalOpen(false);
    setIsLineupScreenOpen(true);
  }

  function openQuickAddPlayerModal() {
    setQuickAddPlayerFeedbackMessage(null);
    setIsQuickAddPlayerOpen(true);
  }

  function closeQuickAddPlayerModal() {
    if (isQuickAddPlayerSaving) {
      return;
    }

    setIsQuickAddPlayerOpen(false);
    setQuickAddPlayerFeedbackMessage(null);
  }

  async function handleSaveQuickAddPlayer(draft: QuickPersonDraft) {
    const fullName = draft.fullName.trim();
    const nickname = draft.nickname.trim();

    if (!fullName && !nickname) {
      setQuickAddPlayerFeedbackMessage('Preencha ao menos nome ou apelido para cadastrar o jogador.');
      return;
    }

    if (!draft.addAsPlayer && !draft.addAsCommittee) {
      setQuickAddPlayerFeedbackMessage('Selecione jogador ou comissão para cadastrar no pré-jogo.');
      return;
    }

    if (draft.addAsPlayer && !draft.shirtNumber.trim()) {
      setQuickAddPlayerFeedbackMessage('Informe o número da camisa para usar este jogador no pré-jogo.');
      return;
    }

    if (draft.selectedTeamMemberId) {
      setSelectedMemberIds((current) => new Set(current).add(draft.selectedTeamMemberId as string));

      if (draft.addAsPlayer) {
        const parsedNumber = Number(draft.shirtNumber);

        if (Number.isInteger(parsedNumber) && parsedNumber > 0) {
          setConfirmedJerseyNumbersByMemberId((current) => ({
            ...current,
            [draft.selectedTeamMemberId as string]: parsedNumber,
          }));
        }
      }

      setIsQuickAddPlayerOpen(false);
      setQuickAddPlayerFeedbackMessage(null);
      return;
    }

    if (draft.isGuestPlayer) {
      setQuickAddPlayerFeedbackMessage('Jogador avulso já está marcado no fluxo, mas a persistência avulsa da partida ainda precisa do contrato operacional.');
      return;
    }

    try {
      setIsQuickAddPlayerSaving(true);
      setQuickAddPlayerFeedbackMessage(null);

      await createQuickTeamRosterPerson(team.id, {
        addAsCommittee: draft.addAsCommittee,
        addAsDirector: false,
        addAsPlayer: draft.addAsPlayer,
        avatarUploadToken: draft.avatarUploadToken,
        dominantFoot: draft.dominantFoot,
        fullName,
        gender: draft.gender,
        modality: draft.addAsPlayer ? item.modality : null,
        nickname,
        positionCodes: draft.addAsPlayer ? draft.positionCodes : [],
        selectedPersonId: draft.selectedPersonId,
        selectedPlayerId: draft.selectedPlayerId,
        shirtNumber: draft.addAsPlayer ? draft.shirtNumber : null,
        sportContexts: draft.addAsPlayer ? draft.sportContexts : {},
      });

      await onRosterChanged?.();
      setIsQuickAddPlayerOpen(false);
      setQuickAddPlayerFeedbackMessage(null);
    } catch (error) {
      console.warn('Could not save pre-match quick player.', error);
      setQuickAddPlayerFeedbackMessage('Não foi possível salvar o jogador agora.');
    } finally {
      setIsQuickAddPlayerSaving(false);
    }
  }

  if (isLineupScreenOpen) {
    return (
      <>
      <TeamPreMatchLineupScreen
        coach={selectedCoach}
        item={item}
        matchId={matchId}
        onBack={() => setIsLineupScreenOpen(false)}
        onContinue={onContinue}
        onCreatePlayerPress={openQuickAddPlayerModal}
        players={lineupPlayers}
        team={team}
        theme={theme}
      />
      <PreMatchQuickAddPlayerModal
        activeSquad={squad}
        initialDraft={quickAddPlayerInitialDraft}
        isSaving={isQuickAddPlayerSaving}
        message={quickAddPlayerFeedbackMessage}
        onClose={closeQuickAddPlayerModal}
        onSearchCandidates={handleSearchQuickAddCandidates}
        onSubmit={handleSaveQuickAddPlayer}
        searchCandidates={[]}
        team={team}
        theme={theme}
        unavailableShirtNumbers={unavailableQuickAddShirtNumbers}
        visible={isQuickAddPlayerOpen}
      />
      </>
    );
  }

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: theme.surfaceBase }} {...hookProps('team-pre-match-selection-screen')}>
      <View className="flex-1 items-center" {...hookProps('team-pre-match-selection-container-main')}>
        <View
          className="w-full flex-1"
          style={{ maxWidth: responsiveLayout.layoutMode === 'tablet' ? responsiveLayout.sizing.shellMaxWidth : undefined }}
          {...hookProps('team-pre-match-selection-container-responsive-shell')}
        >
        <View className="z-10" style={{ backgroundColor: theme.surfaceBase }} {...hookProps('team-pre-match-selection-container-header')}>
          <View className="min-h-[52px] flex-row items-center px-5 py-2">
            <BackCircleButton onPress={onBack} theme={theme} {...hookProps('team-pre-match-selection-button-back')} />
            <View className="min-w-0 flex-1 items-center">
              <Text className="font-slab text-4xl uppercase " numberOfLines={1} style={{ color: theme.accentPrimary }}>
                {resolvePreMatchCompetitionLabel(item)}
              </Text>
              <Text className="font-slab text-base font-bold leading-4" style={{ color: theme.accentPrimary }}>
                {item.matchDate.split('-').reverse().join('/')} - {item.timeLabel}
              </Text>
            </View>
            <Pressable
              accessibilityLabel="Adicionar jogador"
              accessibilityRole="button"
              className="h-[42px] w-[42px] items-center justify-center rounded-lg border"
              onPress={openQuickAddPlayerModal}
              style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
              {...hookProps('team-pre-match-selection-button-add-player')}
            >
              <Ionicons color={theme.accentPrimary} name="person-add-outline" size={22} />
            </Pressable>
          </View>

          <MatchupRibbon
            crestBorderColor={theme.accentPrimary}
            crestBorderWidth={3}
            crestSize={60}
            hookId="team-pre-match-selection-matchup-ribbon"
            leftCrestUrl={team.crest_url}
            leftLabel={team.name}
            nameTextClassName="font-slab text-base font-bold leading-5"
            rightCrestUrl={item.opponentCrestUrl}
            rightLabel={item.opponent}
            theme={theme}
          />

          <DiagonalSectionTitleBar
            label="Pre-seleção"
            bandColor={theme.surfaceBase}
            backgroundColor={theme.surfaceCard}
            centerWidth={125}
            height={30}
            hookId="team-pre-match-selection-container-title"
            leftBandHookId="team-pre-match-selection-title-left-band"
            rightBandHookId="team-pre-match-selection-title-right-band"
            textClassName="text-center font-slab text-xl font-bold uppercase"
            textColor={theme.textPrimary}
          />
        </View>

        <ScrollView
          contentContainerStyle={{ paddingBottom: PRE_MATCH_BOTTOM_ACTION_HEIGHT + 20 }}
          showsVerticalScrollIndicator={false}
          {...hookProps('team-pre-match-selection-container-scroll')}
        >
          <View className="gap-5 px-5 pt-5" {...hookProps('team-pre-match-selection-container-content')}>
            <View className="w-full" {...hookProps('team-pre-match-selection-container-content')}>
              <CoachBanner coach={selectedCoach} onEditPress={openCoachModal} theme={theme} />
            </View>

            <View className="flex-row flex-wrap justify-center gap-x-6 gap-y-5" {...hookProps('team-pre-match-selection-container-player-grid')}>
              {playerItems.length ? (
                playerItems.map((player) => (
                  <View className="h-[176px] w-[119px]" key={player.memberId}>
                    <PreMatchPlayerFrameCard
                      avatarUrl={player.avatarUrl}
                      hookId={`team-pre-match-selection-player-${player.memberId}`}
                      jerseyNumber={resolvePlayerJerseyNumber(player, confirmedJerseyNumbersByMemberId)}
                      name={player.displayName}
                      onPress={() => togglePlayer(player.memberId)}
                      positionLabels={player.positionLabels}
                      selected={selectedMemberIds.has(player.memberId)}
                      theme={theme}
                      width={119}
                      height={176}
                    />
                  </View>
                ))
              ) : (
                <View className="min-h-[160px] w-full items-center justify-center rounded-xl border px-4" style={{ borderColor: theme.borderDefault }}>
                  <Ionicons color={theme.accentPrimary} name="people-outline" size={32} />
                  <Text className="mt-2 text-center text-lg font-bold" style={{ color: theme.textPrimary }}>
                    Nenhum jogador encontrado para este contexto
                  </Text>
                </View>
              )}
            </View>
          </View>
        </ScrollView>

        <View
          className="absolute inset-x-0 bottom-0 px-4 pb-5 pt-3"
          style={{ backgroundColor: `${theme.surfaceBase}E6` }}
          {...hookProps('team-pre-match-selection-container-fixed-action')}
        >
          <Pressable
            accessibilityRole="button"
            className="min-h-[58px] flex-row items-center justify-center rounded-xl px-4"
            onPress={handleContinuePress}
            style={{ backgroundColor: theme.accentPrimary }}
            {...hookProps('team-pre-match-selection-button-continue')}
          >
            <Text className="text-lg font-bold uppercase leading-6" style={{ color: theme.accentOnPrimary }}>
              Continuar
            </Text>
          </Pressable>
        </View>

        <CoachSelectionModal
          members={coachSelectionMembers}
          onClose={closeCoachModal}
          onConfirm={confirmCoachSelection}
          onSelect={setDraftCoachMemberId}
          selectedMemberId={draftCoachMemberId}
          theme={theme}
          visible={isCoachModalOpen}
        />
        <JerseyNumberRequiredModal
          draftNumbersByMemberId={draftJerseyNumbersByMemberId}
          message={jerseyNumberFeedbackMessage}
          onChangeNumber={updateDraftJerseyNumber}
          onClose={() => {
            setJerseyNumberFeedbackMessage(null);
            setIsJerseyNumberModalOpen(false);
          }}
          onConfirm={confirmMissingJerseyNumbers}
          players={selectedPlayersMissingJerseyNumber}
          theme={theme}
          visible={isJerseyNumberModalOpen}
        />
        <PreMatchQuickAddPlayerModal
          activeSquad={squad}
          initialDraft={quickAddPlayerInitialDraft}
          isSaving={isQuickAddPlayerSaving}
          message={quickAddPlayerFeedbackMessage}
          onClose={closeQuickAddPlayerModal}
          onSearchCandidates={handleSearchQuickAddCandidates}
          onSubmit={handleSaveQuickAddPlayer}
          searchCandidates={[]}
          team={team}
          theme={theme}
          unavailableShirtNumbers={unavailableQuickAddShirtNumbers}
          visible={isQuickAddPlayerOpen}
        />
        </View>
      </View>
    </SafeAreaView>
  );
}

function CoachBanner({
  coach,
  onEditPress,
  theme,
}: {
  coach: TeamRosterMember | null;
  onEditPress: () => void;
  theme: TeamExperienceTheme;
}) {
  return (
    <AngledPersonBanner
      avatarHeight={72}
      avatarTiltDirection="left"
      avatarUrl={coach?.avatarUrl}
      avatarWidth={72}
      bannerColor={theme.surfaceCard}
      bannerHeight={58}
      edgeColor={theme.textMuted}
      hookId="team-pre-match-selection-card-coach"
      onActionPress={onEditPress}
      showActionButton
      subtitle="Técnico"
      title={coach?.displayName ?? 'Técnico nao configurado'}
      theme={theme}
    />
  );
}

function PreMatchQuickAddPlayerModal({
  activeSquad,
  initialDraft,
  isSaving,
  message,
  onClose,
  onSearchCandidates,
  onSubmit,
  searchCandidates,
  team,
  theme,
  unavailableShirtNumbers,
  visible,
}: {
  activeSquad: TeamSquad | null;
  initialDraft: QuickPersonDraft;
  isSaving: boolean;
  message: string | null;
  onClose: () => void;
  onSearchCandidates?: (query: string) => Promise<QuickPersonSearchCandidate[]>;
  onSubmit: (draft: QuickPersonDraft) => void | Promise<void>;
  searchCandidates: QuickPersonSearchCandidate[];
  team: TeamSummary;
  theme: TeamExperienceTheme;
  unavailableShirtNumbers: number[];
  visible: boolean;
}) {
  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View className="flex-1 items-center justify-center bg-black/75 px-4" {...hookProps('team-pre-match-quick-player-modal-overlay')}>
        <View className="w-full max-w-[420px]" {...hookProps('team-pre-match-quick-player-modal-card')}>
          <QuickPersonFlow
            availableModalityFrameCounts={team.modality_frame_counts}
            availableModalities={[initialDraft.modality ?? 'FUTSAL']}
            availablePlayerSquads={activeSquad ? [activeSquad] : []}
            initialDraft={initialDraft}
            isSubmitting={isSaving}
            key={`${activeSquad?.id ?? 'no-squad'}-${initialDraft.modality ?? 'no-modality'}`}
            flowContext="preMatch"
            mode="match"
            onCancel={onClose}
            onSearchCandidates={onSearchCandidates}
            onSubmit={onSubmit}
            searchCandidates={searchCandidates}
            theme={theme}
            unavailableShirtNumbers={unavailableShirtNumbers}
          />
          {message ? (
            <View
              className="mt-3 rounded-xl border px-4 py-3"
              style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
              {...hookProps('team-pre-match-quick-player-modal-feedback')}
            >
              <Text className="text-base leading-5" style={{ color: theme.textMuted }}>
                {message}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

function CoachSelectionModal({
  members,
  onClose,
  onConfirm,
  onSelect,
  selectedMemberId,
  theme,
  visible,
}: {
  members: TeamRosterMember[];
  onClose: () => void;
  onConfirm: () => void;
  onSelect: (memberId: string) => void;
  selectedMemberId: string | null;
  theme: TeamExperienceTheme;
  visible: boolean;
}) {
  const hasSelection = Boolean(selectedMemberId);

  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View className="flex-1 items-center justify-center bg-black/75 px-4" {...hookProps('team-pre-match-selection-coach-modal-overlay')}>
        <View
          className="w-full max-w-[430px] overflow-hidden rounded-xl border"
          style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault, maxHeight: '86%' }}
          {...hookProps('team-pre-match-selection-coach-modal-card')}
        >
          <View className="flex-row items-start justify-between gap-3 px-4 pt-4" {...hookProps('team-pre-match-selection-coach-modal-header')}>
            <View className="h-10 w-10"></View>
            <View className="min-w-0 flex-1">
              <Text className="font-slab text-4xl uppercase text-center" style={{ color: theme.accentPrimary }}>
                Técnico
              </Text>
            </View>
            <Pressable accessibilityRole="button" className="h-10 w-10 items-center justify-center rounded-lg" onPress={onClose} {...hookProps('team-pre-match-selection-coach-modal-button-close')}>
              <Ionicons color={theme.accentPrimary} name="close" size={22} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={{ paddingBottom: COACH_SELECTION_BOTTOM_ACTION_HEIGHT + 20 }}
            showsVerticalScrollIndicator={false}
            {...hookProps('team-pre-match-selection-coach-modal-list')}
          >
            <View className="gap-2 p-4">
              {members.length ? (
                members.map((member) => (
                  <CoachSelectionOption
                    key={member.id}
                    member={member}
                    onPress={() => onSelect(member.id)}
                    selected={selectedMemberId === member.id}
                    theme={theme}
                  />
                ))
              ) : (
                <View className="rounded-xl border px-3 py-4" style={{ borderColor: `${theme.borderDefault}80` }}>
                  <Text className="text-base" style={{ color: theme.textMuted }}>
                    Nenhum integrante encontrado para a modalidade, categoria e genero deste jogo.
                  </Text>
                </View>
              )}
            </View>
          </ScrollView>

          <View
            className="absolute inset-x-0 bottom-0 px-4 pb-5 pt-3"
            style={{ backgroundColor: `${theme.surfaceCard}F2` }}
            {...hookProps('team-pre-match-selection-coach-modal-fixed-action')}
          >
            <Pressable
              accessibilityRole="button"
              className="min-h-[58px] flex-row items-center justify-center gap-2 rounded-xl px-4"
              disabled={!hasSelection}
              onPress={onConfirm}
              style={{
                backgroundColor: hasSelection ? theme.accentPrimary : theme.surfaceCard,
                opacity: hasSelection ? 1 : 0.55,
              }}
              {...hookProps('team-pre-match-selection-coach-modal-button-confirm')}
            >
              <Ionicons color={hasSelection ? theme.accentOnPrimary : theme.textMuted} name="checkmark-circle-outline" size={20} />
              <Text className="text-lg font-bold uppercase leading-6" style={{ color: hasSelection ? theme.accentOnPrimary : theme.textMuted }}>
                Confirmar
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function CoachSelectionOption({
  member,
  onPress,
  selected,
  theme,
}: {
  member: TeamRosterMember;
  onPress: () => void;
  selected: boolean;
  theme: TeamExperienceTheme;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className="min-h-[76px] flex-row items-center gap-3 rounded-xl border px-3 py-3"
      onPress={onPress}
      style={{
        backgroundColor: selected ? `${theme.accentPrimary}1F` : theme.surfaceCard,
        borderColor: selected ? theme.accentPrimary : theme.borderDefault,
        borderWidth: selected ? 2 : 1,
      }}
      {...hookProps(`team-pre-match-selection-coach-modal-option-${member.id}`)}
    >
      <View className="min-w-0 flex-1">
        <PersonAvatarSummary
          avatarSize={54}
          avatarUrl={member.avatarUrl}
          hookId={`team-pre-match-selection-coach-modal-option-${member.id}-person`}
          name={member.nickname ?? member.displayName}
          nameClassName="text-xl font-slab font-bold uppercase leading-5"
          showNumber={false}
          showPositions={false}
          supportingText={getCoachSelectionMemberRoleLabel(member)}
          supportingTextClassName="text-base leading-5"
          theme={theme}
        />
      </View>
      {selected ? <Ionicons color={theme.accentPrimary} name="checkmark-circle" size={24} /> : null}
    </Pressable>
  );
}

function JerseyNumberRequiredModal({
  draftNumbersByMemberId,
  message,
  onChangeNumber,
  onClose,
  onConfirm,
  players,
  theme,
  visible,
}: {
  draftNumbersByMemberId: Record<string, string>;
  message: string | null;
  onChangeNumber: (memberId: string, value: string) => void;
  onClose: () => void;
  onConfirm: () => void;
  players: PreMatchPlayerItem[];
  theme: TeamExperienceTheme;
  visible: boolean;
}) {
  const canConfirm = players.length > 0 && players.every((player) => {
    const parsedNumber = Number(draftNumbersByMemberId[player.memberId]);
    return Number.isInteger(parsedNumber) && parsedNumber > 0;
  });

  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View className="flex-1 items-center justify-center bg-black/75 px-4" {...hookProps('team-pre-match-selection-jersey-number-modal-overlay')}>
        <View
          className="w-full max-w-[430px] overflow-hidden rounded-xl border"
          style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault, maxHeight: '86%' }}
          {...hookProps('team-pre-match-selection-jersey-number-modal-card')}
        >
          <View className="flex-row items-start justify-between gap-3 px-4 pt-4" {...hookProps('team-pre-match-selection-jersey-number-modal-header')}>
            <View className="h-10 w-10"></View>
            <View className="min-w-0 flex-1">
              <Text className="font-slab text-4xl uppercase text-center" style={{ color: theme.accentPrimary }}>
                Numeração
              </Text>
            </View>
            <Pressable accessibilityRole="button" className="h-10 w-10 items-center justify-center rounded-lg" onPress={onClose} {...hookProps('team-pre-match-selection-jersey-number-modal-button-close')}>
              <Ionicons color={theme.accentPrimary} name="close" size={22} />
            </Pressable>
          </View>
          <View className="p-4">
            <Text className="text-base leading-5" style={{ color: theme.textMuted }}>
              Informe a camisa dos atletas selecionados antes de continuar.
            </Text>
            {message ? (
              <View
                className="mt-3 rounded-lg border px-3 py-2"
                style={{ backgroundColor: '#FF7B7B18', borderColor: '#FF7B7B' }}
                {...hookProps('team-pre-match-selection-jersey-number-modal-feedback')}
              >
                <Text className="text-sm font-semibold leading-5 text-[#FF7B7B]">
                  {message}
                </Text>
              </View>
            ) : null}
          </View>

          <ScrollView
            contentContainerStyle={{ paddingBottom: JERSEY_NUMBER_MODAL_BOTTOM_ACTION_HEIGHT + 20 }}
            showsVerticalScrollIndicator={false}
            {...hookProps('team-pre-match-selection-jersey-number-modal-list')}
          >
            <View className="gap-3 p-4">
              {players.map((player) => (
                <View
                  className="gap-3 rounded-xl border px-3 py-3"
                  key={player.memberId}
                  style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault }}
                  {...hookProps(`team-pre-match-selection-jersey-number-modal-player-${player.memberId}`)}
                >
                  <PersonAvatarSummary
                    avatarSize={50}
                    avatarUrl={player.avatarUrl}
                    hookId={`team-pre-match-selection-jersey-number-modal-player-${player.memberId}-person`}
                    name={player.displayName}
                    nameClassName="text-xl font-slab font-bold uppercase leading-5"
                    positionLabels={player.positionLabels}
                    showNumber={false}
                    // supportingText="Camisa obrigatoria"
                    supportingTextClassName="text-sm leading-4"
                    theme={theme}
                  />

                  <View className="gap-1">
                    <Text className="font-slab text-lg uppercase leading-5" style={{ color: theme.accentPrimary }}>
                      Numero da camisa
                    </Text>
                    <TextInput
                      className="min-h-[48px] rounded-lg border px-3 text-xl font-bold"
                      keyboardType="number-pad"
                      onChangeText={(value) => onChangeNumber(player.memberId, value)}
                      placeholder="Ex.: 10"
                      placeholderTextColor={theme.textMuted}
                      style={{
                        backgroundColor: theme.surfaceCard,
                        borderColor: theme.borderDefault,
                        color: theme.textPrimary,
                      }}
                      value={draftNumbersByMemberId[player.memberId] ?? ''}
                      {...hookProps(`team-pre-match-selection-jersey-number-modal-player-${player.memberId}-input`)}
                    />
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>

          <View
            className="absolute inset-x-0 bottom-0 px-4 pb-5 pt-3"
            style={{ backgroundColor: `${theme.surfaceCard}F2` }}
            {...hookProps('team-pre-match-selection-jersey-number-modal-fixed-action')}
          >
            <Pressable
              accessibilityRole="button"
              className="min-h-[58px] flex-row items-center justify-center gap-2 rounded-xl px-4"
              disabled={!canConfirm}
              onPress={onConfirm}
              style={{
                backgroundColor: canConfirm ? theme.accentPrimary : theme.surfaceCard,
                opacity: canConfirm ? 1 : 0.55,
              }}
              {...hookProps('team-pre-match-selection-jersey-number-modal-button-confirm')}
            >
              <Ionicons color={canConfirm ? theme.accentOnPrimary : theme.textMuted} name="checkmark-circle-outline" size={20} />
              <Text className="text-lg font-bold uppercase leading-6" style={{ color: canConfirm ? theme.accentOnPrimary : theme.textMuted }}>
                Continuar
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function buildPreMatchPlayerItems({
  frameType,
  item,
  rosterMembers,
  selectedSquadId,
  squads,
}: {
  frameType: teamRosterPresentation.TeamRosterFrameType;
  item: TeamScheduleItem;
  rosterMembers: TeamRosterMember[];
  selectedSquadId: string | null;
  squads: TeamSquad[];
}): PreMatchPlayerItem[] {
  const attendanceByMemberId = buildAttendanceByMemberId(item);

  return rosterMembers
    .filter((member) => teamRosterPresentation.isPlayerMemberRelatedToRosterContext(member, item.modality, selectedSquadId, squads))
    .map((member) => {
      const positionLabels = teamRosterPresentation.getMemberFramePositionLabels(
        member,
        item.modality,
        frameType,
        item.frameCount,
        squads,
        selectedSquadId,
      );
      const currentFrame = teamRosterPresentation.isMemberAssignedToFrame(
        member,
        item.modality,
        frameType,
        item.frameCount,
        squads,
        selectedSquadId,
      );

      return {
        attendanceStatus: attendanceByMemberId.get(member.id)?.responseStatus ?? 'PENDING',
        avatarUrl: member.avatarUrl,
        currentFrame,
        displayName: member.nickname ?? member.displayName,
        jerseyNumber: teamRosterPresentation.getMemberJerseyNumber(member, item.modality, frameType, squads, selectedSquadId),
        memberId: member.id,
        personId: member.personId,
        playerId: member.playerId,
        positionLabels,
      };
    })
    .sort((first, second) => {
      const frameDiff = Number(!first.currentFrame) - Number(!second.currentFrame);

      if (frameDiff !== 0) {
        return frameDiff;
      }

      const statusDiff = getAttendanceSortOrder(first.attendanceStatus) - getAttendanceSortOrder(second.attendanceStatus);

      if (statusDiff !== 0) {
        return statusDiff;
      }

      return first.displayName.localeCompare(second.displayName, 'pt-BR', { sensitivity: 'base' });
    });
}

function buildCoachSelectionMembers({
  frameType,
  item,
  rosterMembers,
  scheduleSquad,
  selectedSquadId,
  squads,
}: {
  frameType: teamRosterPresentation.TeamRosterFrameType;
  item: TeamScheduleItem;
  rosterMembers: TeamRosterMember[];
  scheduleSquad: TeamSquad | null;
  selectedSquadId: string | null;
  squads: TeamSquad[];
}): TeamRosterMember[] {
  const contextSquads = getExactScheduleSquads(item, scheduleSquad, squads);
  const contextSquadIds = new Set(contextSquads.map((contextSquad) => contextSquad.id));
  const assignedMemberIds = new Set<string>();
  const contextSelectedSquadId = scheduleSquad?.id ?? (contextSquads.length === 1 ? contextSquads[0].id : selectedSquadId);
  const contextRosterSquads = contextSquads.length ? contextSquads : squads;

  function isInExactScheduleContext(member: TeamRosterMember) {
    if (!contextSquadIds.size) {
      return teamRosterPresentation.isMemberRelatedToRosterContext(member, item.modality, contextSelectedSquadId, contextRosterSquads);
    }

    const hasPlayerContext = member.roles.includes('PLAYER') && member.squadIds.some((squadId) => contextSquadIds.has(squadId));
    const hasStaffContext = (['PRESIDENT', 'DIRECTOR', 'COMMITTEE'] as teamRosterPresentation.TeamRosterStaffRole[]).some((role) =>
      member.roles.includes(role) && Boolean(member.staffSquadIdsByRole[role]?.some((squadId) => contextSquadIds.has(squadId))),
    );

    return hasPlayerContext || hasStaffContext;
  }

  function takeMembers(predicate: (member: TeamRosterMember) => boolean) {
    const members = rosterMembers
      .filter((member) => !assignedMemberIds.has(member.id) && isInExactScheduleContext(member) && predicate(member))
      .sort(sortMembersByDisplayName);

    members.forEach((member) => assignedMemberIds.add(member.id));

    return members;
  }

  const presidents = takeMembers((member) => member.roles.includes('PRESIDENT'));
  const directors = takeMembers((member) => member.roles.includes('DIRECTOR'));
  const committee = takeMembers((member) => member.roles.includes('COMMITTEE'));
  const players = rosterMembers.filter((member) => !assignedMemberIds.has(member.id) && isInExactScheduleContext(member) && member.roles.includes('PLAYER'));
  const currentFramePlayers = teamRosterPresentation
    .sortRosterMembersByTacticalPosition(
      players.filter((member) =>
        teamRosterPresentation.isMemberAssignedToFrame(member, item.modality, frameType, item.frameCount, contextRosterSquads, contextSelectedSquadId),
      ),
      item.modality,
      (member) =>
        teamRosterPresentation.getMemberFramePositionLabels(member, item.modality, frameType, item.frameCount, contextRosterSquads, contextSelectedSquadId),
    );
  const currentFramePlayerIds = new Set(currentFramePlayers.map((member) => member.id));
  const otherFramePlayers = teamRosterPresentation.sortRosterMembersByTacticalPosition(
    players.filter((member) => !currentFramePlayerIds.has(member.id)),
    item.modality,
    (member) => member.positionLabelsByModality[item.modality] ?? [],
  );

  return [...presidents, ...directors, ...committee, ...otherFramePlayers, ...currentFramePlayers];
}

function sortMembersByDisplayName(firstMember: TeamRosterMember, secondMember: TeamRosterMember) {
  return firstMember.displayName.localeCompare(secondMember.displayName, 'pt-BR', { sensitivity: 'base' });
}

function getExactScheduleSquads(item: TeamScheduleItem, scheduleSquad: TeamSquad | null, squads: TeamSquad[]) {
  if (scheduleSquad) {
    return [scheduleSquad];
  }

  return squads.filter((candidate) =>
    candidate.status === 'ACTIVE'
    && candidate.modality === item.modality
    && candidate.age_category === item.ageCategory
    && candidate.gender_category === item.genderCategory,
  );
}

function getCoachSelectionMemberRoleLabel(member: TeamRosterMember) {
  if (member.roles.includes('PRESIDENT')) {
    return 'Presidencia';
  }

  if (member.roles.includes('DIRECTOR')) {
    return 'Diretoria';
  }

  if (member.roles.includes('COMMITTEE')) {
    return 'Comissao';
  }

  return 'Atleta';
}

function buildInitialSelectedMemberIds(players: PreMatchPlayerItem[]) {
  return new Set(
    players
      .filter((player) => player.currentFrame && player.attendanceStatus === 'GOING')
      .map((player) => player.memberId),
  );
}

function buildConfirmedJerseyNumbers(
  players: PreMatchPlayerItem[],
  selectedMemberIds: Set<string>,
) {
  const nextNumbers: Record<string, number> = {};

  players.forEach((player) => {
    if (!selectedMemberIds.has(player.memberId)) {
      return;
    }

    if (player.jerseyNumber) {
      nextNumbers[player.memberId] = player.jerseyNumber;
    }
  });

  return nextNumbers;
}

function buildPreMatchQuickPlayerDraft({
  frameType,
  item,
  squad,
}: {
  frameType: teamRosterPresentation.TeamRosterFrameType;
  item: TeamScheduleItem;
  squad: TeamSquad | null;
}): QuickPersonDraft {
  const gender = item.genderCategory === 'MALE' || item.genderCategory === 'FEMALE'
    ? item.genderCategory
    : null;

  return {
    ...INITIAL_QUICK_PERSON_DRAFT,
    addAsPlayer: true,
    gender,
    isGuestForCurrentMatch: true,
    isGuestPlayer: true,
    modality: item.modality,
    sportContexts: {
      [item.modality]: {
        frameType,
        positionCodes: [],
        squadIds: squad ? [squad.id] : [],
      },
    },
  };
}

function buildUnavailableQuickAddShirtNumbers(
  players: PreMatchPlayerItem[],
  selectedMemberIds: Set<string>,
  confirmedJerseyNumbersByMemberId: Record<string, number>,
) {
  return players
    .filter((player) => selectedMemberIds.has(player.memberId))
    .map((player) => resolvePlayerJerseyNumber(player, confirmedJerseyNumbersByMemberId))
    .filter((number): number is number => typeof number === 'number' && number > 0);
}

function findSelectedJerseyNumberConflict(
  players: PreMatchPlayerItem[],
  selectedMemberIds: Set<string>,
  confirmedJerseyNumbersByMemberId: Record<string, number>,
  editableMemberIds = new Set<string>(),
) {
  const playerByJerseyNumber = new Map<number, PreMatchPlayerItem>();

  for (const player of players) {
    if (!selectedMemberIds.has(player.memberId)) {
      continue;
    }

    const jerseyNumber = resolvePlayerJerseyNumber(player, confirmedJerseyNumbersByMemberId);

    if (!jerseyNumber || jerseyNumber <= 0) {
      continue;
    }

    const previousPlayer = playerByJerseyNumber.get(jerseyNumber);

    if (previousPlayer) {
      const duplicatePlayer = editableMemberIds.has(player.memberId)
        ? player
        : editableMemberIds.has(previousPlayer.memberId)
          ? previousPlayer
          : player;
      const ownerPlayer = duplicatePlayer.memberId === player.memberId ? previousPlayer : player;

      return {
        duplicateName: duplicatePlayer.displayName,
        jerseyNumber,
        ownerName: ownerPlayer.displayName,
      };
    }

    playerByJerseyNumber.set(jerseyNumber, player);
  }

  return null;
}

function buildLineupPlayers(
  players: PreMatchPlayerItem[],
  selectedMemberIds: Set<string>,
  confirmedJerseyNumbersByMemberId: Record<string, number>,
): TeamPreMatchLineupPlayer[] {
  return players
    .filter((player) => selectedMemberIds.has(player.memberId) && Boolean(player.playerId))
    .map((player) => ({
      avatarUrl: player.avatarUrl,
      displayName: player.displayName,
      jerseyNumber: resolvePlayerJerseyNumber(player, confirmedJerseyNumbersByMemberId) ?? 0,
      memberId: player.memberId,
      personId: player.personId,
      playerId: player.playerId as string,
      positionLabels: player.positionLabels,
    }))
    .filter((player) => player.jerseyNumber > 0);
}

function resolvePlayerJerseyNumber(player: PreMatchPlayerItem, confirmedJerseyNumbersByMemberId: Record<string, number>) {
  return confirmedJerseyNumbersByMemberId[player.memberId] ?? player.jerseyNumber;
}

function buildAttendanceByMemberId(item: TeamScheduleItem) {
  const pairs = Object.values(item.attendanceGroups)
    .flat()
    .map((member) => [member.teamMemberId, member] as const);

  return new Map(pairs);
}

function getAttendanceSortOrder(status: ScheduleAttendanceMember['responseStatus']) {
  if (status === 'GOING') {
    return 1;
  }

  if (status === 'MAYBE') {
    return 2;
  }

  if (status === 'GOING_NOT_PLAYING') {
    return 3;
  }

  if (status === 'PENDING') {
    return 4;
  }

  return 5;
}

function mapPreMatchFrameToRosterFrame(frameType: PreMatchFrameType): teamRosterPresentation.TeamRosterFrameType {
  if (frameType === 'FIRST_FRAME') {
    return 'FIRST_FRAME';
  }

  if (frameType === 'SECOND_FRAME') {
    return 'SECOND_FRAME';
  }

  return 'UNASSIGNED';
}

function resolvePreMatchCompetitionLabel(item: TeamScheduleItem) {
  return item.title.replace(' confirmado', '') || 'Pre-jogo';
}
