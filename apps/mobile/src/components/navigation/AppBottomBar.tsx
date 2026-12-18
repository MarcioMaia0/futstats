import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { RemoteImage } from '../media/RemoteImage';
import { useEffect, useState } from 'react';

import type { TeamExperienceTheme } from '../../theme/teamExperienceTheme';

type AppBottomBarKey = 'home' | 'notifications' | 'search' | 'profile';

type AppBottomBarProps = {
  activeKey?: AppBottomBarKey | null;
  hasUnreadNotifications?: boolean;
  isProfileMenuOpen?: boolean;
  onCloseProfileMenu?: () => void;
  onHomePress?: () => void;
  onLogoutPress?: () => void;
  onNotificationsPress?: () => void;
  onOpenProfilePress?: () => void;
  onProfilePress?: () => void;
  onSearchPress?: () => void;
  profileAvatarUrl?: string | null;
  theme: TeamExperienceTheme;
};

const BOTTOM_ITEMS: Array<{
  icon: ComponentProps<typeof Ionicons>['name'];
  key: AppBottomBarKey;
  label: string;
}> = [
  { icon: 'home-outline', key: 'home', label: 'Início' },
  { icon: 'notifications-outline', key: 'notifications', label: 'Notificações' },
  { icon: 'search', key: 'search', label: 'Buscar' },
  { icon: 'person-outline', key: 'profile', label: 'Perfil' },
];

export function AppBottomBar({
  activeKey = null,
  hasUnreadNotifications = false,
  isProfileMenuOpen = false,
  onCloseProfileMenu,
  onHomePress,
  onLogoutPress,
  onNotificationsPress,
  onOpenProfilePress,
  onProfilePress,
  onSearchPress,
  profileAvatarUrl = null,
  theme,
}: AppBottomBarProps) {
  const [hasProfileAvatarError, setHasProfileAvatarError] = useState(false);
  const shouldShowProfileAvatar = Boolean(profileAvatarUrl) && !hasProfileAvatarError;

  useEffect(() => {
    setHasProfileAvatarError(false);
  }, [profileAvatarUrl]);

  return (
    <View className="absolute inset-0" pointerEvents="box-none">
      {isProfileMenuOpen ? (
        <AccountQuickMenu
          onClose={onCloseProfileMenu}
          onLogout={onLogoutPress}
          onOpenProfile={onOpenProfilePress}
          theme={theme}
        />
      ) : null}

      <View
        className="absolute bottom-0 left-0 right-0 h-[94px] flex-row px-2 pb-[14px] pt-3"
        style={{ backgroundColor: theme.surfaceBase, borderTopColor: theme.borderDefault, borderTopWidth: 1 }}
        nativeID="team-experience-bottom-bar"
        testID="team-experience-bottom-bar"
      >
        {BOTTOM_ITEMS.map((item) => {
          const active = item.key === activeKey;
          const onPress =
            item.key === 'home'
              ? onHomePress
              : item.key === 'notifications'
                ? onNotificationsPress
                : item.key === 'search'
                  ? onSearchPress
                  : onProfilePress;

          return (
            <Pressable
              accessibilityRole="button"
              className="flex-1 items-center justify-center gap-2"
              key={item.key}
              onPress={onPress}
              nativeID={`team-experience-bottom-bar-button-${item.key}`}
              testID={`team-experience-bottom-bar-button-${item.key}`}
            >
              <View>
                {item.key === 'profile' && shouldShowProfileAvatar ? (
                  <RemoteImage
                    accessibilityLabel="Avatar do perfil"
                    displayHeight={45}
                    displayWidth={45}
                    onError={() => setHasProfileAvatarError(true)}
                    resizeMode="cover"
                    style={{
                      borderColor: active ? theme.accentPrimary : theme.textMuted,
                      borderRadius: 9999,
                      borderWidth: 1,
                      height: 45,
                      width: 45,
                    }}
                    uri={profileAvatarUrl ?? ''}
                  />
                ) : (
                  <Ionicons color={active ? theme.accentPrimary : theme.textMuted} name={item.icon} size={26} />
                )}
                {item.key === 'notifications' && hasUnreadNotifications && !active ? (
                  <View className="absolute -right-[2px] -top-[2px] h-2 w-2 rounded-full" style={{ backgroundColor: theme.accentPrimary }} />
                ) : null}
              </View>
              {item.key !== 'profile' && shouldShowProfileAvatar ? (
                <Text className="-mt-[5px] text-[13px]" style={{ color: active ? theme.accentPrimary : theme.textMuted }}>
                  {item.label}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function AccountQuickMenu({
  onClose,
  onLogout,
  onOpenProfile,
  theme,
}: {
  onClose?: () => void;
  onLogout?: () => void;
  onOpenProfile?: () => void;
  theme: TeamExperienceTheme;
}) {
  return (
    <View className="absolute inset-0 z-50" pointerEvents="box-none">
      <Pressable
        accessibilityRole="button"
        className="absolute inset-0"
        onPress={onClose}
        style={{ backgroundColor: 'transparent' }}
        nativeID="account-menu-button-overlay"
        testID="account-menu-button-overlay"
      />
      <View
        className="absolute bottom-[108px] right-4 w-[210px] gap-2 rounded-xl border p-3"
        style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
        nativeID="account-menu-card"
        testID="account-menu-card"
      >
        <AccountQuickMenuItem
          hookId="account-menu-button-profile"
          icon="person-circle-outline"
          label="Perfil"
          onPress={onOpenProfile}
          theme={theme}
        />
        <AccountQuickMenuItem
          danger
          hookId="account-menu-button-logout"
          icon="log-out-outline"
          label="Sair"
          onPress={onLogout}
          theme={theme}
        />
      </View>
    </View>
  );
}

function AccountQuickMenuItem({
  danger = false,
  hookId,
  icon,
  label,
  onPress,
  theme,
}: {
  danger?: boolean;
  hookId: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress?: () => void;
  theme: TeamExperienceTheme;
}) {
  const color = danger ? '#E65D5D' : theme.accentPrimary;

  return (
    <Pressable
      accessibilityRole="button"
      className="min-h-[46px] flex-row items-center gap-3 px-3"
      onPress={onPress}
      // style={{ backgroundColor: theme.surfaceBase }}
      nativeID={hookId}
      testID={hookId}
    >
      <Ionicons color={color} name={icon} size={30} />
      <Text className="text-lg font-bold leading-5" style={{ color: danger ? color : theme.textPrimary }}>
        {label}
      </Text>
    </Pressable>
  );
}
