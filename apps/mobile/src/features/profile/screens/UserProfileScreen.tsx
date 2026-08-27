import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useDashboardShell } from '../../../components/layout/useDashboardShell';
import { BackCircleButton } from '../../../components/navigation/BackCircleButton';
import { AppBottomBar } from '../../../components/navigation/AppBottomBar';
import { PersonAvatarSummary } from '../../../components/person/PersonAvatarSummary';
import { TeamProfileCollapsibleLayout } from '../../teams/components/profile/TeamProfileCollapsibleLayout';
import {
  resolveExperienceTheme,
  type TeamExperienceTheme,
  type TeamExperienceThemeOverrides,
  type UserThemePreferenceKey,
} from '../../../theme/teamExperienceTheme';
import type { TeamSummary } from '../../teams/services/teamService';
import {
  fetchCurrentUserProfileSummary,
  type UserProfileSummary,
} from '../services/userProfileService';

type UserProfileScreenProps = {
  hasUnreadNotifications?: boolean;
  isProfileMenuOpen?: boolean;
  onBack?: () => void;
  onCloseProfileMenu?: () => void;
  onLogout?: () => Promise<void> | void;
  onLogoutPress?: () => void;
  onOpenMyRequests?: () => void;
  onOpenNotifications?: () => void;
  onOpenProfilePress?: () => void;
  onOpenSearch?: () => void;
  onOpenSettings?: () => void;
  onProfilePress?: () => void;
  onReturnHome?: () => void;
  preferredThemeKey?: UserThemePreferenceKey | null;
  profileAvatarUrl?: string | null;
  team?: TeamSummary | null;
  themeOverrides?: TeamExperienceThemeOverrides | null;
  userThemeOverrides?: TeamExperienceThemeOverrides | null;
};

const USER_PROFILE_HEADER_AREA_HEIGHT = 66;
const USER_PROFILE_QUICK_ACTION_HEIGHT = 60;

function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

export function UserProfileScreen({
  hasUnreadNotifications = false,
  isProfileMenuOpen = false,
  onBack,
  onCloseProfileMenu,
  onLogout,
  onLogoutPress,
  onOpenMyRequests,
  onOpenNotifications,
  onOpenProfilePress,
  onOpenSearch,
  onOpenSettings,
  onProfilePress,
  onReturnHome,
  preferredThemeKey = null,
  profileAvatarUrl = null,
  userThemeOverrides = null,
}: UserProfileScreenProps) {
  const { isCompact, shellWidth } = useDashboardShell();
  const [profile, setProfile] = useState<UserProfileSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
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

  useEffect(() => {
    let isMounted = true;

    void (async () => {
      try {
        const nextProfile = await fetchCurrentUserProfileSummary();

        if (isMounted) {
          setProfile(nextProfile);
        }
      } catch (error) {
        console.warn('Could not load user profile screen.', error);
        if (isMounted) {
          setFeedbackMessage('Não foi possível carregar seu perfil agora.');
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
  }, []);

  async function handleLogoutPress() {
    try {
      setIsSigningOut(true);
      await onLogout?.();
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <View className="flex-1" style={{ backgroundColor: theme.surfaceBase }}>
      <View className="flex-1 bg-transparent" {...hookProps('user-profile-container-main')}>
        <TeamProfileCollapsibleLayout
          headerHeight={USER_PROFILE_HEADER_AREA_HEIGHT}
          renderHeader={() => (
            <View className="h-[66px] overflow-hidden bg-black/50" {...hookProps('user-profile-container-collapsible-header')}>
              <View className="w-full flex-row items-center justify-between px-5 pt-3" {...hookProps('user-profile-container-header')}>
                <BackCircleButton onPress={onBack ?? onReturnHome} theme={theme} {...hookProps('user-profile-button-back')} />
                <View className="min-w-0 flex-1 items-center px-3" {...hookProps('user-profile-container-header-title')}>
                  <Text
                    className="font-slab text-4xl uppercase"
                    numberOfLines={1}
                    style={{ color: theme.accentPrimary }}
                    {...hookProps('user-profile-text-header')}
                  >
                    Perfil
                  </Text>
                </View>
                <View className="flex-row items-center gap-2" {...hookProps('user-profile-container-header-actions')}>
                  <HeaderIconButton
                    disabled={isSigningOut}
                    hookId="user-profile-button-logout"
                    icon="log-out-outline"
                    isCompact={isCompact}
                    onPress={handleLogoutPress}
                    theme={theme}
                  />
                </View>
              </View>
            </View>
          )}
          renderTabBar={() => (
            <View className="bg-black/50" {...hookProps('user-profile-container-fixed-quick-actions')}>
              <UserProfileQuickActions
                isCompact={isCompact}
                onOpenMyRequests={onOpenMyRequests}
                onOpenPublish={() => undefined}
                onOpenSettings={onOpenSettings}
                theme={theme}
              />
              <View
                className="mt-2 h-px w-full"
                style={{ backgroundColor: theme.borderDefault }}
                {...hookProps('user-profile-divider-quick-actions')}
              />
            </View>
          )}
          scrollProps={{
            contentContainerStyle: { paddingBottom: 110 },
            showsVerticalScrollIndicator: false,
            ...hookProps('user-profile-container-scroll'),
          }}
          tabBarHeight={USER_PROFILE_QUICK_ACTION_HEIGHT}
        >
          <View
            className="w-full self-center gap-4 px-4"
            style={{ maxWidth: shellWidth }}
            {...hookProps('user-profile-container-content')}
          >
            <View
              className="gap-4 rounded-xl border p-4"
              style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
              {...hookProps('user-profile-card-summary')}
            >
              <PersonAvatarSummary
                avatarBorderColor={theme.surfaceBase}
                avatarUrl={profile?.avatarUrl ?? profileAvatarUrl}
                hookId="user-profile-summary-person"
                name={profile?.displayName ?? 'Seu perfil'}
                nameColor={theme.accentPrimary}
                showNumber={false}
                showPositions={false}
                supportingText={profile?.email ?? 'Conta do Futstats'}
                supportingTextClassName="text-lg leading-5"
                theme={theme}
              />

              {feedbackMessage ? (
                <Text
                  className="rounded-lg px-3 py-2 text-base leading-5"
                  style={{ backgroundColor: theme.surfaceBase, color: theme.textMuted }}
                  {...hookProps('user-profile-text-feedback')}
                >
                  {feedbackMessage}
                </Text>
              ) : null}
            </View>

            {isLoading ? (
              <InfoCard hookId="user-profile-card-loading" message="Carregando perfil..." theme={theme} title="Aguarde" />
            ) : (
              <UserProfileDetailsCard profile={profile} theme={theme} />
            )}
          </View>
        </TeamProfileCollapsibleLayout>

        <AppBottomBar
          activeKey="profile"
          hasUnreadNotifications={hasUnreadNotifications}
          isProfileMenuOpen={isProfileMenuOpen}
          onCloseProfileMenu={onCloseProfileMenu}
          onHomePress={onReturnHome}
          onLogoutPress={onLogoutPress}
          onNotificationsPress={onOpenNotifications}
          onOpenProfilePress={onOpenProfilePress}
          onProfilePress={onProfilePress}
          onSearchPress={onOpenSearch}
          profileAvatarUrl={profile?.avatarUrl ?? profileAvatarUrl}
          theme={theme}
        />
      </View>
    </View>
  );
}

function HeaderIconButton({
  disabled = false,
  hookId,
  icon,
  isCompact,
  onPress,
  theme,
}: {
  disabled?: boolean;
  hookId: string;
  icon: keyof typeof Ionicons.glyphMap;
  isCompact: boolean;
  onPress?: () => void;
  theme: TeamExperienceTheme;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className="min-h-[42px] w-[42px] items-center justify-center rounded-lg"
      disabled={disabled}
      onPress={onPress}
      style={{ backgroundColor: theme.surfaceCard, opacity: disabled ? 0.6 : 1 }}
      {...hookProps(hookId)}
    >
      <Ionicons color={theme.accentPrimary} name={icon} size={isCompact ? 18 : 20} />
    </Pressable>
  );
}

function UserProfileQuickActions({
  isCompact,
  onOpenMyRequests,
  onOpenPublish,
  onOpenSettings,
  theme,
}: {
  isCompact: boolean;
  onOpenMyRequests?: () => void;
  onOpenPublish?: () => void;
  onOpenSettings?: () => void;
  theme: TeamExperienceTheme;
}) {
  const actions: Array<{
    hookId: string;
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    onPress?: () => void;
  }> = [
    {
      hookId: 'user-profile-button-quick-action-my-requests',
      icon: 'git-merge-outline',
      label: 'Solicitações',
      onPress: onOpenMyRequests,
    },
    {
      hookId: 'user-profile-button-quick-action-publish',
      icon: 'megaphone-outline',
      label: 'Publicar',
      onPress: onOpenPublish,
    },
    {
      hookId: 'user-profile-button-quick-action-settings',
      icon: 'settings-outline',
      label: 'Configurar',
      onPress: onOpenSettings,
    },
  ];

  return (
    <View className="flex-row px-5 py-0" {...hookProps('user-profile-container-quick-actions')}>
      {actions.map((action) => (
        <Pressable
          accessibilityRole="button"
          className="min-h-[50px] flex-1 items-center justify-center gap-[5px]"
          key={action.hookId}
          onPress={action.onPress}
          {...hookProps(action.hookId)}
        >
          <Ionicons color={theme.accentPrimary} name={action.icon} size={isCompact ? 18 : 20} />
          <Text className="text-center text-[0.75rem] leading-[0.875rem]" style={{ color: theme.textMuted }}>
            {action.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function UserProfileDetailsCard({ profile, theme }: { profile: UserProfileSummary | null; theme: TeamExperienceTheme }) {
  return (
    <View
      className="gap-3 rounded-xl border p-4"
      style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
      {...hookProps('user-profile-card-profile-details')}
    >
      <Text className="font-slab text-2xl uppercase leading-7" style={{ color: theme.accentPrimary }}>
        Perfil
      </Text>
      <ProfileField label="Nome exibido" theme={theme} value={profile?.displayName} />
      <ProfileField label="Nome completo" theme={theme} value={profile?.fullName} />
      <ProfileField label="Apelido" theme={theme} value={profile?.nickname} />
      <ProfileField label="Usuário" theme={theme} value={profile?.username ? `@${profile.username}` : null} />
      <ProfileField label="Email" theme={theme} value={profile?.email} />
      <ProfileField label="Telefone" theme={theme} value={profile?.contactPhone} />
      <ProfileField label="Gênero" theme={theme} value={formatGender(profile?.gender)} />
    </View>
  );
}

function AccountSettingsPanel({
  onOpenHistoryConsolidation,
  theme,
}: {
  onOpenHistoryConsolidation?: () => void;
  theme: TeamExperienceTheme;
}) {
  return (
    <View
      className="gap-3 rounded-xl border p-4"
      style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
      {...hookProps('user-profile-card-settings')}
    >
      <Text className="font-slab text-2xl uppercase leading-7" style={{ color: theme.accentPrimary }}>
        Configurações
      </Text>
      <Text className="text-base leading-6" style={{ color: theme.textMuted }}>
        Altere dados da conta e solicite consolidações de histórico vinculadas a times.
      </Text>

      <SettingsActionRow
        description="Busque um time e solicite o vínculo com uma pessoa já cadastrada no elenco ou gestão."
        hookId="user-profile-button-settings-history-consolidation"
        icon="git-merge-outline"
        label="Consolidar histórico"
        onPress={onOpenHistoryConsolidation}
        theme={theme}
      />
    </View>
  );
}

function SettingsActionRow({
  description,
  hookId,
  icon,
  label,
  onPress,
  theme,
}: {
  description: string;
  hookId: string;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress?: () => void;
  theme: TeamExperienceTheme;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className="min-h-[64px] flex-row items-center gap-3 rounded-lg border p-3"
      onPress={onPress}
      style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault }}
      {...hookProps(hookId)}
    >
      <View className="h-10 w-10 items-center justify-center rounded-full" style={{ backgroundColor: theme.surfaceCard }}>
        <Ionicons color={theme.accentPrimary} name={icon} size={20} />
      </View>
      <View className="min-w-0 flex-1 gap-1">
        <Text className="font-slab text-2xl uppercase leading-6" style={{ color: theme.textPrimary }}>
          {label}
        </Text>
        <Text className="text-base leading-5" style={{ color: theme.textMuted }}>
          {description}
        </Text>
      </View>
      <Ionicons color={theme.textMuted} name="chevron-forward" size={18} />
    </Pressable>
  );
}

function SettingsPanel({ theme }: { theme: TeamExperienceTheme }) {
  return (
    <InfoCard
      hookId="user-profile-card-settings"
      message="Esta área será usada para alterar foto, nome, apelido, email, telefone, data de nascimento e preferências da conta."
      theme={theme}
      title="Configurações"
    />
  );
}

function InfoCard({
  hookId,
  message,
  theme,
  title,
}: {
  hookId: string;
  message: string;
  theme: TeamExperienceTheme;
  title: string;
}) {
  return (
    <View
      className="gap-2 rounded-xl border p-4"
      style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
      {...hookProps(hookId)}
    >
      <Text className="font-slab text-2xl uppercase leading-7" style={{ color: theme.accentPrimary }}>
        {title}
      </Text>
      <Text className="text-base leading-6" style={{ color: theme.textMuted }}>
        {message}
      </Text>
    </View>
  );
}

function ProfileField({ label, theme, value }: { label: string; theme: TeamExperienceTheme; value?: string | null }) {
  return (
    <View className="gap-1 rounded-lg px-3 py-2" style={{ backgroundColor: theme.surfaceBase }}>
      <Text className="text-sm font-bold uppercase leading-4" style={{ color: theme.accentPrimary }}>
        {label}
      </Text>
      <Text className="text-lg leading-6" style={{ color: value ? theme.textPrimary : theme.textMuted }}>
        {value || 'Não informado'}
      </Text>
    </View>
  );
}

function formatGender(gender?: string | null) {
  if (gender === 'MALE') {
    return 'Masculino';
  }

  if (gender === 'FEMALE') {
    return 'Feminino';
  }

  if (gender === 'NON_BINARY') {
    return 'Não binário';
  }

  if (gender === 'NOT_INFORMED') {
    return 'Prefiro não informar';
  }

  return null;
}
