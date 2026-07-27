import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { TeamExperienceTheme } from '../../theme/teamExperienceTheme';
import type { OptionSelectItem } from './OptionSelectField';

type ContextFilterSelectProps<TValue extends string = string> = {
  className?: string;
  emptyLabel?: string;
  isOpen?: boolean;
  modalTitle?: string;
  nativeID?: string;
  onChange?: (value: TValue | null) => void;
  onOpen?: () => void;
  options: Array<OptionSelectItem<TValue>>;
  placeholder: string;
  testID?: string;
  theme: TeamExperienceTheme;
  value: TValue | null;
};

export type { OptionSelectItem };

export function ContextFilterSelect<TValue extends string = string>({
  className = '',
  isOpen = false,
  nativeID,
  onOpen,
  options,
  placeholder,
  testID,
  theme,
  value,
}: ContextFilterSelectProps<TValue>) {
  const selectedOption = useMemo(
    () => options.find((option) => option.value === value) ?? null,
    [options, value],
  );

  return (
    <View className={`min-w-0 ${className}`} nativeID={nativeID} testID={testID}>
      <Pressable
        accessibilityRole="button"
        className="h-[42px] w-full min-w-0 flex-row items-center rounded-lg border px-2"
        onPress={onOpen}
        style={{
          backgroundColor: theme?.surfaceCard ?? 'rgba(0, 0, 0, 0.8)',
          // borderColor: theme.borderDefault,
        }}
      >
        <Text
          className="min-w-0 flex-1 text-center text-[18px] text-nowrap overflow-hidden -mt-[3px]"
          // ellipsizeMode="tail"
          // numberOfLines={1}
          style={{ color: selectedOption ? theme.accentPrimary : theme.textMuted }}
        >
          {selectedOption?.shortLabel ?? selectedOption?.label ?? placeholder}
        </Text>
        <Ionicons color={theme.accentPrimary} name={isOpen ? 'chevron-up' : 'chevron-down'} size={16} style={{ marginLeft: 8 }} />
      </Pressable>
    </View>
  );
}
