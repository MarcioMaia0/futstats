import { SedgwickAve_400Regular, useFonts } from '@expo-google-fonts/sedgwick-ave';
import {
  SofiaSansExtraCondensed_400Regular,
  SofiaSansExtraCondensed_700Bold,
} from '@expo-google-fonts/sofia-sans-extra-condensed';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AppBackground } from './components/layout/AppBackground';
import { DEV_MATCH_LIVE_SHORTCUT } from './config/devMatchLiveShortcut';
import { DEV_PRE_MATCH_SELECTION_SHORTCUT } from './config/devPreMatchSelectionShortcut';
import { LoginScreen } from './features/auth/screens/LoginScreen';
import { IconPreviewScreen } from './features/design/screens/IconPreviewScreen';
import { SignUpScreen } from './features/auth/screens/SignUpScreen';
import { signOutCurrentUser } from './features/auth/services/authService';
import { bootstrapCurrentUser, completeStartPathChoice, getMe, isCurrentUserAppAdmin } from './features/identity/services/identityService';
import { fetchCurrentUserThemePreference, saveCurrentUserThemeOverrides } from './features/identity/services/userPreferencesService';
import { fetchUnreadNotificationsCount } from './features/notifications/services/notificationsService';
import {
  addPushNotificationResponseListener,
  configurePushNotificationBehavior,
  disableCurrentDevicePushToken,
  registerPushNotificationsForCurrentUser,
} from './features/notifications/services/pushNotificationService';
import { NotificationsScreen } from './features/notifications/screens/NotificationsScreen';
import { StartPathSelectionPosterScreen } from './features/onboarding/screens/StartPathSelectionPosterScreen';
import { PersonPlayerSearchScreen } from './features/people/screens/PersonPlayerSearchScreen';
import { UserHistoryConsolidationScreen } from './features/profile/screens/UserHistoryConsolidationScreen';
import { UserProfileScreen } from './features/profile/screens/UserProfileScreen';
import { UserRequestsScreen } from './features/profile/screens/UserRequestsScreen';
import { UserSettingsScreen } from './features/profile/screens/UserSettingsScreen';
import { CreateTeamWizardScreen } from './features/teams/screens/CreateTeamWizardScreen';
import { JoinTeamSearchScreen } from './features/teams/screens/JoinTeamSearchScreen';
import { TeamHistoryConsolidationsScreen } from './features/teams/screens/TeamHistoryConsolidationsScreen';
import { TeamMatchLiveScreen } from './features/teams/screens/TeamMatchLiveScreen';
import { TeamProfileScreen } from './features/teams/screens/TeamProfileScreen';
import { TeamRosterScreen } from './features/teams/screens/TeamRosterScreen';
import { TeamScheduleScreen } from './features/teams/screens/TeamScheduleScreen';
import { TeamSettingsScreen } from './features/teams/screens/TeamSettingsScreen';
import { fetchLatestTeamMatchLineup, type MatchLineup } from './features/teams/services/teamMatchOperationService';
import {
  fetchFirstManagedTeam,
  fetchTeamSummaryBySlugOrName,
  isCurrentUserTeamManager,
  type CreatedTeamResult,
} from './features/teams/services/teamService';
import { supabase } from './lib/supabase';
import { defaultTheme } from './theme';
import {
  resolveAppExperienceTheme,
  type TeamExperienceThemeOverrides,
  type UserThemePreferenceKey,
} from './theme/teamExperienceTheme';

type MePayload = {
  person?: {
    id?: string;
  } | null;
  user?: {
    avatar_url?: string | null;
  } | null;
};

type UserRequestsReturnTo = 'profile' | 'settings';

type AppScreen =
  | 'login'
  | 'sign-up'
  | 'start-path'
  | 'create-team'
  | 'join-team'
  | 'team-profile'
  | 'team-roster'
  | 'team-schedule'
  | 'team-history-consolidations'
  | 'team-match-live'
  | 'notifications'
  | 'join-request-wizard'
  | 'icon-preview'
  | 'person-player-search'
  | 'user-history-consolidation'
  | 'user-profile'
  | 'user-requests'
  | 'user-settings'
  | 'team-settings';

type NotificationReturnTo = Exclude<AppScreen, 'login' | 'sign-up' | 'notifications' | 'join-request-wizard'>;

export function AppRoot() {
  const colorScheme = useColorScheme();
  const [screen, setScreen] = useState<AppScreen>('login');
  const [activeTeam, setActiveTeam] = useState<CreatedTeamResult['team'] | null>(null);
  const [teamThemeOverrides, setTeamThemeOverrides] = useState<TeamExperienceThemeOverrides | null>(null);
  const [userThemeOverrides, setUserThemeOverrides] = useState<TeamExperienceThemeOverrides | null>(null);
  const [preferredThemeKey, setPreferredThemeKey] = useState<UserThemePreferenceKey | null>(null);
  const [currentUserAvatarUrl, setCurrentUserAvatarUrl] = useState<string | null>(null);
  const [currentUserPersonId, setCurrentUserPersonId] = useState<string | null>(null);
  const [currentUserIsAppAdmin, setCurrentUserIsAppAdmin] = useState(false);
  const [currentUserCanManageActiveTeam, setCurrentUserCanManageActiveTeam] = useState(false);
  const [activeMatchLiveId, setActiveMatchLiveId] = useState<string | null>(null);
  const [activeMatchLineup, setActiveMatchLineup] = useState<MatchLineup | null>(null);
  const [hasUnreadNotifications, setHasUnreadNotifications] = useState(false);
  const [isTemporaryTeamRedirectModalOpen, setIsTemporaryTeamRedirectModalOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [userRequestsReturnTo, setUserRequestsReturnTo] = useState<UserRequestsReturnTo>('profile');
  const [notificationsReturnTo, setNotificationsReturnTo] = useState<NotificationReturnTo>('team-profile');
  const forcedScreen = getForcedScreenOverride();
  const devPreMatchSelectionShortcut = forcedScreen === 'team-pre-match-selection'
    ? DEV_PRE_MATCH_SELECTION_SHORTCUT
    : null;
  const appExperience = resolveAppExperienceTheme(preferredThemeKey);
  const [fontsLoaded, fontsError] = useFonts({
    SedgwickAve_400Regular,
    SofiaSansExtraCondensed_400Regular,
    SofiaSansExtraCondensed_700Bold,
  });

  useEffect(() => {
    if (forcedScreen === 'login') {
      setActiveTeam(null);
      setTeamThemeOverrides(null);
      setUserThemeOverrides(null);
      setPreferredThemeKey(null);
      setCurrentUserAvatarUrl(null);
      setCurrentUserPersonId(null);
      setCurrentUserIsAppAdmin(false);
      setCurrentUserCanManageActiveTeam(false);
      setHasUnreadNotifications(false);
      setIsTemporaryTeamRedirectModalOpen(false);
      setIsProfileMenuOpen(false);
      setScreen('login');
      return;
    }

    let isMounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (isMounted && data.session) {
        await tryBootstrapCurrentUser();
        await hydrateScreenAfterLogin(isMounted);
      }
    });

    const { data } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session) {
        await tryBootstrapCurrentUser();
        await hydrateScreenAfterLogin(isMounted);
        return;
      }

      setActiveTeam(null);
      setTeamThemeOverrides(null);
      setUserThemeOverrides(null);
      setPreferredThemeKey(null);
      setCurrentUserAvatarUrl(null);
      setCurrentUserPersonId(null);
      setCurrentUserIsAppAdmin(false);
      setCurrentUserCanManageActiveTeam(false);
      setHasUnreadNotifications(false);
      setIsProfileMenuOpen(false);
      setScreen('login');
    });

    return () => {
      isMounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    configurePushNotificationBehavior();
    const subscription = addPushNotificationResponseListener(() => {
      setNotificationsReturnTo(activeTeam ? 'team-profile' : 'start-path');
      setScreen('notifications');
    });

    return () => {
      subscription.remove();
    };
  }, [activeTeam]);

  useEffect(() => {
    if (fontsError) {
      console.warn('Custom fonts could not be loaded. Falling back to system fonts.', fontsError);
    }
  }, [fontsError]);

  async function handleStartPathChoice(choice: 'CREATE_TEAM' | 'JOIN_TEAM' | 'EXPLORE') {
    try {
      await completeStartPathChoice(choice);
    } catch (error) {
      console.warn('Could not save start path choice.', error);
    }

    if (choice === 'CREATE_TEAM') {
      setScreen('create-team');
      return;
    }

    if (choice === 'JOIN_TEAM') {
      setScreen('join-team');
    }
  }

  function handleCreateTeamCreated(result: CreatedTeamResult) {
    setActiveTeam(result.team);
    setTeamThemeOverrides(result.team.theme ?? null);
    setCurrentUserCanManageActiveTeam(true);
    setScreen('team-profile');
  }

  function handleTeamThemeOverridesChange(nextOverrides: TeamExperienceThemeOverrides | null) {
    setTeamThemeOverrides(nextOverrides);
    setActiveTeam((current) =>
      current
        ? {
            ...current,
            theme: nextOverrides,
          }
        : current,
    );
  }

  async function handleUserThemeOverridesChange(nextOverrides: TeamExperienceThemeOverrides | null, sourceTeamId?: string | null) {
    const savedOverrides = await saveCurrentUserThemeOverrides(nextOverrides, sourceTeamId ?? null);
    setUserThemeOverrides(savedOverrides);
  }

  async function handleLogout() {
    try {
      setIsTemporaryTeamRedirectModalOpen(false);
      setIsProfileMenuOpen(false);
      await tryDisableCurrentDevicePushToken();
      await signOutCurrentUser();
    } catch (error) {
      console.warn('Could not sign out current user.', error);
    }
  }

  function handleOpenProfileScreen() {
    setIsProfileMenuOpen(false);
    setScreen('user-profile');
  }

  function handleOpenNotifications(returnTo: NotificationReturnTo) {
    setNotificationsReturnTo(returnTo);
    setScreen('notifications');
  }

  function handleBackFromNotifications() {
    setScreen(resolveNotificationReturnScreen(notificationsReturnTo, activeTeam));
  }

  const profileMenuProps = {
    isProfileMenuOpen,
    onCloseProfileMenu: () => setIsProfileMenuOpen(false),
    onLogoutPress: () => void handleLogout(),
    onOpenProfilePress: handleOpenProfileScreen,
  };

  async function refreshUnreadNotifications(teamContext: CreatedTeamResult['team'] | null = activeTeam, options: { isAppAdmin?: boolean } = {}) {
    try {
      const unreadCount = await fetchUnreadNotificationsCount(teamContext, options);
      setHasUnreadNotifications(unreadCount > 0);
    } catch (error) {
      console.warn('Could not refresh unread notifications.', error);
    }
  }

  return (
    <GestureHandlerRootView style={styles.container}>
      <AppBackground baseColor={appExperience.theme.surfaceBase} mode={appExperience.mode}>
        <SafeAreaView style={styles.container}>
        <StatusBar style={appExperience.mode === 'light' ? 'dark' : 'light'} />
        {forcedScreen === 'login' || screen === 'login' ? (
          <LoginScreen onCreateAccountRequested={() => setScreen('sign-up')} onStartPathRequested={() => setScreen('start-path')} />
        ) : screen === 'sign-up' ? (
          <SignUpScreen onBackToLogin={() => setScreen('login')} />
        ) : screen === 'notifications' || screen === 'join-request-wizard' ? (
          <NotificationsScreen
            hasUnreadNotifications={hasUnreadNotifications}
            {...profileMenuProps}
            initialJoinRequestWizardOpen={screen === 'join-request-wizard'}
            onBack={screen === 'join-request-wizard' ? () => setScreen(activeTeam ? 'team-profile' : 'start-path') : handleBackFromNotifications}
            onOpenAnalyzeJoinRequest={() => undefined}
            onOpenAgenda={() => setScreen(activeTeam ? 'team-schedule' : 'start-path')}
            onOpenSettings={() => setScreen('team-settings')}
            onProfilePress={() => setIsProfileMenuOpen(true)}
            onReturnHome={() => setScreen(activeTeam ? 'team-profile' : 'start-path')}
            onUnreadNotificationsChange={setHasUnreadNotifications}
            preferredThemeKey={preferredThemeKey}
            profileAvatarUrl={currentUserAvatarUrl}
            isCurrentUserAppAdmin={currentUserIsAppAdmin}
            team={activeTeam}
            themeOverrides={teamThemeOverrides}
          />
        ) : screen === 'team-settings' && activeTeam ? (
          <TeamSettingsScreen
            initialThemeOverrides={teamThemeOverrides}
            onBack={() => setScreen('team-profile')}
            onOpenHistoryConsolidations={() => setScreen('team-history-consolidations')}
            onTeamSaved={(savedTeam) => {
              setActiveTeam(savedTeam);
              setTeamThemeOverrides(savedTeam.theme ?? null);
            }}
            onThemeOverridesChange={handleTeamThemeOverridesChange}
            preferredThemeKey={preferredThemeKey}
            team={activeTeam}
          />
        ) : screen === 'team-history-consolidations' && activeTeam ? (
          <TeamHistoryConsolidationsScreen
            onBack={() => setScreen('team-settings')}
            preferredThemeKey={preferredThemeKey}
            team={activeTeam}
            themeOverrides={teamThemeOverrides}
          />
        ) : screen === 'icon-preview' && activeTeam ? (
          <IconPreviewScreen
            onBack={() => setScreen('team-profile')}
            preferredThemeKey={preferredThemeKey}
            themeOverrides={teamThemeOverrides}
          />
        ) : screen === 'person-player-search' && activeTeam ? (
          <PersonPlayerSearchScreen
            hasUnreadNotifications={hasUnreadNotifications}
            {...profileMenuProps}
            onBack={() => setScreen('team-profile')}
            onOpenNotifications={() => handleOpenNotifications('person-player-search')}
            onProfilePress={() => setIsProfileMenuOpen(true)}
            onReturnHome={() => setScreen('team-profile')}
            preferredThemeKey={preferredThemeKey}
            profileAvatarUrl={currentUserAvatarUrl}
            team={activeTeam}
            themeOverrides={teamThemeOverrides}
          />
        ) : screen === 'team-roster' && activeTeam ? (
          <TeamRosterScreen
            currentUserPersonId={currentUserPersonId}
            hasUnreadNotifications={hasUnreadNotifications}
            isCurrentUserAppAdmin={currentUserIsAppAdmin}
            {...profileMenuProps}
            onBack={() => setScreen('team-profile')}
            onOpenNotifications={() => handleOpenNotifications('team-roster')}
            onOpenSearch={() => setScreen('person-player-search')}
            onProfilePress={() => setIsProfileMenuOpen(true)}
            preferredThemeKey={preferredThemeKey}
            profileAvatarUrl={currentUserAvatarUrl}
            team={activeTeam}
            themeOverrides={teamThemeOverrides}
          />
        ) : screen === 'team-schedule' && activeTeam ? (
          <TeamScheduleScreen
            canManageSchedule={currentUserCanManageActiveTeam || currentUserIsAppAdmin}
            currentUserPersonId={currentUserPersonId}
            devPreMatchSelectionShortcut={devPreMatchSelectionShortcut}
            hasUnreadNotifications={hasUnreadNotifications}
            isCurrentUserAppAdmin={currentUserIsAppAdmin}
            {...profileMenuProps}
            onBack={() => setScreen('team-profile')}
            onOpenNotifications={() => handleOpenNotifications('team-schedule')}
            onOpenMatchLive={(matchId, lineup) => {
              setActiveMatchLiveId(matchId);
              setActiveMatchLineup(lineup);
              setScreen('team-match-live');
            }}
            onOpenSearch={() => setScreen('person-player-search')}
            onProfilePress={() => setIsProfileMenuOpen(true)}
            onReturnHome={() => setScreen('team-profile')}
            preferredThemeKey={preferredThemeKey}
            profileAvatarUrl={currentUserAvatarUrl}
            team={activeTeam}
            themeOverrides={teamThemeOverrides}
          />
        ) : screen === 'team-match-live' && activeTeam ? (
          <TeamMatchLiveScreen
            onBack={() => setScreen('team-schedule')}
            initialLineup={activeMatchLineup}
            matchId={activeMatchLiveId}
            preferredThemeKey={preferredThemeKey}
            team={activeTeam}
            themeOverrides={teamThemeOverrides}
          />
        ) : screen === 'team-profile' && activeTeam ? (
          <TeamProfileScreen
            canManageTeam={currentUserCanManageActiveTeam || currentUserIsAppAdmin}
            currentUserPersonId={currentUserPersonId}
            hasUnreadNotifications={hasUnreadNotifications}
            isCurrentUserAppAdmin={currentUserIsAppAdmin}
            {...profileMenuProps}
            onBack={() => setScreen('start-path')}
            onOpenIconPreview={() => setScreen('icon-preview')}
            onOpenNotifications={() => handleOpenNotifications('team-profile')}
            onOpenRoster={() => setScreen('team-roster')}
            onOpenSchedule={() => setScreen('team-schedule')}
            onOpenSearch={() => setScreen('person-player-search')}
            onOpenSettings={() => setScreen('team-settings')}
            onProfilePress={() => setIsProfileMenuOpen(true)}
            preferredThemeKey={preferredThemeKey}
            profileAvatarUrl={currentUserAvatarUrl}
            team={activeTeam}
            themeOverrides={teamThemeOverrides}
          />
        ) : screen === 'user-profile' ? (
          <UserProfileScreen
            hasUnreadNotifications={hasUnreadNotifications}
            {...profileMenuProps}
            onBack={() => setScreen(activeTeam ? 'team-profile' : 'start-path')}
            onLogout={handleLogout}
            onOpenMyRequests={() => {
              setUserRequestsReturnTo('profile');
              setScreen('user-requests');
            }}
            onOpenNotifications={() => handleOpenNotifications('user-profile')}
            onOpenSearch={() => setScreen(activeTeam ? 'person-player-search' : 'join-team')}
            onOpenSettings={() => setScreen('user-settings')}
            onProfilePress={() => setIsProfileMenuOpen(true)}
            onReturnHome={() => setScreen(activeTeam ? 'team-profile' : 'start-path')}
            preferredThemeKey={preferredThemeKey}
            profileAvatarUrl={currentUserAvatarUrl}
            team={activeTeam}
            themeOverrides={teamThemeOverrides}
            userThemeOverrides={userThemeOverrides}
          />
        ) : screen === 'user-settings' ? (
          <UserSettingsScreen
            hasUnreadNotifications={hasUnreadNotifications}
            {...profileMenuProps}
            onBack={() => setScreen('user-profile')}
            onOpenHistoryConsolidation={() => setScreen('user-history-consolidation')}
            onOpenMyRequests={() => {
              setUserRequestsReturnTo('settings');
              setScreen('user-requests');
            }}
            onOpenNotifications={() => handleOpenNotifications('user-settings')}
            onOpenSearch={() => setScreen(activeTeam ? 'person-player-search' : 'join-team')}
            onProfileAvatarUrlChange={setCurrentUserAvatarUrl}
            onUserThemeOverridesChange={handleUserThemeOverridesChange}
            onReturnHome={() => setScreen(activeTeam ? 'team-profile' : 'start-path')}
            preferredThemeKey={preferredThemeKey}
            profileAvatarUrl={currentUserAvatarUrl}
            team={activeTeam}
            themeOverrides={teamThemeOverrides}
            userThemeOverrides={userThemeOverrides}
          />
        ) : screen === 'user-history-consolidation' ? (
          <UserHistoryConsolidationScreen
            hasUnreadNotifications={hasUnreadNotifications}
            {...profileMenuProps}
            onBack={() => setScreen('user-settings')}
            onOpenNotifications={() => handleOpenNotifications('user-history-consolidation')}
            onOpenSearch={() => setScreen(activeTeam ? 'person-player-search' : 'join-team')}
            onReturnHome={() => setScreen(activeTeam ? 'team-profile' : 'start-path')}
            preferredThemeKey={preferredThemeKey}
            profileAvatarUrl={currentUserAvatarUrl}
            team={activeTeam}
            themeOverrides={teamThemeOverrides}
            userThemeOverrides={userThemeOverrides}
          />
        ) : screen === 'user-requests' ? (
          <UserRequestsScreen
            hasUnreadNotifications={hasUnreadNotifications}
            {...profileMenuProps}
            onBack={() => setScreen(userRequestsReturnTo === 'settings' ? 'user-settings' : 'user-profile')}
            onOpenNotifications={() => handleOpenNotifications('user-requests')}
            onOpenSearch={() => setScreen(activeTeam ? 'person-player-search' : 'join-team')}
            onReturnHome={() => setScreen(activeTeam ? 'team-profile' : 'start-path')}
            preferredThemeKey={preferredThemeKey}
            profileAvatarUrl={currentUserAvatarUrl}
            team={activeTeam}
            themeOverrides={teamThemeOverrides}
            userThemeOverrides={userThemeOverrides}
          />
        ) : screen === 'create-team' ? (
          <CreateTeamWizardScreen onBack={() => setScreen('start-path')} onCreated={handleCreateTeamCreated} />
        ) : screen === 'join-team' ? (
          <JoinTeamSearchScreen
            onBack={() => setScreen('start-path')}
            onReturnHome={() => setScreen('start-path')}
            preferredThemeKey={preferredThemeKey}
          />
        ) : (
          <StartPathSelectionPosterScreen onBack={() => setScreen('login')} onChoice={handleStartPathChoice} />
        )}
        {isTemporaryTeamRedirectModalOpen && activeTeam ? (
          <View style={styles.temporaryModalOverlay}>
            <View style={styles.temporaryModalCard}>
              <Text style={styles.temporaryModalTitle}>Aviso temporário</Text>
              <Text style={styles.temporaryModalText}>
                A home principal ainda não foi criada. Por enquanto, após identificar seu login, o app vai abrir uma tela de time para confirmar os testes. Esse desvio deve ser removido quando a home ficar pronta.
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setIsTemporaryTeamRedirectModalOpen(false);
                  setScreen('team-profile');
                }}
                style={styles.temporaryModalButton}
              >
                <Text style={styles.temporaryModalButtonText}>Ir para tela de time</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
        </SafeAreaView>
      </AppBackground>
    </GestureHandlerRootView>
  );

  async function hydrateScreenAfterLogin(isMounted: boolean) {
    const currentUserContext = await tryLoadCurrentUserContext();
    const existingTeam = currentUserContext?.team ?? null;

    if (!isMounted) {
      return;
    }

    setCurrentUserAvatarUrl(currentUserContext?.avatarUrl ?? null);
    setCurrentUserPersonId(currentUserContext?.personId ?? null);
    setCurrentUserIsAppAdmin(Boolean(currentUserContext?.isAppAdmin));
    void tryRegisterPushNotifications();

    if (existingTeam) {
      const userThemePreference = await tryLoadUserThemePreference();
      const canManageTeam = Boolean(currentUserContext?.isAppAdmin) || await tryCheckCurrentUserCanManageTeam(existingTeam.id);
      const devTeam = forcedScreen === 'team-pre-match-selection' || forcedScreen === 'team-match-live'
        ? await tryLoadDevTeamForForcedScreen()
        : null;
      const activeExistingTeam = devTeam ?? existingTeam;
      await refreshUnreadNotifications(activeExistingTeam, { isAppAdmin: Boolean(currentUserContext?.isAppAdmin) });
      setActiveTeam(activeExistingTeam);
      setTeamThemeOverrides(activeExistingTeam.theme ?? null);
      setUserThemeOverrides(userThemePreference?.themeOverrides ?? null);
      setPreferredThemeKey(userThemePreference?.preferredThemeKey ?? null);
      setCurrentUserCanManageActiveTeam(
        activeExistingTeam.id === existingTeam.id
          ? canManageTeam
          : Boolean(currentUserContext?.isAppAdmin) || await tryCheckCurrentUserCanManageTeam(activeExistingTeam.id),
      );

      if (forcedScreen === 'create-team') {
        setIsTemporaryTeamRedirectModalOpen(false);
        setScreen('create-team');
        return;
      }

      if (forcedScreen === 'team') {
        setIsTemporaryTeamRedirectModalOpen(false);
        setScreen('team-profile');
        return;
      }

      if (forcedScreen === 'team-settings') {
        setIsTemporaryTeamRedirectModalOpen(false);
        setScreen('team-settings');
        return;
      }

      if (forcedScreen === 'team-schedule') {
        setIsTemporaryTeamRedirectModalOpen(false);
        setScreen('team-schedule');
        return;
      }

      if (forcedScreen === 'team-pre-match-selection') {
        setIsTemporaryTeamRedirectModalOpen(false);
        setScreen('team-schedule');
        return;
      }

      if (forcedScreen === 'team-match-live') {
        const forcedMatchId = getForcedMatchIdOverride();
        const latestLineup = forcedMatchId ? null : await tryLoadLatestTeamMatchLineup(activeExistingTeam.id);

        setActiveMatchLiveId(forcedMatchId ?? latestLineup?.match.id ?? null);
        setActiveMatchLineup(latestLineup);
        setIsTemporaryTeamRedirectModalOpen(false);
        setScreen('team-match-live');
        return;
      }

      if (forcedScreen === 'icon-preview') {
        setIsTemporaryTeamRedirectModalOpen(false);
        setScreen('icon-preview');
        return;
      }

      if (forcedScreen === 'notifications') {
        setIsTemporaryTeamRedirectModalOpen(false);
        setScreen('notifications');
        return;
      }

      if (forcedScreen === 'join-request-wizard') {
        setIsTemporaryTeamRedirectModalOpen(false);
        setScreen('join-request-wizard');
        return;
      }

      if (forcedScreen === 'join-team') {
        setIsTemporaryTeamRedirectModalOpen(false);
        setScreen('join-team');
        return;
      }

      if (forcedScreen === 'user-profile') {
        setIsTemporaryTeamRedirectModalOpen(false);
        setScreen('user-profile');
        return;
      }

      if (forcedScreen === 'user-requests') {
        setIsTemporaryTeamRedirectModalOpen(false);
        setScreen('user-requests');
        return;
      }

      if (forcedScreen === 'user-settings') {
        setIsTemporaryTeamRedirectModalOpen(false);
        setScreen('user-settings');
        return;
      }

      if (forcedScreen === 'user-history-consolidation') {
        setIsTemporaryTeamRedirectModalOpen(false);
        setScreen('user-history-consolidation');
        return;
      }

      setIsTemporaryTeamRedirectModalOpen(true);
      setScreen('start-path');
      return;
    }

    const userThemePreference = await tryLoadUserThemePreference();
    await refreshUnreadNotifications(null, { isAppAdmin: Boolean(currentUserContext?.isAppAdmin) });
    setActiveTeam(null);
    setTeamThemeOverrides(null);
    setUserThemeOverrides(userThemePreference?.themeOverrides ?? null);
    setPreferredThemeKey(userThemePreference?.preferredThemeKey ?? null);
    setCurrentUserCanManageActiveTeam(false);
    setIsTemporaryTeamRedirectModalOpen(false);

    if (forcedScreen === 'create-team') {
      setScreen('create-team');
      return;
    }

    if (forcedScreen === 'join-team') {
      setScreen('join-team');
      return;
    }

    if (forcedScreen === 'join-request-wizard') {
      setScreen('join-request-wizard');
      return;
    }

    if (forcedScreen === 'user-profile') {
      setScreen('user-profile');
      return;
    }

    if (forcedScreen === 'user-requests') {
      setScreen('user-requests');
      return;
    }

    if (forcedScreen === 'user-settings') {
      setScreen('user-settings');
      return;
    }

    if (forcedScreen === 'user-history-consolidation') {
      setScreen('user-history-consolidation');
      return;
    }

    setScreen('start-path');
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  temporaryModalButton: {
    alignItems: 'center',
    backgroundColor: defaultTheme.color.primary,
    borderRadius: 18,
    minHeight: 54,
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  temporaryModalButtonText: {
    color: '#1E1E1E',
    fontSize: 19,
    fontWeight: '700',
    lineHeight: 24,
  },
  temporaryModalCard: {
    backgroundColor: '#242424',
    borderColor: defaultTheme.border.default,
    borderRadius: 24,
    borderWidth: 1,
    gap: 16,
    maxWidth: 360,
    padding: 18,
    width: '92%',
  },
  temporaryModalOverlay: {
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    paddingHorizontal: 16,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  temporaryModalText: {
    color: defaultTheme.text.body,
    fontSize: 15,
    lineHeight: 22,
  },
  temporaryModalTitle: {
    color: defaultTheme.color.primary,
    fontFamily: 'SofiaSansExtraCondensed_700Bold',
    fontSize: 28,
    lineHeight: 32,
    textTransform: 'uppercase',
  },
});

async function tryBootstrapCurrentUser() {
  try {
    await bootstrapCurrentUser();
  } catch (error) {
    console.warn('Could not bootstrap current user.', error);
  }
}

async function tryLoadCurrentUserContext() {
  try {
    const [me, isAppAdmin] = await Promise.all([
      getMe() as Promise<MePayload>,
      isCurrentUserAppAdmin(),
    ]);
    const personId = me.person?.id;
    const avatarUrl = me.user?.avatar_url?.trim() || null;

    if (!personId) {
      return { avatarUrl, isAppAdmin, personId: null, team: null };
    }

    return {
      avatarUrl,
      isAppAdmin,
      personId,
      team: await fetchFirstManagedTeam(personId, { isAppAdmin }),
    };
  } catch (error) {
    console.warn('Could not load current user context for temporary redirect.', error);
    return null;
  }
}

async function tryLoadUserThemePreference() {
  try {
    return await fetchCurrentUserThemePreference();
  } catch (error) {
    console.warn('Could not load user theme preference.', error);
    return null;
  }
}

async function tryLoadLatestTeamMatchLineup(teamId: string) {
  try {
    return await fetchLatestTeamMatchLineup(teamId);
  } catch (error) {
    console.warn('Could not load latest team match lineup for live shortcut.', error);
    return null;
  }
}

async function tryLoadDevTeamForForcedScreen() {
  try {
    const shortcut = getForcedScreenOverride() === 'team-match-live'
      ? DEV_MATCH_LIVE_SHORTCUT
      : DEV_PRE_MATCH_SELECTION_SHORTCUT;

    return await fetchTeamSummaryBySlugOrName({
      name: shortcut.teamNameFallback,
      slugCandidates: shortcut.teamSlugCandidates,
    });
  } catch (error) {
    console.warn('Could not load dev team for forced screen.', error);
    return null;
  }
}

async function tryCheckCurrentUserCanManageTeam(teamId: string) {
  try {
    return await isCurrentUserTeamManager(teamId);
  } catch (error) {
    console.warn('Could not load current user team manager status.', error);
    return false;
  }
}

async function tryRegisterPushNotifications() {
  try {
    await registerPushNotificationsForCurrentUser();
  } catch (error) {
    console.warn('Could not register push notification token.', error);
  }
}

async function tryDisableCurrentDevicePushToken() {
  try {
    await disableCurrentDevicePushToken('USER_LOGOUT');
  } catch (error) {
    console.warn('Could not disable push notification token.', error);
  }
}

function resolveNotificationReturnScreen(returnTo: NotificationReturnTo, activeTeam: CreatedTeamResult['team'] | null): NotificationReturnTo {
  const requiresTeam = returnTo === 'team-profile'
    || returnTo === 'team-roster'
    || returnTo === 'team-schedule'
    || returnTo === 'team-settings'
    || returnTo === 'icon-preview'
    || returnTo === 'person-player-search';

  if (requiresTeam && !activeTeam) {
    return 'start-path';
  }

  return returnTo;
}

function getForcedScreenOverride() {
  if (typeof window === 'undefined') {
    return null;
  }

  const url = new URL(window.location.href);
  const screen = url.searchParams.get('screen');
  const wizardTeam = url.searchParams.get('wizardteam');
  const wizardJoinRequest = url.searchParams.get('wizardjoinrequest');

  if (screen === 'login') {
    return 'login';
  }

  if (wizardTeam === 'true') {
    return 'create-team';
  }

  if (screen === 'team') {
    return 'team';
  }

  if (screen === 'team-settings') {
    return 'team-settings';
  }

  if (screen === 'team-schedule' || screen === 'schedule' || screen === 'agenda') {
    return 'team-schedule';
  }

  if (screen === DEV_PRE_MATCH_SELECTION_SHORTCUT.enabledScreenParam) {
    return 'team-pre-match-selection';
  }

  if (screen === DEV_MATCH_LIVE_SHORTCUT.enabledScreenParam) {
    return 'team-match-live';
  }

  if (screen === 'team-history-consolidations' || screen === 'team-history') {
    return 'team-history-consolidations';
  }

  if (screen === 'icon-preview') {
    return 'icon-preview';
  }

  if (screen === 'notifications') {
    return 'notifications';
  }

  if (screen === 'join-request-wizard' || wizardJoinRequest === 'true') {
    return 'join-request-wizard';
  }

  if (screen === 'join-team' || screen === 'create-join-request') {
    return 'join-team';
  }

  if (screen === 'user-profile' || screen === 'userProfile' || screen === 'profile') {
    return 'user-profile';
  }

  if (screen === 'user-requests' || screen === 'my-requests') {
    return 'user-requests';
  }

  if (screen === 'user-settings') {
    return 'user-settings';
  }

  if (screen === 'user-history-consolidation' || screen === 'history-consolidation') {
    return 'user-history-consolidation';
  }

  return null;
}

function getForcedMatchIdOverride() {
  if (typeof window === 'undefined') {
    return null;
  }

  const url = new URL(window.location.href);
  const matchId = url.searchParams.get('matchId')
    ?? url.searchParams.get('match_id')
    ?? url.searchParams.get('matchid');
  const trimmedMatchId = matchId?.trim();

  return trimmedMatchId ? trimmedMatchId : null;
}
