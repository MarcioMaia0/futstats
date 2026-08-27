import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Modal, Pressable, SafeAreaView, ScrollView, Text, View, type View as ViewType } from 'react-native';

import { AppView } from '../../../components/layout/AppPrimitives';
import { useDashboardShell } from '../../../components/layout/useDashboardShell';
import { AppBottomBar } from '../../../components/navigation/AppBottomBar';
import { PersonAvatarSummary } from '../../../components/person/PersonAvatarSummary';
import {
  getModalityPositionGroupByShortLabel,
  getModalityPositionGroupColor,
} from '../../../config/modalityPositions';
import {
  TeamContextDropdownLayer,
  TeamContextHeader,
  TeamContextHeaderIconButton,
} from '../components/context/TeamContextHeader';
import { TeamProfileCollapsibleLayout } from '../components/profile/TeamProfileCollapsibleLayout';
import { ScheduledMatchSummary } from '../components/schedule/ScheduledMatchSummary';
import { TeamPreMatchSelectionScreen, type PreMatchFrameType } from './TeamPreMatchSelectionScreen';
import { ensureMatchFromScheduledMatch, type MatchLineup } from '../services/teamMatchOperationService';
import {
  buildTeamContextFilterCapacity,
  buildTeamContextFilters,
  buildTeamContextOpenDropdown,
  fetchTeamContextPreference,
  resolveTeamContextSelection,
  saveTeamContextPreference,
  TEAM_CONTEXT_HEADER_HEIGHT,
  type TeamContextFilterKey,
  type TeamContextFilterLayout,
  type TeamContextSelection,
} from '../components/context/teamContextFilters';
import { hookProps } from '../components/profile/teamProfileUtils';
import { getAgeCategoryShortLabel, getGenderCategoryShortLabel, getModalityLabel } from '../config/teamOptions';
import {
  fetchTeamScheduledMatches,
  respondScheduledMatchAttendance,
  sendScheduledMatchAttendanceReminders,
  type AttendanceSummary,
  type ScheduleAttendanceMember,
  type ScheduleStatus,
  type ScheduledMatchAttendanceResponseStatus,
  type TeamScheduleItem,
} from '../services/teamScheduleService';
import { fetchTeamRoster, type TeamRosterMember } from '../services/teamRosterService';
import { fetchTeamSquads, type SportModality, type TeamSquad, type TeamSummary } from '../services/teamService';
import { canShowMatchOperationEntryPoint } from '../utils/matchOperationEntryPoint';
import * as teamRosterPresentation from '../utils/teamRosterPresentation';
import type { TeamRosterFrameGroup, TeamRosterStaffRole } from '../utils/teamRosterPresentation';
import {
  resolveExperienceTheme,
  type TeamExperienceTheme,
  type TeamExperienceThemeOverrides,
  type UserThemePreferenceKey,
} from '../../../theme/teamExperienceTheme';

type TeamScheduleScreenProps = {
  canManageSchedule?: boolean;
  currentUserPersonId?: string | null;
  devPreMatchSelectionShortcut?: TeamScheduleDevPreMatchSelectionShortcut | null;
  hasUnreadNotifications?: boolean;
  isCurrentUserAppAdmin?: boolean;
  isProfileMenuOpen?: boolean;
  onBack?: () => void;
  onCloseProfileMenu?: () => void;
  onLogoutPress?: () => void;
  onOpenNotifications?: () => void;
  onOpenMatchLive?: (matchId: string, lineup: MatchLineup) => void;
  onOpenProfilePress?: () => void;
  onOpenSearch?: () => void;
  onProfilePress?: () => void;
  onReturnHome?: () => void;
  preferredThemeKey?: UserThemePreferenceKey | null;
  profileAvatarUrl?: string | null;
  team: TeamSummary;
  themeOverrides?: TeamExperienceThemeOverrides | null;
};

type TeamScheduleDevPreMatchSelectionShortcut = {
  ageCategoryCandidates: TeamSquad['age_category'][];
  frameType: PreMatchFrameType;
  genderCategory: TeamSquad['gender_category'];
  initialScreen?: 'selection' | 'lineup';
  lineupPreview?: {
    enabled?: boolean;
    jerseyNumbers?: number[];
    playerCount?: number;
  };
  modality: SportModality;
  opponentNameIncludes: string;
};

type AttendanceResponseValue = 'CONFIRMED' | 'MAYBE' | 'NOT_GOING' | 'INJURED' | 'GOING_NOT_PLAYING';
type AttendanceResponseOption = {
  iconName: keyof typeof Ionicons.glyphMap;
  label: string;
  tone: string;
  value: AttendanceResponseValue;
};
type ScheduleItem = TeamScheduleItem;
type NearbyTeamSuggestion = {
  distanceLabel: string;
  id: string;
  location: string;
  modalities: SportModality[];
  name: string;
  rankLabel: string;
};

const NEARBY_SUGGESTIONS: NearbyTeamSuggestion[] = [
  {
    distanceLabel: '3,2 km',
    id: 'nearby-1',
    location: 'Patriarca, Sao Paulo',
    modalities: ['FUTSAL'],
    name: 'EC Patriarca',
    rankLabel: 'Nivel parecido',
  },
  {
    distanceLabel: '6,7 km',
    id: 'nearby-2',
    location: 'Vila Matilde, Sao Paulo',
    modalities: ['FUTSAL', 'SOCIETY'],
    name: 'Vila Matilde United',
    rankLabel: 'Levemente acima',
  },
  {
    distanceLabel: '11 km',
    id: 'nearby-3',
    location: 'Penha, Sao Paulo',
    modalities: ['FIELD'],
    name: 'Penha Varzea Clube',
    rankLabel: 'Nivel em analise',
  },
];

export function TeamScheduleScreen({
  canManageSchedule = false,
  currentUserPersonId = null,
  devPreMatchSelectionShortcut = null,
  hasUnreadNotifications = false,
  isCurrentUserAppAdmin = false,
  isProfileMenuOpen = false,
  onBack,
  onCloseProfileMenu,
  onLogoutPress,
  onOpenNotifications,
  onOpenMatchLive,
  onOpenProfilePress,
  onOpenSearch,
  onProfilePress,
  onReturnHome,
  preferredThemeKey = null,
  profileAvatarUrl = null,
  team,
  themeOverrides = null,
}: TeamScheduleScreenProps) {
  const { width, isCompact, pageHorizontalPadding, shellWidth } = useDashboardShell();
  const experienceAppearance = useMemo(
    () =>
      resolveExperienceTheme({
        context: 'team',
        preferredThemeKey,
        teamOverrides: themeOverrides,
      }),
    [preferredThemeKey, themeOverrides],
  );
  const theme = experienceAppearance.theme;
  const [squads, setSquads] = useState<TeamSquad[]>([]);
  const [rosterMembers, setRosterMembers] = useState<TeamRosterMember[]>([]);
  const [scheduleItems, setScheduleItems] = useState<ScheduleItem[]>([]);
  const [isScheduleLoading, setIsScheduleLoading] = useState(true);
  const [scheduleErrorMessage, setScheduleErrorMessage] = useState<string | null>(null);
  const [isAttendanceReminderSending, setIsAttendanceReminderSending] = useState(false);
  const [isAttendanceResponseSaving, setIsAttendanceResponseSaving] = useState(false);
  const [attendanceReminderMessage, setAttendanceReminderMessage] = useState<string | null>(null);
  const [isAttendanceReminderResolved, setIsAttendanceReminderResolved] = useState(false);
  const [contextSelection, setContextSelection] = useState<TeamContextSelection>({
    ageCategory: null,
    genderCategory: null,
    modality: null,
    squadId: null,
  });
  const [openContextFilter, setOpenContextFilter] = useState<TeamContextFilterKey | null>(null);
  const [openContextFilterLayout, setOpenContextFilterLayout] = useState<TeamContextFilterLayout | null>(null);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isAttendanceResponseModalOpen, setIsAttendanceResponseModalOpen] = useState(false);
  const [isAttendanceReminderModalOpen, setIsAttendanceReminderModalOpen] = useState(false);
  const [isPreMatchFramePickerOpen, setIsPreMatchFramePickerOpen] = useState(false);
  const [preMatchFrameType, setPreMatchFrameType] = useState<PreMatchFrameType | null>(null);
  const [preMatchItemId, setPreMatchItemId] = useState<string | null>(null);
  const [preMatchOperationMatchId, setPreMatchOperationMatchId] = useState<string | null>(null);
  const [preMatchOperationError, setPreMatchOperationError] = useState<string | null>(null);
  const [isScheduleDetailsModalOpen, setIsScheduleDetailsModalOpen] = useState(false);
  const [attendanceResponse, setAttendanceResponse] = useState<AttendanceResponseOption | null>(null);
  const filterTriggerRefs = useRef<Partial<Record<TeamContextFilterKey, ViewType | null>>>({});
  const activeSquads = useMemo(() => squads.filter((squad) => squad.status === 'ACTIVE'), [squads]);
  const visibleContextFilters = useMemo(
    () => buildTeamContextFilters(activeSquads, contextSelection),
    [activeSquads, contextSelection],
  );
  const contextFilterCapacity = useMemo(
    () => buildTeamContextFilterCapacity(activeSquads),
    [activeSquads],
  );
  const openContextDropdown = useMemo(
    () => buildTeamContextOpenDropdown(openContextFilter, visibleContextFilters, contextSelection),
    [contextSelection, openContextFilter, visibleContextFilters],
  );
  const visibleScheduleItems = useMemo(
    () =>
      scheduleItems.filter((item) => {
        if (contextSelection.modality && item.modality !== contextSelection.modality) {
          return false;
        }

        if (contextSelection.ageCategory && item.ageCategory !== contextSelection.ageCategory) {
          return false;
        }

        if (contextSelection.genderCategory && item.genderCategory !== contextSelection.genderCategory) {
          return false;
        }

        return true;
      }),
    [contextSelection.ageCategory, contextSelection.genderCategory, contextSelection.modality, scheduleItems],
  );
  const nextMatch = visibleScheduleItems.find((item) => item.status !== 'CANCELLED') ?? visibleScheduleItems[0] ?? null;
  const preMatchItem = preMatchItemId
    ? scheduleItems.find((item) => item.id === preMatchItemId) ?? nextMatch
    : nextMatch;
  const preMatchSquad = useMemo(
    () => (preMatchItem ? findScheduleSquad(preMatchItem, activeSquads) : null),
    [activeSquads, preMatchItem],
  );
  const nextMatchSquad = useMemo(
    () => (nextMatch ? findScheduleSquad(nextMatch, activeSquads) : null),
    [activeSquads, nextMatch],
  );
  const canShowNextMatchOperationEntryPoint = nextMatch
    ? canShowMatchOperationEntryPoint({
        canManageTeam: canManageSchedule,
        currentUserPersonId,
        frameCount: nextMatch.frameCount,
        isCurrentUserAppAdmin,
        matchDate: nextMatch.matchDate,
        modality: nextMatch.modality,
        rosterMembers,
        selectedSquadId: nextMatchSquad?.id ?? null,
        squads: activeSquads,
      })
    : false;

  useEffect(() => {
    let isMounted = true;

    async function loadContext() {
      try {
        setIsScheduleLoading(true);
        setScheduleErrorMessage(null);

        const [nextSquads, preference, nextScheduleItems, nextRosterMembers] = await Promise.all([
          fetchTeamSquads(team.id),
          fetchTeamContextPreference(team.id),
          fetchTeamScheduledMatches(team.id),
          fetchTeamRoster(team.id),
        ]);

        if (!isMounted) {
          return;
        }

        const activeNextSquads = nextSquads.filter((squad) => squad.status === 'ACTIVE');
        const devShortcutMatch = findDevPreMatchShortcutItem(nextScheduleItems, devPreMatchSelectionShortcut);
        setSquads(nextSquads);
        setRosterMembers(nextRosterMembers);
        setScheduleItems(nextScheduleItems);
        setContextSelection(
          devShortcutMatch
            ? resolveTeamContextSelection(activeNextSquads, {
                ageCategory: devShortcutMatch.ageCategory,
                genderCategory: devShortcutMatch.genderCategory,
                modality: devShortcutMatch.modality,
              })
            : resolveTeamContextSelection(activeNextSquads, preference),
        );
        setPreMatchItemId(devShortcutMatch?.id ?? null);
        setPreMatchFrameType(devShortcutMatch ? devPreMatchSelectionShortcut?.frameType ?? null : null);
        setPreMatchOperationMatchId(null);
        setPreMatchOperationError(null);
        setIsScheduleLoading(false);
      } catch {
        if (isMounted) {
          setSquads([]);
          setRosterMembers([]);
          setScheduleItems([]);
          setIsScheduleLoading(false);
          setScheduleErrorMessage('Nao foi possivel carregar a agenda.');
          setContextSelection({ ageCategory: null, genderCategory: null, modality: null, squadId: null });
        }
      }
    }

    void loadContext();

    return () => {
      isMounted = false;
    };
  }, [devPreMatchSelectionShortcut, team.id]);

  useEffect(() => {
    if (!openContextFilter || openContextDropdown) {
      return;
    }

    setOpenContextFilter(null);
    setOpenContextFilterLayout(null);
  }, [openContextDropdown, openContextFilter]);

  async function applyContextSelection(nextSelection: TeamContextSelection) {
    setContextSelection(nextSelection);

    try {
      await saveTeamContextPreference(team.id, nextSelection);
    } catch {
      // Preference persistence should not block the schedule view.
    }
  }

  function handleOpenContextFilter(filter: TeamContextFilterKey) {
    if (openContextFilter === filter) {
      setOpenContextFilter(null);
      setOpenContextFilterLayout(null);
      return;
    }

    const triggerRef = filterTriggerRefs.current[filter];
    if (!triggerRef) {
      setOpenContextFilter(filter);
      setOpenContextFilterLayout(null);
      return;
    }

    triggerRef.measureInWindow((x, y, layoutWidth, layoutHeight) => {
      setOpenContextFilter(filter);
      setOpenContextFilterLayout({
        height: layoutHeight,
        width: layoutWidth,
        x,
        y,
      });
    });
  }

  function handleSelectContextOption(value: string) {
    const nextSelection = resolveTeamContextSelection(activeSquads, {
      ageCategory: openContextFilter === 'ageCategory' ? value as TeamSquad['age_category'] : contextSelection.ageCategory,
      genderCategory: openContextFilter === 'gender' ? value as TeamSquad['gender_category'] : contextSelection.genderCategory,
      modality: openContextFilter === 'modality' ? value as SportModality : contextSelection.modality,
    });

    void applyContextSelection(nextSelection);
    setOpenContextFilter(null);
    setOpenContextFilterLayout(null);
  }

  function handleOpenAttendanceReminder() {
    setAttendanceReminderMessage(null);
    setIsAttendanceReminderResolved(false);
    setIsAttendanceReminderModalOpen(true);
  }

  async function handleSaveAttendanceResponse(option: AttendanceResponseOption) {
    if (!nextMatch) {
      return;
    }

    const responseStatus = mapAttendanceResponseValueToStatus(option.value);

    if (!responseStatus) {
      setScheduleErrorMessage('Opcao de presenca ainda nao suportada.');
      return;
    }

    setIsAttendanceResponseSaving(true);
    setScheduleErrorMessage(null);

    try {
      await respondScheduledMatchAttendance(nextMatch.id, responseStatus);
      setAttendanceResponse(option);
      setIsAttendanceResponseModalOpen(false);
      setScheduleItems(await fetchTeamScheduledMatches(team.id));
    } catch {
      setScheduleErrorMessage('Nao foi possivel registrar sua presenca.');
    } finally {
      setIsAttendanceResponseSaving(false);
    }
  }

  async function handleSendAttendanceReminder() {
    if (!nextMatch) {
      return;
    }

    setIsAttendanceReminderSending(true);
    setAttendanceReminderMessage(null);
    setIsAttendanceReminderResolved(false);

    try {
      const result = await sendScheduledMatchAttendanceReminders(nextMatch.id, 'PENDING_AND_MAYBE');
      const createdCount = result.notificationsCreated;
      setIsAttendanceReminderResolved(true);

      if (result.rateLimited) {
        setAttendanceReminderMessage(`Cobranca enviada ha pouco. Tente novamente em ${formatReminderRetryLabel(result.retryAfterSeconds)}.`);
        return;
      }

      setAttendanceReminderMessage(`${createdCount} notificacao${createdCount === 1 ? '' : 'es'} enviada${createdCount === 1 ? '' : 's'}.`);
      setScheduleItems(await fetchTeamScheduledMatches(team.id));
    } catch {
      setAttendanceReminderMessage('Nao foi possivel enviar a cobranca agora.');
    } finally {
      setIsAttendanceReminderSending(false);
    }
  }

  function handleOpenPreMatch() {
    if (!nextMatch) {
      return;
    }

    setPreMatchOperationMatchId(null);
    setPreMatchOperationError(null);

    if (nextMatch.frameCount > 1) {
      setPreMatchItemId(nextMatch.id);
      setIsPreMatchFramePickerOpen(true);
      return;
    }

    setPreMatchItemId(nextMatch.id);
    setPreMatchFrameType('UNIQUE_FRAME');
  }

  function handleSelectPreMatchFrame(frameType: PreMatchFrameType) {
    setIsPreMatchFramePickerOpen(false);
    setPreMatchItemId(nextMatch?.id ?? null);
    setPreMatchFrameType(frameType);
    setPreMatchOperationMatchId(null);
    setPreMatchOperationError(null);
  }

  async function reloadPreMatchRoster() {
    setRosterMembers(await fetchTeamRoster(team.id));
  }

  useEffect(() => {
    if (!preMatchItemId || !preMatchFrameType) {
      return;
    }

    let isMounted = true;

    setPreMatchOperationMatchId(null);
    setPreMatchOperationError(null);

    ensureMatchFromScheduledMatch(preMatchItemId, preMatchFrameType)
      .then((matchId) => {
        if (isMounted) {
          setPreMatchOperationMatchId(matchId);
        }
      })
      .catch((error) => {
        console.warn('Could not open pre-match operation.', error);

        if (isMounted) {
          setPreMatchOperationError('Não foi possível abrir o pré-jogo agora.');
        }
      });

    return () => {
      isMounted = false;
    };
  }, [preMatchFrameType, preMatchItemId]);

  if (preMatchItem && preMatchFrameType) {
    if (!preMatchOperationMatchId) {
      return (
        <SafeAreaView className="flex-1 items-center justify-center px-6" style={{ backgroundColor: theme.surfaceBase }}>
          <Text className="text-center font-slab text-3xl uppercase" style={{ color: theme.accentPrimary }}>
            Pre-jogo
          </Text>
          <Text className="mt-3 text-center text-base" style={{ color: theme.textMuted }}>
            {preMatchOperationError ?? 'Abrindo partida operacional...'}
          </Text>
          {preMatchOperationError ? (
            <Pressable
              accessibilityRole="button"
              className="mt-5 min-h-[48px] items-center justify-center rounded-lg px-5"
              onPress={() => {
                setPreMatchFrameType(null);
                setPreMatchItemId(null);
                setPreMatchOperationMatchId(null);
                setPreMatchOperationError(null);
              }}
              style={{ backgroundColor: theme.accentPrimary }}
            >
              <Text className="font-bold uppercase" style={{ color: theme.accentOnPrimary }}>
                Voltar
              </Text>
            </Pressable>
          ) : null}
        </SafeAreaView>
      );
    }

    return (
      <TeamPreMatchSelectionScreen
        frameType={preMatchFrameType}
        initialLineupOpen={devPreMatchSelectionShortcut?.initialScreen === 'lineup'}
        item={preMatchItem}
        matchId={preMatchOperationMatchId}
        onBack={() => {
          setPreMatchFrameType(null);
          setPreMatchItemId(null);
          setPreMatchOperationMatchId(null);
          setPreMatchOperationError(null);
        }}
        onContinue={(lineup) => {
          setPreMatchFrameType(null);
          setPreMatchItemId(null);
          setPreMatchOperationMatchId(null);
          setPreMatchOperationError(null);
          onOpenMatchLive?.(lineup.match.id, lineup);
        }}
        onRosterChanged={reloadPreMatchRoster}
        rosterMembers={rosterMembers}
        squad={preMatchSquad}
        squads={activeSquads}
        team={team}
        theme={theme}
      />
    );
  }

  return (
    <View className="flex-1" style={{ backgroundColor: theme.surfaceBase }} {...hookProps('team-schedule-container-main')}>
      <TeamProfileCollapsibleLayout
        headerHeight={TEAM_CONTEXT_HEADER_HEIGHT}
        renderHeader={() => (
          <View className="h-[66px] overflow-hidden " {...hookProps('team-schedule-container-header-shell')}>
            <TeamContextHeader
              contextFilterCapacity={contextFilterCapacity}
              contextSelection={contextSelection}
              filterTriggerRefs={filterTriggerRefs}
              hookPrefix="team-schedule"
              isCompact={isCompact}
              onBack={onBack}
              onOpenContextFilter={handleOpenContextFilter}
              openContextFilter={openContextFilter}
              renderRightAction={() =>
                canManageSchedule ? (
                  <TeamContextHeaderIconButton
                    hookId="team-schedule-button-open-create-modal"
                    iconName="add"
                    isCompact={isCompact}
                    onPress={() => setIsScheduleModalOpen(true)}
                    theme={theme}
                  />
                ) : (
                  <TeamContextHeaderIconButton
                    hookId="team-schedule-button-calendar"
                    iconName="calendar-outline"
                    isCompact={isCompact}
                    theme={theme}
                  />
                )
              }
              theme={theme}
              visibleContextFilters={visibleContextFilters}
            />
          </View>
        )}
        renderTabBar={() => null}
        scrollProps={{
          contentContainerStyle: {
            paddingBottom: 116,
            paddingTop: 14,
          },
          showsVerticalScrollIndicator: false,
          ...hookProps('team-schedule-container-scroll'),
        }}
        tabBarHeight={0}
      >
        <View className="w-full self-center gap-4" style={{ maxWidth: shellWidth, paddingHorizontal: pageHorizontalPadding }}>

          <View className="w-full flex-row items-center justify-between gap-3">
            <Text className="font-slab text-4xl uppercase text-center w-full" style={{ color: theme.accentPrimary }}>
              Agenda
            </Text>
          </View>

          {nextMatch ? (
            <ScheduleHero
              attendanceResponse={attendanceResponse}
              canManageSchedule={canManageSchedule}
              canShowPreMatchEntryPoint={canShowNextMatchOperationEntryPoint}
              configuredFrameCountForContext={team.modality_frame_counts[nextMatch.modality] ?? null}
              configuredSquads={activeSquads}
              crestUri={team.crest_url}
              isAttendanceResponseSaving={isAttendanceResponseSaving}
              item={nextMatch}
              onConfirmAttendance={() =>
                void handleSaveAttendanceResponse({
                  iconName: 'checkmark-circle-outline',
                  label: 'Confirmado',
                  tone: theme.accentPrimary,
                  value: 'CONFIRMED',
                })
              }
              onOpenAttendanceReminder={handleOpenAttendanceReminder}
              onOpenAttendanceOptions={() => setIsAttendanceResponseModalOpen(true)}
              onOpenDetails={() => setIsScheduleDetailsModalOpen(true)}
              onOpenPreMatch={handleOpenPreMatch}
              teamName={team.name}
              theme={theme}
            />
          ) : (
            <ScheduleLoadingState
              message={scheduleErrorMessage ?? (isScheduleLoading ? 'Carregando agenda...' : 'Nenhum proximo jogo nesse contexto')}
              theme={theme}
            />
          )}

          <SectionHeader
            actionLabel="Ver calendario"
            iconName="calendar-number-outline"
            subtitle="Compromissos do contexto selecionado"
            theme={theme}
            title="Proximos jogos"
          />

          <View className="gap-3" {...hookProps('team-schedule-container-match-list')}>
            {visibleScheduleItems.length ? (
              visibleScheduleItems.map((item) => <ScheduleListCard item={item} key={item.id} theme={theme} />)
            ) : isScheduleLoading || scheduleErrorMessage ? (
              <ScheduleLoadingState
                message={scheduleErrorMessage ?? 'Carregando agenda...'}
                theme={theme}
              />
            ) : (
              <EmptyState theme={theme} />
            )}
          </View>

          <SectionHeader
            actionLabel="Raio: 25 km"
            iconName="location-outline"
            subtitle="Times com localidade compativel para buscar jogo"
            theme={theme}
            title="Sugestoes proximas"
          />

          <AppView gap={12} grid={{ base: 1, md: 3 }} {...hookProps('team-schedule-container-nearby-grid')}>
            {NEARBY_SUGGESTIONS.map((suggestion) => (
              <NearbyTeamCard key={suggestion.id} suggestion={suggestion} theme={theme} />
            ))}
          </AppView>
        </View>
      </TeamProfileCollapsibleLayout>

      <TeamContextDropdownLayer
        dropdown={openContextDropdown}
        hookPrefix="team-schedule"
        layout={openContextFilterLayout}
        onClose={() => {
          setOpenContextFilter(null);
          setOpenContextFilterLayout(null);
        }}
        onSelect={handleSelectContextOption}
        openFilter={openContextFilter}
        screenWidth={width}
        theme={theme}
      />

      <ScheduleCreateModal
        onClose={() => setIsScheduleModalOpen(false)}
        team={team}
        theme={theme}
        visible={isScheduleModalOpen}
      />

      <AttendanceResponseModal
        isSaving={isAttendanceResponseSaving}
        onClose={() => setIsAttendanceResponseModalOpen(false)}
        onSelect={(option) => void handleSaveAttendanceResponse(option)}
        theme={theme}
        visible={isAttendanceResponseModalOpen}
      />

      <ScheduleActionPreviewModal
        actionLabel="Enviar cobranca"
        body={attendanceReminderMessage ?? 'Enviar notificação para quem ainda não respondeu.'}
        closeAsPrimary={isAttendanceReminderResolved}
        iconName="notifications-outline"
        isActionLoading={isAttendanceReminderSending}
        onClose={() => setIsAttendanceReminderModalOpen(false)}
        onPrimaryAction={isAttendanceReminderResolved ? undefined : handleSendAttendanceReminder}
        theme={theme}
        title="Cobrar confirmação"
        visible={isAttendanceReminderModalOpen}
      />

      {/*
        title="Pré-jogo"

      */}

      <PreMatchFramePickerModal
        onClose={() => setIsPreMatchFramePickerOpen(false)}
        onSelect={handleSelectPreMatchFrame}
        theme={theme}
        visible={isPreMatchFramePickerOpen}
      />

      {nextMatch ? (
        <ScheduleDetailsModal
          attendanceResponse={attendanceResponse}
          canManageSchedule={canManageSchedule}
          canShowPreMatchEntryPoint={canShowNextMatchOperationEntryPoint}
          configuredFrameCountForContext={nextMatch ? team.modality_frame_counts[nextMatch.modality] ?? null : null}
          configuredSquads={activeSquads}
          crestUri={team.crest_url}
          isAttendanceResponseSaving={isAttendanceResponseSaving}
          item={nextMatch}
          onConfirmAttendance={() =>
            void handleSaveAttendanceResponse({
              iconName: 'checkmark-circle-outline',
              label: 'Confirmado',
              tone: theme.accentPrimary,
              value: 'CONFIRMED',
            })
          }
          onClose={() => setIsScheduleDetailsModalOpen(false)}
          onOpenPreMatch={handleOpenPreMatch}
          onOpenAttendanceOptions={() => {
            setIsScheduleDetailsModalOpen(false);
            setIsAttendanceResponseModalOpen(true);
          }}
          rosterMembers={rosterMembers}
          squad={nextMatchSquad}
          teamName={team.name}
          theme={theme}
          visible={isScheduleDetailsModalOpen}
        />
      ) : null}

      <AppBottomBar
        activeKey="home"
        hasUnreadNotifications={hasUnreadNotifications}
        isProfileMenuOpen={isProfileMenuOpen}
        onCloseProfileMenu={onCloseProfileMenu}
        onHomePress={onReturnHome}
        onLogoutPress={onLogoutPress}
        onNotificationsPress={onOpenNotifications}
        onOpenProfilePress={onOpenProfilePress}
        onProfilePress={onProfilePress}
        onSearchPress={onOpenSearch}
        profileAvatarUrl={profileAvatarUrl}
        theme={theme}
      />
    </View>
  );
}

function ScheduleHero({
  attendanceResponse,
  canManageSchedule,
  canShowPreMatchEntryPoint,
  configuredFrameCountForContext,
  configuredSquads,
  crestUri,
  isAttendanceResponseSaving,
  item,
  onConfirmAttendance,
  onOpenAttendanceReminder,
  onOpenAttendanceOptions,
  onOpenDetails,
  onOpenPreMatch,
  teamName,
  theme,
}: {
  attendanceResponse?: AttendanceResponseOption | null;
  canManageSchedule: boolean;
  canShowPreMatchEntryPoint: boolean;
  configuredFrameCountForContext?: 1 | 2 | null;
  configuredSquads: TeamSquad[];
  crestUri?: string | null;
  isAttendanceResponseSaving: boolean;
  item: ScheduleItem;
  onConfirmAttendance: () => void;
  onOpenAttendanceReminder: () => void;
  onOpenAttendanceOptions: () => void;
  onOpenDetails: () => void;
  onOpenPreMatch: () => void;
  teamName: string;
  theme: TeamExperienceTheme;
}) {
  const selectedAlternative = attendanceResponse && attendanceResponse.value !== 'CONFIRMED' ? attendanceResponse : null;
  const confirmLabel = attendanceResponse?.value === 'CONFIRMED' ? 'Confirmado' : 'Confirmar';
  const confirmButtonBackground = selectedAlternative ? theme.surfaceBase : theme.accentPrimary;
  const confirmButtonTextColor = selectedAlternative ? theme.textPrimary : theme.accentOnPrimary;
  const confirmButtonIconColor = selectedAlternative ? theme.accentPrimary : theme.accentOnPrimary;
  const responseButtonBackground = selectedAlternative?.tone ?? theme.surfaceBase;
  const selectedResponseContentColor = getReadableTextColor(responseButtonBackground, theme.accentOnPrimary);
  const responseButtonTextColor = selectedAlternative ? selectedResponseContentColor : theme.textPrimary;
  const responseButtonIconColor = selectedAlternative ? selectedResponseContentColor : theme.accentPrimary;
  const responseButtonIconName = selectedAlternative?.iconName ?? 'ellipsis-horizontal-circle-outline';
  const responseButtonLabel = selectedAlternative?.label ?? 'Responder';
  const actionColumnCount = [
    canManageSchedule,
    true,
    canShowPreMatchEntryPoint,
    true,
    true,
  ].filter(Boolean).length;

  return (
    <View
      className="gap-8 rounded-xl border p-4"
      style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
      {...hookProps('team-schedule-card-next-match')}
    >
      <View className="min-w-0 items-start justify-between gap-3 flex-1">
        <View className="w-full flex-row items-center justify-between gap-3">
          <Text className="font-slab text-3xl uppercase " style={{ color: theme.accentPrimary }}>
            Próximo jogo
          </Text>
          <StatusPill status={item.status} theme={theme} />  
        </View>
      </View>

      <ScheduledMatchSummary
        context={{
          configuredFrameCountForContext,
          configuredModalities: configuredSquads.map((squad) => squad.modality),
          configuredSquads,
        }}
        hookPrefix="team-schedule-next-match-summary"
        item={buildScheduledMatchSummaryItem(item, teamName, crestUri)}
        theme={theme}
      />

      <AppView
        gap={10}
        grid={{ base: 1, md: actionColumnCount }}
        {...hookProps('team-schedule-container-hero-actions')}
      >
        {canManageSchedule ? (
        <AppView span={{ base: 1, md: 1 }}>
        <Pressable
          accessibilityRole="button"
          className="min-h-[52px] w-full flex-row items-center justify-center gap-2 rounded-lg border px-3"
          onPress={onOpenAttendanceReminder}
          style={{
            backgroundColor: theme.surfaceBase,
            borderColor: theme.borderDefault,
          }}
          {...hookProps('team-schedule-button-hero-remind-attendance')}
        >
          <Ionicons color={theme.accentPrimary} name="notifications-outline" size={20} />
          <Text className="text-base font-bold leading-5" numberOfLines={2} style={{ color: theme.textPrimary }}>
            Cobrar presença
          </Text>
        </Pressable>
        </AppView>
        ) : null}

        <AppView span={{ base: 1, md: 1 }}>
        <Pressable
          accessibilityRole="button"
          className="min-h-[52px] w-full flex-row items-center justify-center gap-2 rounded-lg border px-3"
          onPress={onOpenDetails}
          style={{
            backgroundColor: theme.surfaceBase,
            borderColor: theme.borderDefault,
          }}
          {...hookProps('team-schedule-button-hero-open-details')}
        >
          <Ionicons color={theme.accentPrimary} name="information-circle-outline" size={20} />
          <Text className="text-base font-bold leading-5" numberOfLines={2} style={{ color: theme.textPrimary }}>
            Detalhes
          </Text>
        </Pressable>
        </AppView>

        {canShowPreMatchEntryPoint ? (
          <AppView span={{ base: 1, md: 1 }}>
            <PreMatchButton
              hookId="team-schedule-button-hero-pre-match"
              onPress={onOpenPreMatch}
              theme={theme}
            />
          </AppView>
        ) : null}

        <AppView span={{ base: 1, md: 1 }}>
        <Pressable
          accessibilityRole="button"
          className="min-h-[52px] w-full flex-row items-center justify-center gap-2 rounded-lg border px-3"
          disabled={isAttendanceResponseSaving}
          onPress={onOpenAttendanceOptions}
          style={{
            backgroundColor: responseButtonBackground,
            borderColor: selectedAlternative?.tone ?? theme.borderDefault,
            opacity: isAttendanceResponseSaving ? 0.5 : 1,
          }}
          {...hookProps('team-schedule-button-hero-open-attendance-options')}
        >
          <Ionicons color={responseButtonIconColor} name={responseButtonIconName} size={20} />
          <Text className="text-base font-bold leading-5" numberOfLines={2} style={{ color: responseButtonTextColor }}>
            {responseButtonLabel}
          </Text>
        </Pressable>
        </AppView>

        <AppView span={{ base: 1, md: 1 }}>
        <Pressable
          accessibilityRole="button"
          className="min-h-[52px] w-full flex-row items-center justify-center gap-2 rounded-lg border px-3"
          disabled={isAttendanceResponseSaving}
          onPress={onConfirmAttendance}
          style={{
            backgroundColor: confirmButtonBackground,
            borderColor: selectedAlternative ? theme.borderDefault : theme.accentPrimary,
            opacity: isAttendanceResponseSaving ? 0.5 : 1,
          }}
          {...hookProps('team-schedule-button-hero-confirm-attendance')}
        >
          <Ionicons color={confirmButtonIconColor} name="checkmark-circle-outline" size={20} />
          <Text className="text-base font-bold leading-5" style={{ color: confirmButtonTextColor }}>
            {confirmLabel}
          </Text>
        </Pressable>
        </AppView>
      </AppView>
    </View>
  );
}

function ScheduleListCard({ item, theme }: { item: ScheduleItem; theme: TeamExperienceTheme }) {
  return (
    <Pressable
      accessibilityRole="button"
      className="flex-row gap-3 rounded-xl border p-3"
      style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault, opacity: item.status === 'CANCELLED' ? 0.66 : 1 }}
      {...hookProps(`team-schedule-card-match-${item.id}`)}
    >
      <CalendarBadge day={item.day} month={item.month} theme={theme} />
      <View className="min-w-0 flex-1 gap-2">
        <View className="flex-row items-start justify-between gap-2">
          <View className="min-w-0 flex-1">
            <Text className="text-xl font-bold leading-6" style={{ color: theme.textPrimary }}>
              {item.opponent}
            </Text>
            <Text className="text-sm leading-5" style={{ color: theme.textMuted }}>
              {item.dateLabel} as {item.timeLabel} - {item.venue}
            </Text>
          </View>
          <StatusPill status={item.status} theme={theme} />
        </View>

        <View className="flex-row flex-wrap gap-2">
          <InfoChip label={getModalityLabel(item.modality)} theme={theme} />
          <InfoChip label={getAgeCategoryShortLabel(item.ageCategory)} theme={theme} />
          <InfoChip label={getGenderCategoryShortLabel(item.genderCategory)} theme={theme} />
          <InfoChip label={`${item.frameCount} quadro${item.frameCount > 1 ? 's' : ''}`} theme={theme} />
        </View>

        <AttendanceBar attendance={item.attendance} compact theme={theme} />
      </View>
    </Pressable>
  );
}

function PreMatchButton({
  hookId,
  onPress,
  theme,
}: {
  hookId: string;
  onPress: () => void;
  theme: TeamExperienceTheme;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className="min-h-[52px] w-full flex-row items-center justify-center gap-2 rounded-lg px-3"
      onPress={onPress}
      style={{ backgroundColor: theme.accentPrimary }}
      {...hookProps(hookId)}
    >
      <Ionicons color={theme.accentOnPrimary} name="play-circle-outline" size={20} />
      <Text className="text-base font-bold leading-5" numberOfLines={2} style={{ color: theme.accentOnPrimary }}>
        Pré-jogo
      </Text>
    </Pressable>
  );
}

function NearbyTeamCard({ suggestion, theme }: { suggestion: NearbyTeamSuggestion; theme: TeamExperienceTheme }) {
  return (
    <Pressable
      accessibilityRole="button"
      className="gap-3 rounded-xl border p-4 w-full"
      style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
      {...hookProps(`team-schedule-card-nearby-${suggestion.id}`)}
    >
      <View className="flex-row items-center gap-3">
        <View className="h-12 w-12 items-center justify-center rounded-full" style={{ backgroundColor: theme.surfaceBase }}>
          <Ionicons color={theme.accentPrimary} name="shield-outline" size={22} />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="text-xl font-bold leading-6" style={{ color: theme.textPrimary }}>
            {suggestion.name}
          </Text>
          <Text className="text-sm leading-5" style={{ color: theme.textMuted }}>
            {suggestion.location}
          </Text>
        </View>
      </View>

      <View className="flex-row flex-wrap gap-2">
        <InfoChip iconName="navigate-outline" label={suggestion.distanceLabel} theme={theme} />
        <InfoChip iconName="analytics-outline" label={suggestion.rankLabel} theme={theme} />
      </View>
      <Text className="text-sm leading-5" style={{ color: theme.textMuted }}>
        {suggestion.modalities.map(getModalityLabel).join(' / ')}
      </Text>
    </Pressable>
  );
}

function PreMatchFramePickerModal({
  onClose,
  onSelect,
  theme,
  visible,
}: {
  onClose: () => void;
  onSelect: (frameType: PreMatchFrameType) => void;
  theme: TeamExperienceTheme;
  visible: boolean;
}) {
  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View className="flex-1 items-center justify-center bg-black/75 px-4" {...hookProps('team-schedule-pre-match-frame-modal-overlay')}>
        <View
          className="w-full max-w-[420px] gap-4 rounded-xl border p-4"
          style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
          {...hookProps('team-schedule-pre-match-frame-modal-card')}
        >
          <View className="flex-row items-start justify-between gap-3">
            <View className="min-w-0 flex-1 gap-1">
              <Text className="font-slab text-3xl uppercase" style={{ color: theme.accentPrimary }}>
                Pre-jogo
              </Text>
              <Text className="text-base leading-5" style={{ color: theme.textMuted }}>
                Escolha qual quadro sera configurado agora.
              </Text>
            </View>
            <Pressable accessibilityRole="button" className="h-10 w-10 items-center justify-center" onPress={onClose} {...hookProps('team-schedule-pre-match-frame-modal-button-close')}>
              <Ionicons color={theme.accentPrimary} name="close" size={20} />
            </Pressable>
          </View>

          <AppView gap={8} grid={{ base: 2 }} {...hookProps('team-schedule-pre-match-frame-modal-options')}>
            <AppView span={1}>
              <PreMatchFrameOption
                description="Fluxo padrao quando o compromisso tem dois quadros."
                label="2º"
                onPress={() => onSelect('SECOND_FRAME')}
                theme={theme}
              />
            </AppView>
            <AppView span={1}>
            <PreMatchFrameOption
              description="Use quando for configurar o quadro principal."
              label="1º"
              onPress={() => onSelect('FIRST_FRAME')}
              theme={theme}
            />
            </AppView>
          </AppView>
        </View>
      </View>
    </Modal>
  );
}

function PreMatchFrameOption({
  description,
  label,
  onPress,
  theme,
}: {
  description: string;
  label: string;
  onPress: () => void;
  theme: TeamExperienceTheme;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className="min-h-[58px] flex-row items-center gap-3 rounded-2xl border px-3 py-2 w-full text-center"
      onPress={onPress}
      style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault }}
    >
      
      <View className="text-center w-full items-center">
        <View className="text-center w-full items-center py-3">
          <Text className="text-[70px] font-slab font-bold leading-3" style={{ color: theme.textPrimary }}>
            {label}
          </Text>
          <Text className="text-xl font-slab uppercase" style={{ color: theme.textPrimary }}>
            quadro
          </Text>
        </View>
        {/*<Text className="text-base leading-4 w-full" style={{ color: theme.textMuted }}>
          {description}
        </Text>*/}
      </View>
      
    </Pressable>
  );
}

function ScheduleCreateModal({
  onClose,
  team,
  theme,
  visible,
}: {
  onClose: () => void;
  team: TeamSummary;
  theme: TeamExperienceTheme;
  visible: boolean;
}) {
  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View className="flex-1 items-center justify-center bg-black/75 px-4" {...hookProps('team-schedule-create-modal-overlay')}>
        <View
          className="w-full max-w-[380px] gap-4 rounded-xl border p-4"
          style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
          {...hookProps('team-schedule-create-modal-card')}
        >
          <View className="flex-row items-start justify-between gap-3">
            <View className="min-w-0 flex-1">
              <Text className="font-slab text-[32px] uppercase leading-9" style={{ color: theme.accentPrimary }}>
                Agendar jogo
              </Text>
              <Text className="text-sm leading-5" style={{ color: theme.textMuted }}>
                Fluxo visual para {team.name}. A persistencia entra na proxima etapa.
              </Text>
            </View>
            <Pressable accessibilityRole="button" className="h-10 w-10 items-center justify-center rounded-lg" onPress={onClose} style={{ backgroundColor: theme.surfaceBase }}>
              <Ionicons color={theme.accentPrimary} name="close" size={20} />
            </Pressable>
          </View>

          <View className="gap-3">
            <ModalStep iconName="calendar-outline" label="Data e horario" value="08/08 as 15:00" theme={theme} />
            <ModalStep iconName="football-outline" label="Modalidade e quadros" value="Futsal - 2 quadros" theme={theme} />
            <ModalStep iconName="shield-outline" label="Adversario" value="Time do app ou adversario local" theme={theme} />
            <ModalStep iconName="location-outline" label="Local" value="Quadra cadastrada ou local manual" theme={theme} />
            <ModalStep iconName="megaphone-outline" label="Visibilidade" value="Interno, liberar agora ou programar" theme={theme} />
          </View>

          <Pressable
            accessibilityRole="button"
            className="min-h-[52px] items-center justify-center rounded-lg px-4"
            onPress={onClose}
            style={{ backgroundColor: theme.accentPrimary }}
            {...hookProps('team-schedule-create-modal-button-close')}
          >
            <Text className="text-lg font-bold leading-6" style={{ color: theme.accentOnPrimary }}>
              Fechar preview
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function ScheduleDetailsModal({
  attendanceResponse,
  canManageSchedule,
  canShowPreMatchEntryPoint,
  configuredFrameCountForContext,
  configuredSquads,
  crestUri,
  isAttendanceResponseSaving,
  item,
  onClose,
  onConfirmAttendance,
  onOpenAttendanceOptions,
  onOpenPreMatch,
  rosterMembers,
  squad,
  teamName,
  theme,
  visible,
}: {
  attendanceResponse?: AttendanceResponseOption | null;
  canManageSchedule: boolean;
  canShowPreMatchEntryPoint: boolean;
  configuredFrameCountForContext?: 1 | 2 | null;
  configuredSquads: TeamSquad[];
  crestUri?: string | null;
  isAttendanceResponseSaving: boolean;
  item: ScheduleItem;
  onClose: () => void;
  onConfirmAttendance: () => void;
  onOpenAttendanceOptions: () => void;
  onOpenPreMatch: () => void;
  rosterMembers: TeamRosterMember[];
  squad?: TeamSquad | null;
  teamName: string;
  theme: TeamExperienceTheme;
  visible: boolean;
}) {
  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View className="flex-1 items-center justify-center bg-black/75 px-4" {...hookProps('team-schedule-details-modal-overlay')}>
        <View
          className="w-full max-w-[420px] overflow-hidden rounded-xl border"
          style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault, maxHeight: '90%' }}
          {...hookProps('team-schedule-details-modal-card')}
        >
          <ScrollView
            contentContainerClassName="gap-4 p-4"
            showsVerticalScrollIndicator={false}
            {...hookProps('team-schedule-details-modal-scroll')}
          >
            <View className="flex-row items-start justify-between gap-3">
              <View className="min-w-0 flex-1">
                <Text className="font-slab text-4xl uppercase" style={{ color: theme.accentPrimary }}>
                  Próximo jogo
                </Text>
                {/*<Text className="text-base leading-5" style={{ color: theme.textMuted }}>
                  {teamName} x {item.opponent}
                </Text>*/}
              </View>
              <Pressable accessibilityRole="button" className="h-10 w-10 items-center justify-center rounded-lg" onPress={onClose}>
                <Ionicons color={theme.accentPrimary} name="close" size={20} />
              </Pressable>
            </View>

            <ScheduledMatchSummary
              context={{
                configuredFrameCountForContext,
                configuredModalities: configuredSquads.map((squad) => squad.modality),
                configuredSquads,
              }}
              hookPrefix="team-schedule-details-summary"
              item={buildScheduledMatchSummaryItem(item, teamName, crestUri)}
              theme={theme}
            />

            {canShowPreMatchEntryPoint ? (
              <PreMatchButton
                hookId="team-schedule-details-button-pre-match"
                onPress={onOpenPreMatch}
                theme={theme}
              />
            ) : null}

            {canManageSchedule ? (
              <OpponentContactCard item={item} theme={theme} />
            ) : null}

            <AttendanceRosterByFrame
              configuredFrameCountForContext={configuredFrameCountForContext}
              configuredSquads={configuredSquads}
              item={item}
              rosterMembers={rosterMembers}
              squad={squad}
              theme={theme}
            />

            <AttendanceActionButtons
              attendanceResponse={attendanceResponse}
              hookPrefix="team-schedule-details"
              isSaving={isAttendanceResponseSaving}
              onConfirmAttendance={onConfirmAttendance}
              onOpenAttendanceOptions={onOpenAttendanceOptions}
              theme={theme}
            />

            {canManageSchedule ? (
              <View className="flex-row gap-2" {...hookProps('team-schedule-details-container-manager-actions')}>
                <Pressable accessibilityRole="button" className="min-h-[46px] flex-1 items-center justify-center rounded-lg border px-3" style={{ borderColor: theme.borderDefault }}>
                  <Text className="text-base font-bold leading-5" style={{ color: theme.textPrimary }}>
                    Editar
                  </Text>
                </Pressable>
                <Pressable accessibilityRole="button" className="min-h-[46px] flex-1 items-center justify-center rounded-lg border px-3" style={{ borderColor: '#D85C5C' }}>
                  <Text className="text-base font-bold leading-5" style={{ color: '#D85C5C' }}>
                    Cancelar
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function OpponentContactCard({ item, theme }: { item: ScheduleItem; theme: TeamExperienceTheme }) {
  const contact = item.opponentContact;
  const whatsappUrl = contact ? buildWhatsAppContactUrl(contact.contactPhone, contact.displayName) : null;

  return (
    <View 
      className="gap-3 rounded-lg p-3" 
      style={{ backgroundColor: theme.surfaceBase }} 
      {...hookProps('team-schedule-details-card-opponent-contact')}
    >
      <View className="flex-row items-center gap-2" {...hookProps('team-schedule-details-opponent-contact-title-row')}>
        <Ionicons color={theme.accentPrimary} name="chatbubble-ellipses-outline" size={18} />
        <Text className="text-2xl font-slab font-bold uppercase leading-4" style={{ color: theme.accentPrimary }}>
          Contato
        </Text>
      </View>
      {contact ? (
        <View className="gap-2" {...hookProps('team-schedule-details-opponent-contact-content')}>
          <PersonAvatarSummary
            avatarSize={65}
            avatarUrl={contact.avatarUrl ?? item.opponentCrestUrl}
            fallbackIconName="person-circle-outline"
            hookId="team-schedule-details-opponent-contact-summary"
            name={contact.displayName}
            nameClassName="text-xl font-bold leading-5"
            showNumber={false}
            showPositions={false}
            supportingText={item.opponent}
            supportingTextClassName="text-base leading-5"
            theme={theme}
          />
          <View className="gap-1 mb-3" {...hookProps('team-schedule-details-opponent-contact-info')}>
            <Text className="text-base font-bold leading-5" style={{ color: theme.textPrimary }} {...hookProps('team-schedule-details-opponent-contact-phone')}>
              {contact.contactPhone}
            </Text>
            {contact.contactEmail ? (
              <Text className="text-base leading-5" style={{ color: theme.textMuted }} {...hookProps('team-schedule-details-opponent-contact-email')}>
                {contact.contactEmail}
              </Text>
            ) : null}
          </View>
          <View className="flex-row gap-2 pt-1" {...hookProps('team-schedule-details-opponent-contact-actions')}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: true }}
              className="min-h-[42px] flex-1 flex-row items-center justify-center gap-2 rounded-lg border px-3"
              disabled
              style={{ borderColor: theme.borderDefault, opacity: 0.55 }}
              {...hookProps('team-schedule-details-opponent-contact-button-internal')}
            >
              <Ionicons color={theme.textMuted} name="chatbox-outline" size={18} />
              <Text className="text-lg font-bold leading-4" style={{ color: theme.textMuted }}>
                Enviar mensagem
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              className="min-h-[42px] flex-1 flex-row items-center justify-center gap-2 rounded-lg px-3"
              disabled={!whatsappUrl}
              onPress={() => {
                if (whatsappUrl) {
                  void Linking.openURL(whatsappUrl);
                }
              }}
              style={{ backgroundColor: theme.accentPrimary, opacity: whatsappUrl ? 1 : 0.55 }}
              {...hookProps('team-schedule-details-opponent-contact-button-whatsapp')}
            >
              <Ionicons color={theme.accentOnPrimary} name="logo-whatsapp" size={18} />
              <Text className="text-lg font-bold leading-4" style={{ color: theme.accentOnPrimary }}>
                WhatsApp
              </Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Text className="text-base leading-5" style={{ color: theme.textMuted }} {...hookProps('team-schedule-details-opponent-contact-empty')}>
          Nao existe um contato configurado para o time.
        </Text>
      )}
    </View>
  );
}

function buildWhatsAppContactUrl(phone: string, displayName: string) {
  const digits = phone.replace(/\D/g, '');
  const internationalDigits = digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;

  if (!internationalDigits || internationalDigits.length < 10) {
    return null;
  }

  const message = encodeURIComponent(`Ola, ${displayName}. Gostaria de falar sobre o proximo jogo.`);
  return `https://wa.me/${internationalDigits}?text=${message}`;
}

function AttendanceRosterByFrame({
  configuredFrameCountForContext,
  configuredSquads,
  item,
  rosterMembers,
  squad,
  theme,
}: {
  configuredFrameCountForContext?: 1 | 2 | null;
  configuredSquads: TeamSquad[];
  item: ScheduleItem;
  rosterMembers: TeamRosterMember[];
  squad?: TeamSquad | null;
  theme: TeamExperienceTheme;
}) {
  const attendanceMembers = getScheduleAttendanceMembers(item);
  const attendanceByTeamMemberId = new Map(attendanceMembers.map((member) => [member.teamMemberId, member]));
  const effectiveFrameCount = item.frameCount === 2 || configuredFrameCountForContext === 2 ? 2 : 1;
  const rosterSquads = getScheduleRosterSquads(item, configuredSquads, squad);
  const selectedSquadId = squad?.id ?? null;
  const frameGroups = teamRosterPresentation.getRosterFrameGroups(effectiveFrameCount);
  const [selectedFrameType, setSelectedFrameType] = useState(frameGroups[0]?.frameType ?? 'UNASSIGNED');
  const activeGroup = frameGroups.find((group) => group.frameType === selectedFrameType) ?? frameGroups[0];
  const shouldUseFrameTabs = frameGroups.length > 1;
  const committeeMembers = getAttendanceOperationalMembers(attendanceByTeamMemberId, rosterMembers, 'COMMITTEE', item.modality, selectedSquadId, rosterSquads);
  const directorMembers = getAttendanceOperationalMembers(attendanceByTeamMemberId, rosterMembers, 'DIRECTOR', item.modality, selectedSquadId, rosterSquads);
  const presidentMembers = getAttendanceOperationalMembers(attendanceByTeamMemberId, rosterMembers, 'PRESIDENT', item.modality, selectedSquadId, rosterSquads);
  const knownRosterMemberIds = new Set(rosterMembers.map((member) => member.id));
  const unknownAttendanceMembers = attendanceMembers.filter((member) => !knownRosterMemberIds.has(member.teamMemberId));

  useEffect(() => {
    setSelectedFrameType(frameGroups[0]?.frameType ?? 'UNASSIGNED');
  }, [frameGroups[0]?.frameType, frameGroups.length, item.id]);

  function renderFrameGroup(frameGroup: TeamRosterFrameGroup) {
    const frameMembers = teamRosterPresentation.sortRosterMembersByTacticalPosition(
      rosterMembers
        .filter((member) => attendanceByTeamMemberId.has(member.id))
        .filter((member) => member.roles.includes('PLAYER'))
        .filter((member) => teamRosterPresentation.isMemberAssignedToFrame(member, item.modality, frameGroup.frameType, effectiveFrameCount, rosterSquads, selectedSquadId)),
      item.modality,
      (member) => teamRosterPresentation.getMemberFramePositionLabels(member, item.modality, frameGroup.frameType, effectiveFrameCount, rosterSquads, selectedSquadId),
    );
    const headCoachMembers = teamRosterPresentation
      .getFrameHeadCoachMembers(rosterMembers, item.modality, frameGroup.frameType, rosterSquads, selectedSquadId)
      .filter((member) => attendanceByTeamMemberId.has(member.id));
    const hasFrameContent = frameMembers.length || headCoachMembers.length;

    return (
      <View className="gap-2" {...hookProps(`team-schedule-details-container-attendance-${frameGroup.frameType.toLowerCase()}`)}>
        {!shouldUseFrameTabs ? (
          <Text className="text-sm font-bold uppercase leading-4" style={{ color: theme.textMuted }}>
            {frameGroup.label}
          </Text>
        ) : null}

        {hasFrameContent ? (
          <>
            {frameMembers.map((member) => {
              const attendanceMember = attendanceByTeamMemberId.get(member.id);

              if (!attendanceMember) {
                return null;
              }

              const positionLabels = teamRosterPresentation.getMemberFramePositionLabels(member, item.modality, frameGroup.frameType, effectiveFrameCount, rosterSquads, selectedSquadId);
              const shirtNumber = teamRosterPresentation.getMemberJerseyNumber(member, item.modality, frameGroup.frameType, rosterSquads, selectedSquadId);

              return (
                <AttendanceRosterPlayerRow
                  attendanceMember={attendanceMember}
                  key={`${frameGroup.frameType}-${member.id}`}
                  member={member}
                  modality={item.modality}
                  positionLabels={positionLabels}
                  shirtNumber={shirtNumber}
                  theme={theme}
                />
              );
            })}
            {headCoachMembers.map((member) => {
              const attendanceMember = attendanceByTeamMemberId.get(member.id);

              if (!attendanceMember) {
                return null;
              }

              return (
                <AttendanceRosterOperationalMemberRow
                  attendanceMember={attendanceMember}
                  key={`head-coach-${frameGroup.frameType}-${member.id}`}
                  member={member}
                  supportingText="Técnico"
                  theme={theme}
                />
              );
            })}
          </>
        ) : (
          <Text className="text-sm leading-5" style={{ color: theme.textMuted }}>
            Nenhum atleta elegivel neste quadro.
          </Text>
        )}
      </View>
    );
  }

  return (
    <View className="gap-3 rounded-lg p-3" 
      style={{ backgroundColor: theme.surfaceBase }} 
      {...hookProps('team-schedule-details-container-attendance-roster')}
    >
      <View className="flex-row items-center gap-2">
        <Ionicons color={theme.accentPrimary} name="people-outline" size={18} />
        <Text className="font-slab text-2xl uppercase leading-6" style={{ color: theme.accentPrimary }}>
          Elenco
        </Text>
      </View>

      {shouldUseFrameTabs ? (
        <View className="flex-row gap-2" {...hookProps('team-schedule-details-container-attendance-frame-tabs')}>
          {frameGroups.map((group) => {
            const isSelected = group.frameType === activeGroup?.frameType;

            return (
              <Pressable
                accessibilityRole="tab"
                className="min-h-[38px] flex-1 items-center justify-center rounded-lg px-3"
                key={group.frameType}
                onPress={() => setSelectedFrameType(group.frameType)}
                style={{ backgroundColor: isSelected ? theme.accentPrimary : theme.surfaceCard }}
                {...hookProps(`team-schedule-details-tab-attendance-${group.frameType.toLowerCase()}`)}
              >
                <Text
                  className="text-sm font-bold leading-4"
                  numberOfLines={1}
                  style={{ color: isSelected ? theme.accentOnPrimary : theme.textPrimary }}
                >
                  {group.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {activeGroup ? (
        renderFrameGroup(activeGroup)
      ) : null}

      <AttendanceOperationalSection iconName="people-outline" members={committeeMembers} roleLabel="Comissão" sectionKey="committee" statusByMemberId={attendanceByTeamMemberId} theme={theme} />
      <AttendanceOperationalSection iconName="briefcase-outline" members={directorMembers} roleLabel="Diretoria" sectionKey="directors" statusByMemberId={attendanceByTeamMemberId} theme={theme} />
      <AttendanceOperationalSection iconName="ribbon-outline" members={presidentMembers} roleLabel="Presidência" sectionKey="presidents" statusByMemberId={attendanceByTeamMemberId} theme={theme} />

      {unknownAttendanceMembers.length ? (
        <View className="gap-2" {...hookProps('team-schedule-details-container-attendance-unknown')}>
          <Text className="text-sm font-bold uppercase leading-4" style={{ color: theme.textMuted }}>
            Outros integrantes
          </Text>
          {unknownAttendanceMembers.map((member) => (
            <AttendanceRosterMemberRow key={`unknown-${member.teamMemberId}`} member={member} theme={theme} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function AttendanceRosterPlayerRow({
  attendanceMember,
  member,
  modality,
  positionLabels,
  shirtNumber,
  theme,
}: {
  attendanceMember: ScheduleAttendanceMember;
  member: TeamRosterMember;
  modality: SportModality;
  positionLabels: string[];
  shirtNumber: number | null;
  theme: TeamExperienceTheme;
}) {
  const status = getAttendanceMemberStatus(attendanceMember.responseStatus, theme);
  const positionColors = positionLabels.map((positionLabel) =>
    getModalityPositionGroupColor(getModalityPositionGroupByShortLabel(modality, positionLabel)),
  );

  return (
    <View className="flex-row items-center gap-2 rounded-lg p-2" style={{ backgroundColor: theme.surfaceCard }} {...hookProps(`team-schedule-details-attendance-player-${member.id}`)}>
      <View className="min-w-0 flex-1">
        <PersonAvatarSummary
          avatarSize={54}
          avatarUrl={member.avatarUrl}
          hookId={`team-schedule-details-attendance-player-summary-${member.id}`}
          name={member.displayName}
          nameClassName="text-xl font-slab uppercase leading-5"
          positionColors={positionColors}
          positionLabels={positionLabels}
          shirtNumber={shirtNumber}
          showName
          showNumber
          showPositions
          theme={theme}
        />
      </View>
      <AttendanceStatusBadge hookId={`team-schedule-details-attendance-player-status-badge-${member.id}`} status={status} />
    </View>
  );
}

function AttendanceOperationalSection({
  iconName,
  members,
  roleLabel,
  sectionKey,
  statusByMemberId,
  theme,
}: {
  iconName: keyof typeof Ionicons.glyphMap;
  members: TeamRosterMember[];
  roleLabel: string;
  sectionKey: string;
  statusByMemberId: Map<string, ScheduleAttendanceMember>;
  theme: TeamExperienceTheme;
}) {
  if (!members.length) {
    return null;
  }

  return (
    <View className="gap-2" {...hookProps(`team-schedule-details-container-attendance-${sectionKey}`)}>
      <View className="flex-row items-center gap-2">
        <Ionicons color={theme.accentPrimary} name={iconName} size={16} />
        <Text className="text-sm font-bold uppercase leading-4" style={{ color: theme.textMuted }}>
          {roleLabel}
        </Text>
      </View>
      {members.map((member) => {
        const attendanceMember = statusByMemberId.get(member.id);

        if (!attendanceMember) {
          return null;
        }

        return (
          <AttendanceRosterOperationalMemberRow
            attendanceMember={attendanceMember}
            key={`${roleLabel}-${member.id}`}
            member={member}
            supportingText={roleLabel}
            theme={theme}
          />
        );
      })}
    </View>
  );
}

function AttendanceRosterOperationalMemberRow({
  attendanceMember,
  member,
  supportingText,
  theme,
}: {
  attendanceMember: ScheduleAttendanceMember;
  member: TeamRosterMember;
  supportingText: string;
  theme: TeamExperienceTheme;
}) {
  const status = getAttendanceMemberStatus(attendanceMember.responseStatus, theme);

  return (
    <View className="flex-row items-center gap-2 rounded-lg p-2" style={{ backgroundColor: theme.surfaceCard }} {...hookProps(`team-schedule-details-attendance-operational-${member.id}`)}>
      <View className="min-w-0 flex-1">
        <PersonAvatarSummary
          accentColor={status.color}
          avatarSize={48}
          avatarUrl={member.avatarUrl}
          hookId={`team-schedule-details-attendance-operational-summary-${member.id}`}
          name={member.displayName}
          nameClassName="text-base font-bold uppercase leading-5"
          showNumber={false}
          showPositions={false}
          supportingText={supportingText}
          supportingTextClassName="text-sm font-bold uppercase leading-4"
          theme={theme}
        />
      </View>
      <AttendanceStatusBadge hookId={`team-schedule-details-attendance-operational-status-badge-${member.id}`} status={status} />
    </View>
  );
}

function AttendanceStatusBadge({
  hookId,
  status,
}: {
  hookId: string;
  status: { color: string; iconName: keyof typeof Ionicons.glyphMap; label: string };
}) {
  return (
    <View className="flex-row items-center gap-1 rounded-full px-2 py-1" style={{ backgroundColor: `${status.color}18` }} {...hookProps(hookId)}>
      <Ionicons color={status.color} name={status.iconName} size={20} />
      <Text className="text-xs font-bold leading-4" style={{ color: status.color }}>
        {status.label}
      </Text>
    </View>
  );
}

function AttendanceRosterMemberRow({
  member,
  theme,
}: {
  member: ScheduleAttendanceMember;
  theme: TeamExperienceTheme;
}) {
  const status = getAttendanceMemberStatus(member.responseStatus, theme);
  const displayName = member.nickname || member.fullName;
  const supportingText = member.nickname ? member.fullName : status.label;

  return (
    <View className="flex-row items-center gap-2 rounded-lg p-2" style={{ backgroundColor: theme.surfaceCard }} {...hookProps(`team-schedule-details-attendance-member-${member.teamMemberId}`)}>
      <View className="min-w-0 flex-1">
        <PersonAvatarSummary
          accentColor={status.color}
          avatarSize={42}
          avatarUrl={member.avatarUrl}
          hookId={`team-schedule-details-attendance-member-summary-${member.teamMemberId}`}
          name={displayName}
          nameClassName="text-base font-bold uppercase leading-5"
          showNumber={false}
          showPositions={false}
          supportingText={supportingText}
          supportingTextClassName="text-sm leading-4"
          theme={theme}
        />
      </View>
      <AttendanceStatusBadge hookId={`team-schedule-details-attendance-member-status-badge-${member.teamMemberId}`} status={status} />
    </View>
  );
}

function AttendanceActionButtons({
  attendanceResponse,
  hookPrefix,
  isSaving,
  onConfirmAttendance,
  onOpenAttendanceOptions,
  theme,
}: {
  attendanceResponse?: AttendanceResponseOption | null;
  hookPrefix: string;
  isSaving: boolean;
  onConfirmAttendance: () => void;
  onOpenAttendanceOptions: () => void;
  theme: TeamExperienceTheme;
}) {
  const selectedAlternative = attendanceResponse && attendanceResponse.value !== 'CONFIRMED' ? attendanceResponse : null;
  const confirmLabel = attendanceResponse?.value === 'CONFIRMED' ? 'Confirmado' : 'Confirmar';
  const confirmButtonBackground = selectedAlternative ? theme.surfaceBase : theme.accentPrimary;
  const confirmButtonTextColor = selectedAlternative ? theme.textPrimary : theme.accentOnPrimary;
  const confirmButtonIconColor = selectedAlternative ? theme.accentPrimary : theme.accentOnPrimary;
  const responseButtonBackground = selectedAlternative?.tone ?? theme.surfaceBase;
  const selectedResponseContentColor = getReadableTextColor(responseButtonBackground, theme.accentOnPrimary);
  const responseButtonTextColor = selectedAlternative ? selectedResponseContentColor : theme.textPrimary;
  const responseButtonIconColor = selectedAlternative ? selectedResponseContentColor : theme.accentPrimary;
  const responseButtonIconName = selectedAlternative?.iconName ?? 'ellipsis-horizontal-circle-outline';
  const responseButtonLabel = selectedAlternative?.label ?? 'Responder';

  return (
    <View className="gap-2" {...hookProps(`${hookPrefix}-container-attendance-actions`)}>
      <Pressable
        accessibilityRole="button"
        className="min-h-[52px] w-full flex-row items-center justify-center gap-2 rounded-lg border px-3"
        disabled={isSaving}
        onPress={onOpenAttendanceOptions}
        style={{
          backgroundColor: responseButtonBackground,
          borderColor: selectedAlternative?.tone ?? theme.borderDefault,
          opacity: isSaving ? 0.5 : 1,
        }}
        {...hookProps(`${hookPrefix}-button-open-attendance-options`)}
      >
        <Ionicons color={responseButtonIconColor} name={responseButtonIconName} size={20} />
        <Text className="text-base font-bold leading-5" numberOfLines={2} style={{ color: responseButtonTextColor }}>
          {responseButtonLabel}
        </Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        className="min-h-[52px] w-full flex-row items-center justify-center gap-2 rounded-lg border px-3"
        disabled={isSaving}
        onPress={onConfirmAttendance}
        style={{
          backgroundColor: confirmButtonBackground,
          borderColor: selectedAlternative ? theme.borderDefault : theme.accentPrimary,
          opacity: isSaving ? 0.5 : 1,
        }}
        {...hookProps(`${hookPrefix}-button-confirm-attendance`)}
      >
        <Ionicons color={confirmButtonIconColor} name="checkmark-circle-outline" size={20} />
        <Text className="text-base font-bold leading-5" style={{ color: confirmButtonTextColor }}>
          {confirmLabel}
        </Text>
      </Pressable>
    </View>
  );
}

function AttendanceResponseModal({
  isSaving,
  onClose,
  onSelect,
  theme,
  visible,
}: {
  isSaving: boolean;
  onClose: () => void;
  onSelect: (option: AttendanceResponseOption) => void;
  theme: TeamExperienceTheme;
  visible: boolean;
}) {
  const options: AttendanceResponseOption[] = [
    { iconName: 'help-circle-outline', label: 'Talvez', tone: '#D7A63A', value: 'MAYBE' },
    { iconName: 'close-circle-outline', label: 'Nâo vou', tone: '#D85C5C', value: 'NOT_GOING' },
    { iconName: 'medkit-outline', label: 'Lesionado', tone: '#D85C5C', value: 'INJURED' },
    { iconName: 'eye-outline', label: 'Vou, mas não vou jogar', tone: theme.textMuted, value: 'GOING_NOT_PLAYING' },
  ];

  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View className="flex-1 items-center justify-center bg-black/75 px-4" {...hookProps('team-schedule-attendance-modal-overlay')}>
        <View
          className="w-full max-w-[380px] gap-4 rounded-xl border p-4"
          style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
          {...hookProps('team-schedule-attendance-modal-card')}
        >
          <View className="flex-row items-start justify-between gap-3">
            <View className="min-w-0 flex-1">
              <Text className="font-slab text-3xl uppercase" style={{ color: theme.accentPrimary }}>
                Responder
              </Text>
              <Text className="text-base leading-5 mb-3" style={{ color: theme.textMuted }}>
                Escolha uma alternativa para sua presenca neste jogo.
              </Text>
            </View>
            <Pressable accessibilityRole="button" className="h-10 w-10 items-center justify-center rounded-lg" 
              onPress={onClose} 
              // style={{ backgroundColor: theme.surfaceBase }}
            >
              <Ionicons color={theme.accentPrimary} name="close" size={20} />
            </Pressable>
          </View>

          <View className="gap-2">
            {options.map((option) => (
              <Pressable
                accessibilityRole="button"
                className="min-h-[52px] flex-row items-center gap-3 rounded-lg px-4 py-4"
                disabled={isSaving}
                key={option.label}
                onPress={() => onSelect(option)}
                style={{ backgroundColor: theme.surfaceBase, opacity: isSaving ? 0.5 : 1 }}
                {...hookProps(`team-schedule-button-attendance-${option.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`)}
              >
                <Ionicons color={option.tone} name={option.iconName} size={32} />
                <Text className="min-w-0 flex-1 text-xl font-bold leading-5" style={{ color: theme.textPrimary }}>
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

function ScheduleActionPreviewModal({
  actionLabel,
  body,
  closeAsPrimary = false,
  iconName,
  isActionLoading = false,
  onClose,
  onPrimaryAction,
  theme,
  title,
  visible,
}: {
  actionLabel?: string;
  body: string;
  closeAsPrimary?: boolean;
  iconName: keyof typeof Ionicons.glyphMap;
  isActionLoading?: boolean;
  onClose: () => void;
  onPrimaryAction?: () => void;
  theme: TeamExperienceTheme;
  title: string;
  visible: boolean;
}) {
  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View className="flex-1 items-center justify-center bg-black/75 px-4" {...hookProps('team-schedule-action-modal-overlay')}>
        <View
          className="w-full max-w-[380px] gap-4 rounded-xl border p-4"
          style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
          {...hookProps(`team-schedule-action-modal-${title.toLowerCase().replace(/\s+/g, '-')}`)}
        >
          <View className="items-center gap-3">
            <View className="items-center gap-3 flex-row">
              <View className="h-14 w-14 items-center justify-center rounded-full"
                // style={{ backgroundColor: theme.surfaceBase }}
              >
                <Ionicons color={theme.accentPrimary} name={iconName} size={38} />
              </View>
              <Text className="text-center font-slab text-[32px] uppercase leading-9" style={{ color: theme.accentPrimary }}>
                {title}
              </Text>
            </View>
            <Text className="text-center text-base leading-6" style={{ color: theme.textMuted }}>
              {body}
            </Text>
          </View>

          {onPrimaryAction ? (
            <Pressable
              accessibilityRole="button"
              className="min-h-[52px] items-center justify-center rounded-lg px-4"
              disabled={isActionLoading}
              onPress={onPrimaryAction}
              style={{ backgroundColor: theme.accentPrimary, opacity: isActionLoading ? 0.7 : 1 }}
            >
              <Text className="text-lg font-bold leading-6" style={{ color: theme.accentOnPrimary }}>
                {isActionLoading ? 'Enviando...' : actionLabel ?? 'Confirmar'}
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            accessibilityRole="button"
            className="min-h-[52px] items-center justify-center rounded-lg border px-4"
            onPress={onClose}
            style={{
              backgroundColor: closeAsPrimary ? theme.accentPrimary : 'transparent',
              borderColor: closeAsPrimary ? theme.accentPrimary : theme.borderDefault,
            }}
          >
            <Text className="text-lg font-bold leading-6" style={{ color: closeAsPrimary ? theme.accentOnPrimary : theme.textPrimary }}>
              Fechar
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function ModalStep({
  iconName,
  label,
  theme,
  value,
}: {
  iconName: keyof typeof Ionicons.glyphMap;
  label: string;
  theme: TeamExperienceTheme;
  value: string;
}) {
  return (
    <View className="flex-row items-center gap-3 rounded-lg p-3" style={{ backgroundColor: theme.surfaceBase }}>
      <Ionicons color={theme.accentPrimary} name={iconName} size={20} />
      <View className="min-w-0 flex-1">
        <Text className="text-sm font-bold uppercase leading-4" style={{ color: theme.accentPrimary }}>
          {label}
        </Text>
        <Text className="text-base leading-5" style={{ color: theme.textPrimary }}>
          {value}
        </Text>
      </View>
    </View>
  );
}

function SectionHeader({
  actionLabel,
  iconName,
  subtitle,
  theme,
  title,
}: {
  actionLabel: string;
  iconName: keyof typeof Ionicons.glyphMap;
  subtitle: string;
  theme: TeamExperienceTheme;
  title: string;
}) {
  return (
    <View className="flex-row items-end justify-between gap-3 pt-2">
      <View className="min-w-0 flex-1">
        <View className="flex-row items-center gap-2">
          <Ionicons color={theme.accentPrimary} name={iconName} size={22} />
          <Text className="font-slab text-[28px] uppercase leading-8" style={{ color: theme.accentPrimary }}>
            {title}
          </Text>
        </View>
        <Text className="text-sm leading-5" style={{ color: theme.textMuted }}>
          {subtitle}
        </Text>
      </View>
      <Text className="text-sm font-bold leading-5" style={{ color: theme.textMuted }}>
        {actionLabel}
      </Text>
    </View>
  );
}

function AttendanceBar({
  attendance,
  compact = false,
  theme,
}: {
  attendance: AttendanceSummary;
  compact?: boolean;
  theme: TeamExperienceTheme;
}) {
  const total = Math.max(attendance.going + attendance.goingNotPlaying + attendance.maybe + attendance.notGoing + attendance.pending, 1);
  const segments = [
    { color: theme.accentPrimary, value: attendance.going },
    { color: theme.textMuted, value: attendance.goingNotPlaying },
    { color: '#D7A63A', value: attendance.maybe },
    { color: '#D85C5C', value: attendance.notGoing },
    { color: theme.textMuted, value: attendance.pending },
  ];

  return (
    <View className="gap-2" {...hookProps('team-schedule-container-attendance-bar')}>
      <View className="h-2 flex-row overflow-hidden rounded-full" style={{ backgroundColor: theme.surfaceBase }}>
        {segments.map((segment, index) => (
          <View
            key={`${segment.color}-${index}`}
            style={{
              backgroundColor: segment.color,
              width: `${Math.max((segment.value / total) * 100, segment.value > 0 ? 5 : 0)}%`,
            }}
          />
        ))}
      </View>
      {!compact ? (
        <View className="flex-row flex-wrap gap-2">
          <PresenceLabel color={theme.accentPrimary} iconName="checkmark-circle-outline" label={`${attendance.going} confirmados`} theme={theme} />
          {attendance.maybe > 0 ? (
            <PresenceLabel color="#D7A63A" iconName="help-circle-outline" label={`${attendance.maybe} talvez`} theme={theme} />
          ) : null}
          {attendance.notGoing > 0 ? (
            <PresenceLabel color="#D85C5C" iconName="close-circle-outline" label={`${attendance.notGoing} desfalques`} theme={theme} />
          ) : null}
          {attendance.pending > 0 ? (
            <PresenceLabel color={theme.textMuted} iconName="time-outline" label={`${attendance.pending} pendentes`} theme={theme} />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function PresenceLabel({
  color,
  iconName,
  label,
  theme,
}: {
  color: string;
  iconName: keyof typeof Ionicons.glyphMap;
  label: string;
  theme: TeamExperienceTheme;
}) {
  return (
    <View className="flex-row items-center gap-1">
      <Ionicons color={color} name={iconName} size={24} />
      <Text className="text-base leading-4" style={{ color: theme.textMuted }}>
        {label}
      </Text>
    </View>
  );
}

function CalendarBadge({ day, month, theme }: { day: string; month: string; theme: TeamExperienceTheme }) {
  return (
    <View className="h-[78px] w-[68px] items-center overflow-hidden rounded-lg" style={{ backgroundColor: theme.surfaceBase }}>
      <Text className="w-full bg-black/40 py-1 text-center text-base leading-5 py-1" style={{ color: theme.textMuted }}>
        {month}
      </Text>
      <Text className="font-slab text-5xl uppercase leading-4" style={{ color: theme.textPrimary }}>
        {day}
      </Text>
    </View>
  );
}

function StatusPill({ status, theme }: { status: ScheduleStatus; theme: TeamExperienceTheme }) {
  const statusConfig = {
    CANCELLED: { color: '#D85C5C', label: 'Cancelado' },
    INTERNAL: { color: theme.textMuted, label: 'Interno' },
    MATCH_OPEN: { color: '#71C57D', label: 'Partida aberta' },
    RELEASED: { color: theme.accentPrimary, label: 'Liberado' },
  } satisfies Record<ScheduleStatus, { color: string; label: string }>;
  const config = statusConfig[status];

  return (
    <View className="rounded-full border px-3 py-2" style={{ borderColor: config.color }}>
      <Text className="text-xs font-bold uppercase leading-4" style={{ color: config.color }}>
        {config.label}
      </Text>
    </View>
  );
}

function InfoChip({
  iconName,
  label,
  theme,
}: {
  iconName?: keyof typeof Ionicons.glyphMap;
  label: string;
  theme: TeamExperienceTheme;
}) {
  return (
    <View className="flex-row items-center gap-1 rounded-full px-3 py-1" style={{ backgroundColor: theme.surfaceBase }}>
      {iconName ? <Ionicons color={theme.accentPrimary} name={iconName} size={14} /> : null}
      <Text className="text-base leading-4" style={{ color: theme.textPrimary }}>
        {label}
      </Text>
    </View>
  );
}

function getReadableTextColor(backgroundColor: string, fallback: string) {
  const normalized = backgroundColor.trim().replace('#', '');
  const expanded = normalized.length === 3
    ? normalized.split('').map((char) => `${char}${char}`).join('')
    : normalized;

  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) {
    return fallback;
  }

  const red = Number.parseInt(expanded.slice(0, 2), 16);
  const green = Number.parseInt(expanded.slice(2, 4), 16);
  const blue = Number.parseInt(expanded.slice(4, 6), 16);
  const luminance = (red * 299 + green * 587 + blue * 114) / 1000;

  return luminance >= 150 ? '#050F0A' : '#FFFFFF';
}

function formatReminderRetryLabel(seconds: number) {
  const safeSeconds = Math.max(0, seconds);
  const minutes = Math.max(1, Math.ceil(safeSeconds / 60));

  return `${minutes} minuto${minutes === 1 ? '' : 's'}`;
}

function mapAttendanceResponseValueToStatus(
  value: AttendanceResponseValue,
): ScheduledMatchAttendanceResponseStatus | null {
  if (value === 'CONFIRMED') {
    return 'GOING';
  }

  if (value === 'MAYBE') {
    return 'MAYBE';
  }

  if (value === 'NOT_GOING' || value === 'INJURED') {
    return 'NOT_GOING';
  }

  if (value === 'GOING_NOT_PLAYING') {
    return 'GOING_NOT_PLAYING';
  }

  return null;
}

function getScheduleAttendanceMembers(item: ScheduleItem) {
  const seenMemberIds = new Set<string>();

  return [
    ...item.attendanceGroups.going,
    ...item.attendanceGroups.goingNotPlaying,
    ...item.attendanceGroups.maybe,
    ...item.attendanceGroups.notGoing,
    ...item.attendanceGroups.pending,
  ].filter((member) => {
    if (seenMemberIds.has(member.teamMemberId)) {
      return false;
    }

    seenMemberIds.add(member.teamMemberId);
    return true;
  });
}

function getScheduleRosterSquads(
  item: ScheduleItem,
  configuredSquads: TeamSquad[],
  squad?: TeamSquad | null,
) {
  if (squad) {
    return [squad];
  }

  return configuredSquads.filter((candidate) =>
    candidate.status === 'ACTIVE'
    && candidate.modality === item.modality
    && candidate.age_category === item.ageCategory
    && candidate.gender_category === item.genderCategory,
  );
}

function getAttendanceOperationalMembers(
  attendanceByTeamMemberId: Map<string, ScheduleAttendanceMember>,
  rosterMembers: TeamRosterMember[],
  role: TeamRosterStaffRole,
  modality: SportModality,
  selectedSquadId: string | null,
  squads: TeamSquad[],
) {
  return rosterMembers
    .filter((member) => attendanceByTeamMemberId.has(member.id))
    .filter((member) => teamRosterPresentation.isStaffMemberRelatedToRosterContext(member, role, modality, selectedSquadId, squads))
    .sort((left, right) => left.displayName.localeCompare(right.displayName, 'pt-BR', { sensitivity: 'base' }));
}

function findScheduleSquad(item: ScheduleItem, squads: TeamSquad[]) {
  return squads.find((squad) =>
    squad.status === 'ACTIVE'
    && squad.modality === item.modality
    && squad.age_category === item.ageCategory
    && squad.gender_category === item.genderCategory,
  ) ?? null;
}

function findDevPreMatchShortcutItem(
  items: ScheduleItem[],
  shortcut: TeamScheduleDevPreMatchSelectionShortcut | null,
) {
  if (!shortcut) {
    return null;
  }

  const normalizedOpponentNeedle = normalizeShortcutText(shortcut.opponentNameIncludes);
  const candidates = items.filter((item) =>
    item.status !== 'CANCELLED'
    && item.modality === shortcut.modality
    && shortcut.ageCategoryCandidates.includes(item.ageCategory)
    && item.genderCategory === shortcut.genderCategory,
  );

  return candidates.find((item) => normalizeShortcutText(item.opponent).includes(normalizedOpponentNeedle))
    ?? candidates[0]
    ?? null;
}

function normalizeShortcutText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`´]/g, '')
    .toLowerCase()
    .trim();
}

function getAttendanceMemberStatus(
  status: ScheduleAttendanceMember['responseStatus'],
  theme: TeamExperienceTheme,
): { color: string; iconName: keyof typeof Ionicons.glyphMap; label: string } {
  if (status === 'GOING') {
    return { color: theme.accentPrimary, iconName: 'checkmark-circle-outline', label: 'Confirmado' };
  }

  if (status === 'MAYBE') {
    return { color: '#D7A63A', iconName: 'help-circle-outline', label: 'Talvez' };
  }

  if (status === 'GOING_NOT_PLAYING') {
    return { color: theme.textMuted, iconName: 'eye-outline', label: 'Não joga' };
  }

  if (status === 'NOT_GOING' || status === 'CONFIRMED_NO_SHOW') {
    return { color: '#D85C5C', iconName: 'close-circle-outline', label: 'Desfalque' };
  }

  return { color: theme.textMuted, iconName: 'time-outline', label: 'Pendente' };
}

function buildScheduledMatchSummaryItem(
  item: ScheduleItem,
  teamName: string,
  teamCrestUrl?: string | null,
) {
  return {
    ageCategory: item.ageCategory,
    attendance: item.attendance,
    dateLabel: item.dateLabel,
    day: item.day,
    frameCount: item.frameCount,
    genderCategory: item.genderCategory,
    modality: item.modality,
    month: item.month,
    opponentCrestUrl: item.opponentCrestUrl,
    opponentName: item.opponent,
    statusTitle: item.title,
    teamCrestUrl,
    teamName,
    timeLabel: item.timeLabel,
    venue: item.venue,
  };
}

function EmptyState({ theme }: { theme: TeamExperienceTheme }) {
  return (
    <View className="items-center gap-3 rounded-xl border p-6" style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}>
      <Ionicons color={theme.accentPrimary} name="calendar-clear-outline" size={34} />
      <Text className="text-center text-lg font-bold leading-6" style={{ color: theme.textPrimary }}>
        Nenhum jogo nesse contexto
      </Text>
      <Text className="text-center text-sm leading-5" style={{ color: theme.textMuted }}>
        Ajuste os filtros ou agende um novo compromisso.
      </Text>
    </View>
  );
}

function ScheduleLoadingState({ message, theme }: { message: string; theme: TeamExperienceTheme }) {
  return (
    <View className="items-center gap-3 rounded-xl border p-6" style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}>
      <Ionicons color={theme.accentPrimary} name="calendar-outline" size={34} />
      <Text className="text-center text-lg font-bold leading-6" style={{ color: theme.textPrimary }}>
        {message}
      </Text>
    </View>
  );
}
