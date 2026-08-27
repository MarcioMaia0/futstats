import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { ThemedTextureBackground } from '../../../components/layout/ThemedTextureBackground';
import { BackCircleButton } from '../../../components/navigation/BackCircleButton';
import { AppBottomBar } from '../../../components/navigation/AppBottomBar';
import {
  resolveExperienceTheme,
  type TeamExperienceTheme,
  type TeamExperienceThemeOverrides,
  type UserThemePreferenceKey,
} from '../../../theme/teamExperienceTheme';
import type { TeamSummary } from '../../teams/services/teamService';
import {
  cancelMyPersonClaimRequest,
  fetchMyPersonClaimRequests,
  type UserPersonClaimRequest,
} from '../services/userProfileService';

type UserRequestsScreenProps = {
  hasUnreadNotifications?: boolean;
  isProfileMenuOpen?: boolean;
  onBack?: () => void;
  onCloseProfileMenu?: () => void;
  onLogoutPress?: () => void;
  onOpenNotifications?: () => void;
  onOpenProfilePress?: () => void;
  onOpenSearch?: () => void;
  onReturnHome?: () => void;
  preferredThemeKey?: UserThemePreferenceKey | null;
  profileAvatarUrl?: string | null;
  team?: TeamSummary | null;
  themeOverrides?: TeamExperienceThemeOverrides | null;
  userThemeOverrides?: TeamExperienceThemeOverrides | null;
};

type UserRequestsPanelProps = {
  contentBottomPadding?: number;
  onBack?: () => void;
  theme: TeamExperienceTheme;
};

function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

export function UserRequestsScreen({
  hasUnreadNotifications = false,
  isProfileMenuOpen = false,
  onBack,
  onCloseProfileMenu,
  onLogoutPress,
  onOpenNotifications,
  onOpenProfilePress,
  onOpenSearch,
  onReturnHome,
  preferredThemeKey = null,
  profileAvatarUrl = null,
  userThemeOverrides = null,
}: UserRequestsScreenProps) {
  const experienceAppearance = useMemo(
    () =>
      resolveExperienceTheme({
        context: userThemeOverrides ? 'team' : 'app',
        preferredThemeKey,
        teamOverrides: userThemeOverrides,
      }),
    [preferredThemeKey, userThemeOverrides],
  );
  const theme = experienceAppearance.theme;

  return (
    <View className="flex-1" style={{ backgroundColor: theme.surfaceBase }}>
      <View className="flex-1 bg-transparent" {...hookProps('user-requests-container-main')}>
        <View className="flex-row items-center justify-between px-4 pb-4 pt-3" {...hookProps('user-requests-container-header')}>
          <BackCircleButton onPress={onBack ?? onReturnHome} theme={theme} {...hookProps('user-requests-button-back')} />
          <Text className="font-slab text-4xl uppercase" style={{ color: theme.accentPrimary }} {...hookProps('user-requests-text-header')}>
            Solicitações
          </Text>
          <View className="h-[42px] w-[42px]" />
        </View>

        <UserRequestsPanel contentBottomPadding={120} theme={theme} />

        <AppBottomBar
          activeKey="profile"
          hasUnreadNotifications={hasUnreadNotifications}
          isProfileMenuOpen={isProfileMenuOpen}
          onCloseProfileMenu={onCloseProfileMenu}
          onHomePress={onReturnHome}
          onLogoutPress={onLogoutPress}
          onNotificationsPress={onOpenNotifications}
          onOpenProfilePress={onOpenProfilePress}
          onSearchPress={onOpenSearch}
          profileAvatarUrl={profileAvatarUrl}
          theme={theme}
        />
      </View>
    </View>
  );
}

export function UserRequestsPanel({ contentBottomPadding = 0, onBack, theme }: UserRequestsPanelProps) {
  const [requests, setRequests] = useState<UserPersonClaimRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [cancelSubmittingId, setCancelSubmittingId] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    const nextRequests = await fetchMyPersonClaimRequests(true);
    setRequests(nextRequests);
  }, []);

  useEffect(() => {
    let isMounted = true;

    void (async () => {
      try {
        await loadRequests();
      } catch (error) {
        console.warn('Could not load user requests.', error);
        if (isMounted) {
          setFeedbackMessage('Não foi possível carregar suas solicitações agora.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [loadRequests]);

  async function handleRefresh() {
    try {
      setIsRefreshing(true);
      setFeedbackMessage(null);
      await loadRequests();
    } catch (error) {
      console.warn('Could not refresh user requests.', error);
      setFeedbackMessage('Não foi possível atualizar suas solicitações agora.');
    } finally {
      setIsRefreshing(false);
    }
  }

  async function handleCancelRequest(request: UserPersonClaimRequest) {
    try {
      setCancelSubmittingId(request.id);
      setFeedbackMessage(null);
      await cancelMyPersonClaimRequest(request.id);
      await loadRequests();
      setFeedbackMessage('Solicitação cancelada.');
    } catch (error) {
      console.warn('Could not cancel person claim request.', error);
      setFeedbackMessage('Não foi possível cancelar essa solicitação agora.');
    } finally {
      setCancelSubmittingId(null);
    }
  }

  return (
    <ScrollView
      className="flex-1"
      contentContainerStyle={{ gap: 16, paddingBottom: contentBottomPadding, paddingHorizontal: 16 }}
      refreshControl={<RefreshControl refreshing={isRefreshing} tintColor={theme.accentPrimary} onRefresh={handleRefresh} />}
      showsVerticalScrollIndicator={false}
      {...hookProps('user-requests-container-scroll')}
    >
      {onBack ? (
        <View className="flex-row items-center justify-between gap-3" {...hookProps('user-requests-container-panel-header')}>
          <Text className="font-slab text-3xl uppercase leading-8" style={{ color: theme.accentPrimary }}>
            Minhas solicitações
          </Text>
          <Pressable
            accessibilityRole="button"
            className="h-10 w-10 items-center justify-center rounded-lg"
            onPress={onBack}
            style={{ backgroundColor: theme.surfaceCard }}
            {...hookProps('user-requests-button-panel-back')}
          >
            <Ionicons color={theme.accentPrimary} name="arrow-back" size={20} />
          </Pressable>
        </View>
      ) : null}

      <View
        className="gap-2 rounded-xl border p-4"
        style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
        {...hookProps('user-requests-card-intro')}
      >
        <Text className="font-slab text-2xl uppercase leading-7" style={{ color: theme.accentPrimary }}>
          Minhas solicitações
        </Text>
        <Text className="text-base leading-6" style={{ color: theme.textMuted }}>
          Acompanhe pedidos enviados por você, como entrada em times, consolidações de histórico e futuras solicitações do app.
        </Text>
      </View>

      {feedbackMessage ? (
        <Text className="rounded-lg px-3 py-2 text-base leading-5" style={{ backgroundColor: theme.surfaceCard, color: theme.textMuted }} {...hookProps('user-requests-text-feedback')}>
          {feedbackMessage}
        </Text>
      ) : null}

      {isLoading ? (
        <RequestMessageCard message="Carregando solicitações..." theme={theme} />
      ) : requests.length ? (
        requests.map((request) => (
          <RequestCard
            cancelSubmittingId={cancelSubmittingId}
            key={request.id}
            onCancelRequest={handleCancelRequest}
            request={request}
            theme={theme}
          />
        ))
      ) : (
        <RequestMessageCard message="Nenhuma solicitação registrada." theme={theme} />
      )}
    </ScrollView>
  );
}

function RequestCard({
  cancelSubmittingId,
  onCancelRequest,
  request,
  theme,
}: {
  cancelSubmittingId: string | null;
  onCancelRequest: (request: UserPersonClaimRequest) => void;
  request: UserPersonClaimRequest;
  theme: TeamExperienceTheme;
}) {
  return (
    <View
      className="gap-3 rounded-xl border p-3"
      style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
      {...hookProps(`user-requests-card-request-${request.id}`)}
    >
      <View className="flex-row items-start justify-between gap-3">
        <View className="min-w-0 flex-1 gap-1">
          <Text className="font-slab text-2xl uppercase leading-6" style={{ color: theme.textPrimary }}>
            {request.sourceName}
          </Text>
          <Text className="text-base leading-5" style={{ color: theme.textMuted }}>
            {request.teamName}
          </Text>
        </View>
        <RequestStatusBadge request={request} theme={theme} />
      </View>

      <Text className="text-base leading-5" style={{ color: theme.textMuted }}>
        Solicitada em {formatDateTime(request.requestedAt)}
      </Text>

      {request.status === 'REJECTED' && request.rejectionReason ? (
        <Text className="text-base leading-5" style={{ color: theme.textMuted }}>
          Motivo: {request.rejectionReason}
        </Text>
      ) : null}

      {request.status === 'PENDING' ? (
        <Pressable
          accessibilityRole="button"
          className="min-h-[44px] flex-row items-center justify-center gap-2 rounded-lg border px-4"
          disabled={cancelSubmittingId === request.id}
          onPress={() => onCancelRequest(request)}
          style={{ borderColor: theme.borderDefault, opacity: cancelSubmittingId === request.id ? 0.6 : 1 }}
          {...hookProps(`user-requests-button-cancel-request-${request.id}`)}
        >
          <Ionicons color={theme.textMuted} name="close-outline" size={18} />
          <Text className="text-lg font-bold leading-5" style={{ color: theme.textPrimary }}>
            {cancelSubmittingId === request.id ? 'Cancelando...' : 'Cancelar solicitação'}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function RequestMessageCard({ message, theme }: { message: string; theme: TeamExperienceTheme }) {
  return (
    <View className="rounded-xl border p-4" style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}>
      <Text className="text-base leading-6" style={{ color: theme.textMuted }}>
        {message}
      </Text>
    </View>
  );
}

function RequestStatusBadge({ request, theme }: { request: { status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' }; theme: TeamExperienceTheme }) {
  const color = request.status === 'PENDING'
    ? theme.accentPrimary
    : request.status === 'APPROVED'
      ? '#35A853'
      : request.status === 'REJECTED'
        ? '#E65D5D'
        : theme.textMuted;

  return (
    <View className="rounded-full border px-3 py-1" style={{ borderColor: color, backgroundColor: `${color}18` }}>
      <Text className="text-sm font-bold uppercase leading-4" style={{ color }}>
        {formatRequestStatus(request.status)}
      </Text>
    </View>
  );
}

function formatRequestStatus(status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED') {
  if (status === 'APPROVED') {
    return 'Aprovada';
  }

  if (status === 'REJECTED') {
    return 'Rejeitada';
  }

  if (status === 'CANCELLED') {
    return 'Cancelada';
  }

  return 'Pendente';
}

function formatDateTime(value: string | null) {
  if (!value) {
    return 'data não informada';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}
