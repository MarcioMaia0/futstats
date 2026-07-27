import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';

import { ThemeToggle } from '../../../components/inputs/ThemeToggle';
import { ThemedTextureBackground } from '../../../components/layout/ThemedTextureBackground';
import { BackCircleButton } from '../../../components/navigation/BackCircleButton';
import { TeamExperienceBottomBar } from '../../../components/navigation/TeamExperienceBottomBar';
import { isBinaryPersonGender, type PersonGender } from '../../../config/personGender';
import {
  resolveExperienceTheme,
  type TeamExperienceTheme,
  type TeamExperienceThemeOverrides,
  type UserThemePreferenceKey,
} from '../../../theme/teamExperienceTheme';
import {
  fetchTeamSquads,
  type ApprovedMembershipMode,
  type ModalityFrameCounts,
  type SportModality,
  type TeamSquad,
  type TeamSummary,
} from '../../teams/services/teamService';
import {
  NotificationCard,
  type NotificationCardItem,
  type NotificationFilterKey,
} from '../components/NotificationCard';
import { TeamJoinRequestNotificationModal } from '../components/modals/TeamJoinRequestNotificationModal';
import {
  buildApprovalSportContextPayload,
  buildApprovalStaffSquadIdsPayload,
  EMPTY_APPROVAL_TOGGLES,
  hasApprovalPlayerSportContextSelection,
  hasApprovalStaffSportContextSelection,
  isSquadCompatibleWithApplicantGender,
  mapApprovalModeToToggles,
  normalizeApprovalPlayerSportContexts,
  normalizeApprovalStaffSportContexts,
  resolveApprovalModeFromToggles,
  type ApprovalPlayerFrameChoice,
  type ApprovalPlayerSportContext,
  type ApprovalStaffSportContext,
  type ApprovalToggles,
} from '../components/modals/teamJoinRequestApproval';
import {
  approveJoinRequest,
  fetchNotificationsFeed,
  markNotificationRead,
  rejectJoinRequest,
} from '../services/notificationsService';

type NotificationsScreenProps = {
  hasUnreadNotifications?: boolean;
  initialJoinRequestWizardOpen?: boolean;
  onBack?: () => void;
  onOpenAnalyzeJoinRequest?: (joinRequestId: string, teamId: string) => void;
  onOpenAgenda?: () => void;
  onOpenSettings?: () => void;
  onProfilePress?: () => void;
  onReturnHome?: () => void;
  onUnreadNotificationsChange?: (hasUnread: boolean) => void;
  preferredThemeKey?: UserThemePreferenceKey | null;
  profileAvatarUrl?: string | null;
  team?: TeamSummary | null;
  themeOverrides?: TeamExperienceThemeOverrides | null;
};

type NotificationLeadVisual =
  | { kind: 'team'; crestUrl?: string | null }
  | { kind: 'person'; avatarUrl?: string | null }
  | { kind: 'icon'; icon: ComponentProps<typeof Ionicons>['name'] };

const FILTERS: Array<{ key: NotificationFilterKey; label: string }> = [
  { key: 'all', label: 'Todas' },
  { key: 'attention', label: 'Não lida' },
  { key: 'team', label: 'Time' },
  { key: 'social', label: 'Social' },
  { key: 'games', label: 'Jogos' },
];

const FAKE_JOIN_REQUEST_ID = 'fake-join-request-preview';
const FAKE_JOIN_REQUEST_FRAME_COUNTS: ModalityFrameCounts = {
  FUTSAL: 2,
  SOCIETY: 2,
};
const FAKE_JOIN_REQUEST_SQUADS: TeamSquad[] = [
  {
    age_category: 'SUB_17',
    display_order: 1,
    gender_category: 'MALE',
    id: 'fake-futsal-sub17-male',
    modality: 'FUTSAL',
    name: 'Futsal Sub-17 Masculino',
    status: 'ACTIVE',
    team_id: 'fake-team-preview',
  },
  {
    age_category: 'SUB_20',
    display_order: 2,
    gender_category: 'MALE',
    id: 'fake-futsal-sub20-male',
    modality: 'FUTSAL',
    name: 'Futsal Sub-20 Masculino',
    status: 'ACTIVE',
    team_id: 'fake-team-preview',
  },
  {
    age_category: 'ADULT',
    display_order: 3,
    gender_category: 'MALE',
    id: 'fake-society-adult-male',
    modality: 'SOCIETY',
    name: 'Society Adulto Masculino',
    status: 'ACTIVE',
    team_id: 'fake-team-preview',
  },
];

function hasNotificationAttention(item: NotificationCardItem) {
  return !item.read || item.pendingAction;
}

function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

export function NotificationsScreen({
  hasUnreadNotifications = false,
  initialJoinRequestWizardOpen = false,
  onBack,
  onOpenAgenda,
  onOpenSettings,
  onProfilePress,
  onReturnHome,
  onUnreadNotificationsChange,
  preferredThemeKey = null,
  profileAvatarUrl = null,
  team = null,
  themeOverrides = null,
}: NotificationsScreenProps) {
  const { height } = useWindowDimensions();
  const [activeFilter, setActiveFilter] = useState<NotificationFilterKey>('team');
  const [notificationsState, setNotificationsState] = useState<NotificationCardItem[]>([]);
  const [selectedNotificationId, setSelectedNotificationId] = useState<string | null>(null);
  const [selectedApprovalMode, setSelectedApprovalMode] = useState<ApprovedMembershipMode | null>(null);
  const [approvalToggles, setApprovalToggles] = useState<ApprovalToggles>(EMPTY_APPROVAL_TOGGLES);
  const [approvalPlayerActiveModality, setApprovalPlayerActiveModality] = useState<SportModality | null>(null);
  const [approvalPlayerSportContexts, setApprovalPlayerSportContexts] = useState<
    Partial<Record<string, ApprovalPlayerSportContext>>
  >({});
  const [approvalCommitteeActiveModality, setApprovalCommitteeActiveModality] = useState<SportModality | null>(null);
  const [approvalCommitteeSportContexts, setApprovalCommitteeSportContexts] = useState<
    Partial<Record<string, ApprovalStaffSportContext>>
  >({});
  const [approvalTeamSquads, setApprovalTeamSquads] = useState<TeamSquad[]>(initialJoinRequestWizardOpen ? FAKE_JOIN_REQUEST_SQUADS : []);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const experienceAppearance = useMemo(
    () =>
      resolveExperienceTheme({
        context: team ? 'team' : 'app',
        preferredThemeKey,
        teamOverrides: team ? themeOverrides : null,
      }),
    [preferredThemeKey, team, themeOverrides],
  );
  const experienceTheme = experienceAppearance.theme;
  const modalMaxHeight = Math.max(220, height - 24);
  const approvalFrameCounts = useMemo(
    () => ({
      ...(initialJoinRequestWizardOpen ? FAKE_JOIN_REQUEST_FRAME_COUNTS : {}),
      ...(team?.modality_frame_counts ?? {}),
    }),
    [initialJoinRequestWizardOpen, team?.modality_frame_counts],
  );

  useEffect(() => {
    let isMounted = true;

    async function loadTeamSquads() {
      if (initialJoinRequestWizardOpen) {
        setApprovalTeamSquads(FAKE_JOIN_REQUEST_SQUADS.map((squad) => ({ ...squad, team_id: team?.id ?? squad.team_id })));
        return;
      }

      if (!team?.id) {
        setApprovalTeamSquads([]);
        return;
      }

      try {
        const squads = await fetchTeamSquads(team.id);

        if (isMounted) {
          setApprovalTeamSquads(squads);
        }
      } catch (error) {
        console.warn('Could not load team squads for join request approval.', error);

        if (isMounted) {
          setApprovalTeamSquads([]);
        }
      }
    }

    void loadTeamSquads();

    return () => {
      isMounted = false;
    };
  }, [initialJoinRequestWizardOpen, team?.id]);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      try {
        setIsLoading(true);
        setErrorMessage(null);

        if (initialJoinRequestWizardOpen) {
          const fakeJoinRequest = buildFakeJoinRequestNotification(team);

          if (!isMounted) {
            return;
          }

          setNotificationsState([fakeJoinRequest]);
          setSelectedNotificationId(fakeJoinRequest.id);
          setSelectedApprovalMode(null);
          setApprovalToggles(EMPTY_APPROVAL_TOGGLES);
          setApprovalPlayerActiveModality(null);
          setApprovalPlayerSportContexts({});
          setApprovalCommitteeActiveModality(null);
          setApprovalCommitteeSportContexts({});
          onUnreadNotificationsChange?.(true);
          return;
        }

        const result = await fetchNotificationsFeed(team);

        if (!isMounted) {
          return;
        }

        setNotificationsState(result.items);
        setSelectedNotificationId(null);
        setSelectedApprovalMode(null);
        setApprovalToggles(EMPTY_APPROVAL_TOGGLES);
        setApprovalPlayerActiveModality(null);
        setApprovalPlayerSportContexts({});
        setApprovalCommitteeActiveModality(null);
        setApprovalCommitteeSportContexts({});
        onUnreadNotificationsChange?.(result.items.some(hasNotificationAttention));
      } catch (error) {
        if (!isMounted) {
          return;
        }

        console.warn('Could not load notifications.', error);
        setNotificationsState([]);
        setErrorMessage('Não foi possível carregar as notificações agora.');
        onUnreadNotificationsChange?.(false);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void load();

    return () => {
      isMounted = false;
    };
  }, [initialJoinRequestWizardOpen, onUnreadNotificationsChange, team]);

  const selectedNotification = useMemo(
    () => notificationsState.find((item) => item.id === selectedNotificationId) ?? null,
    [notificationsState, selectedNotificationId],
  );
  const selectedApplicantGender =
    selectedNotification?.type === 'TEAM_JOIN_REQUEST_CREATED' ? selectedNotification.applicantGender ?? null : null;
  const compatibleApprovalSquads = useMemo(
    () => approvalTeamSquads.filter((squad) => isSquadCompatibleWithApplicantGender(squad, selectedApplicantGender)),
    [approvalTeamSquads, selectedApplicantGender],
  );

  useEffect(() => {
    if (selectedNotification?.type !== 'TEAM_JOIN_REQUEST_CREATED') {
      setSelectedApprovalMode(null);
      setApprovalToggles(EMPTY_APPROVAL_TOGGLES);
      setApprovalPlayerActiveModality(null);
      setApprovalPlayerSportContexts({});
      setApprovalCommitteeActiveModality(null);
      setApprovalCommitteeSportContexts({});
      return;
    }

    const nextToggles = mapApprovalModeToToggles(selectedApprovalMode);
    setApprovalToggles(nextToggles);
  }, [selectedApprovalMode, selectedNotification]);

  useEffect(() => {
    if (!approvalToggles.player) {
      setApprovalPlayerActiveModality(null);
      setApprovalPlayerSportContexts({});
      return;
    }

    setApprovalPlayerActiveModality((current) => {
      if (current && compatibleApprovalSquads.some((squad) => squad.modality === current)) {
        return current;
      }

      return compatibleApprovalSquads[0]?.modality ?? null;
    });

    setApprovalPlayerSportContexts((contexts) =>
      normalizeApprovalPlayerSportContexts(contexts, compatibleApprovalSquads),
    );
  }, [approvalToggles.player, compatibleApprovalSquads]);

  useEffect(() => {
    if (!approvalToggles.committee) {
      setApprovalCommitteeActiveModality(null);
      setApprovalCommitteeSportContexts({});
      return;
    }

    setApprovalCommitteeActiveModality((current) => {
      if (current && approvalTeamSquads.some((squad) => squad.modality === current)) {
        return current;
      }

      return approvalTeamSquads[0]?.modality ?? null;
    });

    setApprovalCommitteeSportContexts((contexts) =>
      normalizeApprovalStaffSportContexts(contexts, approvalTeamSquads),
    );
  }, [approvalToggles.committee, approvalTeamSquads]);

  const filteredNotifications = useMemo(
    () =>
      notificationsState.filter((item) => {
        if (activeFilter === 'all') {
          return true;
        }

        if (activeFilter === 'attention') {
          return hasNotificationAttention(item);
        }

        if (activeFilter === 'team') {
          return item.type.startsWith('TEAM_') || item.type === 'PLAYER_WELCOME_PUBLISHED';
        }

        if (activeFilter === 'social') {
          return item.type === 'SOCIAL_CONNECTION_ATTENTION';
        }

        return item.type === 'MATCH_REMINDER';
      }),
    [activeFilter, notificationsState],
  );

  async function reloadNotifications(options?: { keepModalClosed?: boolean }) {
    const result = await fetchNotificationsFeed(team);
    setNotificationsState(result.items);
        onUnreadNotificationsChange?.(result.items.some(hasNotificationAttention));

    if (options?.keepModalClosed !== false) {
      setSelectedNotificationId(null);
      setSelectedApprovalMode(null);
      setApprovalToggles(EMPTY_APPROVAL_TOGGLES);
      setApprovalPlayerActiveModality(null);
      setApprovalPlayerSportContexts({});
      setApprovalCommitteeActiveModality(null);
      setApprovalCommitteeSportContexts({});
    }
  }

  function markNotificationAsReadLocally(id: string) {
    setNotificationsState((current) => {
      const next = current.map((item) => (item.id === id ? { ...item, read: true } : item));
      onUnreadNotificationsChange?.(next.some(hasNotificationAttention));
      return next;
    });
  }

  function handleOpenNotification(item: NotificationCardItem) {
    if (!item.read) {
      markNotificationAsReadLocally(item.id);
      void markNotificationRead(item.id).catch((error) => {
        console.warn('Could not mark notification as read.', error);
      });
    }

    setSelectedNotificationId(item.id);
  }

  function handleCloseNotificationModal() {
    setSelectedNotificationId(null);
    setSelectedApprovalMode(null);
    setApprovalToggles(EMPTY_APPROVAL_TOGGLES);
    setApprovalPlayerActiveModality(null);
    setApprovalPlayerSportContexts({});
    setApprovalCommitteeActiveModality(null);
    setApprovalCommitteeSportContexts({});
  }

  function handleToggleApprovalRole(role: keyof ApprovalToggles, value: boolean) {
    setApprovalToggles((current) => {
      const next = {
        ...current,
        [role]: value,
      };

      if (role === 'committee' && value) {
        next.director = false;
        next.president = false;
      }

      if (role === 'director' && value) {
        next.committee = false;
        next.president = false;
      }

      if (role === 'president' && value) {
        next.committee = false;
        next.director = false;
      }

      const derivedMode = resolveApprovalModeFromToggles(next);
      setSelectedApprovalMode(derivedMode);

      if (role === 'player') {
        if (value) {
          const fallbackSquad = compatibleApprovalSquads[0] ?? null;

          if (fallbackSquad) {
            setApprovalPlayerActiveModality(fallbackSquad.modality);
          }
        } else {
          setApprovalPlayerActiveModality(null);
          setApprovalPlayerSportContexts({});
        }
      }

      if (role === 'committee') {
        if (value) {
          const fallbackSquad = approvalTeamSquads[0] ?? null;

          if (fallbackSquad) {
            setApprovalCommitteeActiveModality(fallbackSquad.modality);
          }
        } else {
          setApprovalCommitteeActiveModality(null);
          setApprovalCommitteeSportContexts({});
        }
      }

      return next;
    });
  }

  function handleSelectApprovalPlayerModality(modality: SportModality) {
    setApprovalPlayerActiveModality(modality);
  }

  function handleSelectApprovalCommitteeModality(modality: SportModality) {
    setApprovalCommitteeActiveModality(modality);
  }

  function handleSelectApprovalPlayerFrameType(squad: TeamSquad, frameType: ApprovalPlayerFrameChoice) {
    setApprovalPlayerSportContexts((contexts) => {
      if (!compatibleApprovalSquads.some((availableSquad) => availableSquad.id === squad.id)) {
        return contexts;
      }

      const nextContexts = { ...contexts };

      if (frameType === 'NONE') {
        delete nextContexts[squad.id];
        return nextContexts;
      }

      return {
        ...nextContexts,
        [squad.id]: {
          frameType,
          modality: squad.modality,
          squadId: squad.id,
        },
      };
    });
  }

  function handleToggleApprovalCommitteeSquad(squad: TeamSquad) {
    setApprovalCommitteeSportContexts((contexts) => {
      if (!approvalTeamSquads.some((availableSquad) => availableSquad.id === squad.id)) {
        return contexts;
      }

      const nextContexts = { ...contexts };

      if (nextContexts[squad.id]) {
        delete nextContexts[squad.id];
        return nextContexts;
      }

      return {
        ...nextContexts,
        [squad.id]: {
          modality: squad.modality,
          squadId: squad.id,
        },
      };
    });
  }

  async function handleApproveJoinRequest(item: NotificationCardItem) {
    if (item.type !== 'TEAM_JOIN_REQUEST_CREATED' || !item.joinRequestId || !selectedApprovalMode) {
      return;
    }

    if (approvalToggles.player && !isBinaryPersonGender(selectedApplicantGender)) {
      setErrorMessage('A pessoa precisa informar Masculino ou Feminino antes de entrar como atleta.');
      return;
    }

    if (approvalToggles.player && !hasApprovalPlayerSportContextSelection(approvalPlayerSportContexts, compatibleApprovalSquads)) {
      setErrorMessage('Selecione pelo menos uma categoria compatível para aprovar como atleta.');
      return;
    }

    if (approvalToggles.committee && approvalTeamSquads.length && !hasApprovalStaffSportContextSelection(approvalCommitteeSportContexts, approvalTeamSquads)) {
      setErrorMessage('Selecione pelo menos uma categoria para aprovar como comissão.');
      return;
    }

    if (initialJoinRequestWizardOpen && item.joinRequestId === FAKE_JOIN_REQUEST_ID) {
      handleCloseNotificationModal();
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);
      await approveJoinRequest(item.joinRequestId, selectedApprovalMode, {
        sportContexts: approvalToggles.player ? buildApprovalSportContextPayload(approvalPlayerSportContexts) : [],
        staffSquadIdsByRole: approvalToggles.committee
          ? { COMMITTEE: buildApprovalStaffSquadIdsPayload(approvalCommitteeSportContexts) }
          : {},
      });
      await reloadNotifications();
    } catch (error) {
      console.warn('Could not approve join request.', error);
      setErrorMessage('Não foi possível aprovar essa solicitação agora.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRejectJoinRequest(item: NotificationCardItem) {
    if (item.type !== 'TEAM_JOIN_REQUEST_CREATED' || !item.joinRequestId) {
      return;
    }

    if (initialJoinRequestWizardOpen && item.joinRequestId === FAKE_JOIN_REQUEST_ID) {
      handleCloseNotificationModal();
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);
      await rejectJoinRequest(item.joinRequestId);
      await reloadNotifications();
    } catch (error) {
      console.warn('Could not reject join request.', error);
      setErrorMessage('Não foi possível dispensar essa solicitação agora.');
    } finally {
      setIsSubmitting(false);
    }
  }

  const isApproveDisabled =
    !selectedApprovalMode
    || isSubmitting
    || (
      approvalToggles.player
      && (
        !isBinaryPersonGender(selectedApplicantGender)
        || !hasApprovalPlayerSportContextSelection(approvalPlayerSportContexts, compatibleApprovalSquads)
      )
    )
    || (
      approvalToggles.committee
      && approvalTeamSquads.length > 0
      && !hasApprovalStaffSportContextSelection(approvalCommitteeSportContexts, approvalTeamSquads)
    );

  return (
    <View className="flex-1" style={{ backgroundColor: experienceTheme.surfaceBase }}>
      <View className="flex-1 bg-transparent" {...hookProps('notifications-container-main')}>
        <View className="flex-row items-center justify-between px-4 pb-4 pt-3" {...hookProps('notifications-container-header')}>
          <BackCircleButton onPress={onBack} theme={experienceTheme} {...hookProps('notifications-button-back')} />
          <View className="items-end gap-1" {...hookProps('notifications-container-header-text')}>
            <Text
              className="font-slab text-4xl uppercase"
              style={{ color: experienceTheme.accentPrimary }}
              {...hookProps('notifications-text-title')}
            >
              Notificações
            </Text>
          </View>
          <View className="h-[42px] w-[42px]" />
        </View>

        <View className="flex-1" {...hookProps('notifications-container-body')}>
          <View className="px-4 pb-3" {...hookProps('notifications-container-filters-shell')}>
            <View className="flex-row flex-wrap gap-1" {...hookProps('notifications-container-filters')}>
              {FILTERS.map((filter) => {
                const active = filter.key === activeFilter;

                return (
                  <Pressable
                    accessibilityRole="button"
                    className="min-h-8 items-center justify-center rounded-lg px-2 py-[6px]"
                    key={filter.key}
                    onPress={() => setActiveFilter(filter.key)}
                    style={{
                      backgroundColor: active ? experienceTheme.accentPrimary : experienceTheme.surfaceBase,
                      borderColor: active ? experienceTheme.accentPrimary : experienceTheme.borderDefault,
                      borderWidth: 1,
                    }}
                    {...hookProps(`notifications-filter-${filter.key}`)}
                  >
                    <Text
                      className="text-lg leading-4"
                      style={{ color: active ? experienceTheme.accentOnPrimary : experienceTheme.textPrimary }}
                    >
                      {filter.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <ScrollView
            className="flex-1"
            contentContainerClassName="gap-4 px-4 pb-[120px]"
            showsVerticalScrollIndicator={false}
            {...hookProps('notifications-container-scroll')}
          >
            {errorMessage ? (
              <View
                className="rounded-xl border px-5 py-4"
                style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.borderDefault }}
                {...hookProps('notifications-card-error')}
              >
                <Text className="text-[0.95rem] leading-6" style={{ color: experienceTheme.textPrimary }}>
                  {errorMessage}
                </Text>
              </View>
            ) : null}

            {isLoading ? (
              <View
                className="rounded-xl border px-5 py-6"
                style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.borderDefault }}
                {...hookProps('notifications-card-loading')}
              >
                <Text className="font-slab text-[1.3rem] leading-[1.6rem] uppercase" style={{ color: experienceTheme.accentPrimary }}>
                  Carregando notificações
                </Text>
                <Text className="mt-2 text-[0.95rem] leading-6" style={{ color: experienceTheme.textMuted }}>
                  Buscando atualizações do time, do social e dos jogos.
                </Text>
              </View>
            ) : filteredNotifications.length ? (
              filteredNotifications.map((item) => (
                <NotificationCard item={item} key={item.id} onPress={handleOpenNotification} theme={experienceTheme} />
              ))
            ) : (
              <View
                className="mt-5 rounded-xl border border-dashed px-5 py-6"
                style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.borderDefault }}
                {...hookProps('notifications-card-empty')}
              >
                <Text className="text-center text-[1rem] leading-[1.6rem]" style={{ color: experienceTheme.textMuted }}>
                  Nenhuma notificação aqui
                </Text>
              </View>
            )}
          </ScrollView>
        </View>

        <TeamExperienceBottomBar
          activeKey="notifications"
          hasUnreadNotifications={hasUnreadNotifications}
          onHomePress={onReturnHome}
          onProfilePress={onProfilePress}
          profileAvatarUrl={profileAvatarUrl}
          theme={experienceTheme}
        />

        <Modal animationType="fade" transparent visible={selectedNotification !== null} onRequestClose={handleCloseNotificationModal}>
          <View className="flex-1 items-center justify-center bg-black/75 px-4 py-3" {...hookProps('notifications-modal-overlay')}>
            {selectedNotification ? selectedNotification.type === 'TEAM_JOIN_REQUEST_CREATED' ? (
              <TeamJoinRequestNotificationModal
                activeModality={approvalPlayerActiveModality}
                applicantGender={selectedApplicantGender}
                approvalToggles={approvalToggles}
                availableSquads={compatibleApprovalSquads}
                committeeActiveModality={approvalCommitteeActiveModality}
                committeeAvailableSquads={approvalTeamSquads}
                committeeSportContexts={approvalCommitteeSportContexts}
                frameCounts={approvalFrameCounts}
                isApproveDisabled={isApproveDisabled}
                isSubmitting={isSubmitting}
                item={selectedNotification}
                maxHeight={modalMaxHeight}
                onApprove={() => void handleApproveJoinRequest(selectedNotification)}
                onClose={handleCloseNotificationModal}
                onReject={() => void handleRejectJoinRequest(selectedNotification)}
                onSelectCommitteeModality={handleSelectApprovalCommitteeModality}
                onSelectFrameType={handleSelectApprovalPlayerFrameType}
                onSelectModality={handleSelectApprovalPlayerModality}
                onToggleCommitteeSquad={handleToggleApprovalCommitteeSquad}
                onToggleRole={handleToggleApprovalRole}
                renderLeadVisual={() => renderNotificationLeadVisual(selectedNotification, experienceTheme)}
                sportContexts={approvalPlayerSportContexts}
                theme={experienceTheme}
                timestampLabel={formatNotificationModalTimestamp(selectedNotification.createdAt)}
              />
            ) : (
              <View
                className="w-full max-w-[360px] md:max-w-[500px] overflow-hidden rounded-xl border"
                style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.borderDefault, maxHeight: modalMaxHeight }}
                {...hookProps('notifications-modal-card')}
              >
                <ScrollView
                  contentContainerClassName="gap-4 p-4"
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  {...hookProps('notifications-modal-scroll')}
                >
                <View className="gap-3" {...hookProps('notifications-modal-body')}>
                  <View className="flex-row items-start gap-3" {...hookProps('notifications-modal-origin')}>
                    <View className="h-[58px] w-[58px] items-center justify-center" {...hookProps('notifications-modal-origin-avatar')}>
                      {renderNotificationLeadVisual(selectedNotification, experienceTheme)}
                    </View>
                    <View className="min-w-0 flex-1 gap-1" {...hookProps('notifications-modal-origin-copy')}>
                      <View className="flex-row justify-between">
                        <View className="flex-1 pr-3">
                          <Text
                            className="font-slab text-[1.3rem] leading-6 uppercase"
                            style={{ color: experienceTheme.accentPrimary }}
                            {...hookProps('notifications-modal-origin-title')}
                          >
                            {getNotificationOriginTitle(selectedNotification)}
                          </Text>
                          <Text
                            className="text-[0.95rem] leading-6"
                            style={{ color: experienceTheme.textMuted }}
                            {...hookProps('notifications-modal-timestamp')}
                          >
                            {formatNotificationModalTimestamp(selectedNotification.createdAt)}
                          </Text>
                        </View>

                        <Pressable
                          accessibilityRole="button"
                          className="h-[42px] w-[42px] items-center justify-center rounded-full"
                          onPress={handleCloseNotificationModal}
                          {...hookProps('notifications-modal-button-close')}
                        >
                          <Ionicons color={experienceTheme.textMuted} name="close" size={18} />
                        </Pressable>
                      </View>
                    </View>
                  </View>

                  <Text
                    className="text-[1rem] leading-6"
                    style={{ color: experienceTheme.textPrimary }}
                    {...hookProps('notifications-modal-description')}
                  >
                    {getModalDescription(selectedNotification)}
                  </Text>

                </View>

                <View className="gap-3" {...hookProps('notifications-modal-actions')}>
                  {selectedNotification.type === 'SOCIAL_CONNECTION_ATTENTION' ? (
                    <Pressable
                      accessibilityRole="button"
                      className="min-h-[52px] items-center justify-center rounded-[18px] px-4"
                      onPress={() => {
                        handleCloseNotificationModal();
                        onOpenSettings?.();
                      }}
                      style={{ backgroundColor: experienceTheme.accentPrimary }}
                      {...hookProps('notifications-modal-button-open-settings')}
                    >
                      <Text className="text-[1rem] font-bold leading-6" style={{ color: experienceTheme.accentOnPrimary }}>
                        Acessar configurações
                      </Text>
                    </Pressable>
                  ) : selectedNotification.type === 'MATCH_REMINDER' ? (
                    <Pressable
                      accessibilityRole="button"
                      className="min-h-[52px] items-center justify-center rounded-[18px] px-4"
                      onPress={() => {
                        handleCloseNotificationModal();
                        onOpenAgenda?.();
                      }}
                      style={{ backgroundColor: experienceTheme.accentPrimary }}
                      {...hookProps('notifications-modal-button-open-agenda')}
                    >
                      <Text className="text-[1rem] font-bold leading-6" style={{ color: experienceTheme.accentOnPrimary }}>
                        Acessar agenda
                      </Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      accessibilityRole="button"
                      className="min-h-[52px] items-center justify-center rounded-[18px] px-4"
                      onPress={handleCloseNotificationModal}
                      style={{ backgroundColor: experienceTheme.accentPrimary }}
                      {...hookProps('notifications-modal-button-close-primary')}
                    >
                      <Text className="text-[1rem] font-bold leading-6" style={{ color: experienceTheme.accentOnPrimary }}>
                        Fechar
                      </Text>
                    </Pressable>
                  )}
                </View>
                </ScrollView>
              </View>
            ) : null}
          </View>
        </Modal>
      </View>
    </View>
  );
}

function buildFakeJoinRequestNotification(team: TeamSummary | null): NotificationCardItem {
  return {
    applicantAvatarUrl: null,
    applicantGender: 'MALE',
    applicantName: 'Bruno Paula',
    applicantRoleLabel: '',
    applicantSubtitle: 'Ja possui perfil de atleta no app. A funcao final no time sera definida pela gestao.',
    approvalModeOptions: [],
    createdAt: new Date().toISOString(),
    id: FAKE_JOIN_REQUEST_ID,
    joinRequestId: FAKE_JOIN_REQUEST_ID,
    pendingAction: true,
    read: false,
    teamCrestUrl: team?.crest_url ?? null,
    teamId: team?.id ?? 'fake-team-preview',
    teamName: team?.name ?? "Old'Dogs F.C.",
    type: 'TEAM_JOIN_REQUEST_CREATED',
  };
}

function getModalDescription(item: NotificationCardItem) {
  if (item.type === 'TEAM_JOIN_REQUEST_CREATED') {
    return `Solicitação para fazer parte do time ${item.teamName}.`;
  }

  return item.description;
}

function getNotificationLeadVisual(item: NotificationCardItem): NotificationLeadVisual {
  if (item.type === 'TEAM_JOIN_REQUEST_CREATED') {
    return {
      kind: 'person',
      avatarUrl: item.applicantAvatarUrl ?? null,
    };
  }

  if (item.type === 'TEAM_JOIN_REQUEST_APPROVED' || item.type === 'TEAM_JOIN_REQUEST_REJECTED') {
    return {
      kind: 'team',
      crestUrl: item.teamCrestUrl ?? null,
    };
  }

  if (item.type === 'MATCH_REMINDER' || item.type === 'SOCIAL_CONNECTION_ATTENTION' || item.type === 'PLAYER_WELCOME_PUBLISHED') {
    return {
      kind: 'icon',
      icon: item.icon,
    };
  }

  return {
    kind: 'team',
    crestUrl: item.teamCrestUrl ?? null,
  };
}

function renderNotificationLeadVisual(item: NotificationCardItem, theme: TeamExperienceThemeOverrides | { accentPrimary: string }) {
  const visual = getNotificationLeadVisual(item);
  const iconName =
    visual.kind === 'team'
      ? 'shield-outline'
      : visual.kind === 'person'
        ? 'person-outline'
        : visual.icon;
  const imageUri = visual.kind === 'team' ? visual.crestUrl : visual.kind === 'person' ? visual.avatarUrl : null;
  const hasImage = Boolean(imageUri);

  if (hasImage && imageUri) {
    return (
      <View
        className="h-[58px] w-[58px] items-center justify-center overflow-hidden rounded-full"
        style={{
          backgroundColor: experienceThemeSurfaceFallback(theme),
          borderColor: experienceThemeBorderFallback(theme),
          borderWidth: 1,
        }}
      >
        <Image resizeMode="cover" source={{ uri: imageUri }} style={{ height: '100%', width: '100%' }} />
      </View>
    );
  }

  return <Ionicons color={theme.accentPrimary} name={iconName} size={40} />;
}

function getNotificationOriginTitle(item: NotificationCardItem) {
  if (item.type === 'TEAM_JOIN_REQUEST_CREATED') {
    return item.applicantName;
  }

  if (item.type === 'TEAM_JOIN_REQUEST_APPROVED' || item.type === 'TEAM_JOIN_REQUEST_REJECTED') {
    return item.teamName;
  }

  if (item.type === 'SOCIAL_CONNECTION_ATTENTION') {
    return 'Conexão social';
  }

  if (item.type === 'MATCH_REMINDER') {
    return 'Agenda';
  }

  return 'Time';
}

function experienceThemeSurfaceFallback(theme: TeamExperienceThemeOverrides | { accentPrimary: string }) {
  return 'surfaceBase' in theme && theme.surfaceBase ? theme.surfaceBase : '#121212';
}

function experienceThemeBorderFallback(theme: TeamExperienceThemeOverrides | { accentPrimary: string }) {
  return 'borderDefault' in theme && theme.borderDefault ? theme.borderDefault : '#3A3A3A';
}

function formatNotificationModalTimestamp(createdAt: string) {
  const date = new Date(createdAt);
  const now = new Date();

  if (Number.isNaN(date.getTime())) {
    return '--';
  }

  const timeLabel = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (isSameDay) {
    return `Hoje às ${timeLabel}`;
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate();

  if (isYesterday) {
    return `Ontem às ${timeLabel}`;
  }

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');

  return `${day}/${month}/${date.getFullYear()} às ${timeLabel}`;
}
