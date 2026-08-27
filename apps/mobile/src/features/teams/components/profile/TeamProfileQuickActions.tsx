import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';

import type { TeamExperienceTheme } from '../../../../theme/teamExperienceTheme';
import { hookProps, QUICK_ACTIONS, slugify } from './teamProfileUtils';

type TeamProfileQuickActionsProps = {
  experienceTheme: TeamExperienceTheme;
  isCompact: boolean;
  onOpenSchedule?: () => void;
  onOpenRoster?: () => void;
};

export function TeamProfileQuickActions({
  experienceTheme,
  isCompact,
  onOpenSchedule,
  onOpenRoster,
}: TeamProfileQuickActionsProps) {
  return (
    <View className="flex-row px-5 py-0" {...hookProps('team-profile-container-quick-actions')}>
      {QUICK_ACTIONS.map((action) => (
        <Pressable
          accessibilityRole="button"
          className="min-h-[50px] flex-1 items-center justify-center gap-[5px]"
          key={action.label}
          onPress={action.label === 'Elenco' ? onOpenRoster : action.label === 'Agenda' ? onOpenSchedule : undefined}
          {...hookProps(`team-profile-button-quick-action-${slugify(action.label)}`)}
        >
          <Ionicons color={experienceTheme.accentPrimary} name={action.icon} size={isCompact ? 18 : 20} />
          <Text className="text-center text-[0.75rem] leading-[0.875rem]" style={{ color: experienceTheme.textMuted }}>
            {action.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
