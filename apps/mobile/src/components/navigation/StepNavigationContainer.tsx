import type { ReactNode } from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { defaultTheme } from '../../theme/tokens';

type StepNavigationContainerProps = {
  children: ReactNode;
  currentStep: number;
  style?: StyleProp<ViewStyle>;
  totalSteps: number;
};

export function StepNavigationContainer({
  children,
  currentStep,
  style,
  totalSteps,
}: StepNavigationContainerProps) {
  const safeTotalSteps = Math.max(1, totalSteps);
  const safeCurrentStep = clamp(currentStep, 0, safeTotalSteps - 1);

  return (
    <View className="w-full items-center" style={style}>
      <View
        className="w-full rounded-xl border px-4 py-4"
        style={{
          backgroundColor: defaultTheme.surface.card,
          borderColor: defaultTheme.border.default,
        }}
      >
        {children}
      </View>

      <View className="items-center gap-2 pt-4">
        <View className="flex-row items-center justify-center gap-2">
          {Array.from({ length: safeTotalSteps }, (_, index) => {
            const isActive = index === safeCurrentStep;

            return (
              <View
                className={`h-1 rounded-full ${isActive ? 'w-[18px]' : 'w-[22px]'}`}
                key={`step-marker-${index}`}
                style={{
                  backgroundColor: isActive ? defaultTheme.wizard.markerActive : defaultTheme.wizard.markerInactive,
                }}
              />
            );
          })}
        </View>

        <Text
          className="text-base font-bold tracking-[0.4px]"
          style={{ color: defaultTheme.text.muted }}
        >
          {String(safeCurrentStep + 1).padStart(2, '0')}/{String(safeTotalSteps).padStart(2, '0')}
        </Text>
      </View>
    </View>
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}
