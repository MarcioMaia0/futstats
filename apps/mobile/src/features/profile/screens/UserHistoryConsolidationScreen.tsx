import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { BackCircleButton } from '../../../components/navigation/BackCircleButton';
import { AppBottomBar } from '../../../components/navigation/AppBottomBar';
import { PersonHistoryConsolidationPanel } from '../../people/components/PersonHistoryConsolidationPanel';
import {
  resolveExperienceTheme,
  type TeamExperienceThemeOverrides,
  type UserThemePreferenceKey,
} from '../../../theme/teamExperienceTheme';
import type { TeamSummary } from '../../teams/services/teamService';

type UserHistoryConsolidationScreenProps = {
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

function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

export function UserHistoryConsolidationScreen({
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
}: UserHistoryConsolidationScreenProps) {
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
      <View className="flex-1 bg-transparent" {...hookProps('user-history-consolidation-container-main')}>
        <View className="flex-row items-center justify-between px-4 pb-4 pt-3" {...hookProps('user-history-consolidation-container-header')}>
          <BackCircleButton onPress={onBack ?? onReturnHome} theme={theme} {...hookProps('user-history-consolidation-button-back')} />
          <Text className="font-slab text-4xl uppercase" style={{ color: theme.accentPrimary }} {...hookProps('user-history-consolidation-text-header')}>
            Consolidar histórico
          </Text>
          <View className="h-[42px] w-[42px]" />
        </View>

        <PersonHistoryConsolidationPanel contentBottomPadding={120} theme={theme} />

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
