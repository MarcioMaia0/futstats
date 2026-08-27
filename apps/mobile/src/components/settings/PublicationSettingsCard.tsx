import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { TeamExperienceTheme } from '../../theme/teamExperienceTheme';

export type PublicationChannelOption<ChannelId extends string> = {
  icon: ComponentProps<typeof Ionicons>['name'];
  id: ChannelId;
  label: string;
};

type PublicationSettingsCardProps<ChannelId extends string> = {
  channels: Array<PublicationChannelOption<ChannelId>>;
  hookId: string;
  onSelectChannel: (channel: ChannelId) => void;
  renderSelectedChannel: (channel: ChannelId) => ReactNode;
  selectedChannel: ChannelId;
  subtitle?: string;
  theme: TeamExperienceTheme;
  title?: string;
};

function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

export function PublicationSettingsCard<ChannelId extends string>({
  channels,
  hookId,
  onSelectChannel,
  renderSelectedChannel,
  selectedChannel,
  subtitle,
  theme,
  title = 'Publicações',
}: PublicationSettingsCardProps<ChannelId>) {
  return (
    <View
      className="gap-4 rounded-xl p-4"
      style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault, borderWidth: 1 }}
      {...hookProps(hookId)}
    >
      <View className="gap-2" {...hookProps(`${hookId}-header`)}>
        <Text className="font-slab text-3xl uppercase" style={{ color: theme.accentPrimary }} {...hookProps(`${hookId}-title`)}>
          {title}
        </Text>
        {subtitle ? (
          <Text className="text-base leading-6" style={{ color: theme.textMuted }} {...hookProps(`${hookId}-subtitle`)}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      <View className="flex-row gap-1" {...hookProps(`${hookId}-tabs`)}>
        {channels.map((channel) => {
          const isActive = channel.id === selectedChannel;

          return (
            <Pressable
              accessibilityRole="button"
              className="min-h-[62px] flex-1 items-center justify-center rounded-lg border px-2 py-[10px]"
              key={channel.id}
              onPress={() => onSelectChannel(channel.id)}
              style={{
                backgroundColor: theme.surfaceBase,
                borderColor: isActive ? theme.accentPrimary : theme.borderDefault,
              }}
              {...hookProps(`${hookId}-button-${channel.id.toLowerCase()}`)}
            >
              <View className="items-center justify-center gap-1.5">
                <Ionicons color={isActive ? theme.accentPrimary : theme.textMuted} name={channel.icon} size={28} />
                <Text
                  className="text-center text-sm leading-5"
                  numberOfLines={1}
                  style={{ color: isActive ? theme.accentPrimary : theme.textMuted }}
                  {...hookProps(`${hookId}-button-${channel.id.toLowerCase()}-label`)}
                >
                  {channel.label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View
        className="gap-3 rounded-lg border p-4"
        style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault }}
        {...hookProps(`${hookId}-channel-${selectedChannel.toLowerCase()}`)}
      >
        {renderSelectedChannel(selectedChannel)}
      </View>
    </View>
  );
}
