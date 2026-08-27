import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

import { AngledImage } from '../../../../components/media/AngledImage';
import type { TeamExperienceTheme } from '../../../../theme/teamExperienceTheme';

type MatchupRibbonProps = {
  angle?: number;
  barColor?: string;
  barHeight?: number;
  centerLabel?: string;
  crestBackgroundColor?: string;
  crestBorderColor?: string;
  crestBorderWidth?: number;
  crestSize?: number;
  hookId?: string;
  leftCrestUrl?: string | null;
  leftLabel: string;
  leftNameClassName?: string;
  nameColor?: string;
  nameTextClassName?: string;
  nameWidth?: number;
  rightCrestUrl?: string | null;
  rightLabel: string;
  rightNameClassName?: string;
  theme: TeamExperienceTheme;
};

function hookProps(id?: string) {
  return id
    ? {
        nativeID: id,
        testID: id,
      }
    : {};
}

export function MatchupRibbon({
  angle = 9,
  barColor,
  barHeight = 54,
  centerLabel = 'X',
  crestBackgroundColor,
  crestBorderColor,
  crestBorderWidth = 3,
  crestSize = 78,
  hookId,
  leftCrestUrl,
  leftLabel,
  leftNameClassName,
  nameColor,
  nameTextClassName,
  nameWidth = 92,
  rightCrestUrl,
  rightLabel,
  rightNameClassName,
  theme,
}: MatchupRibbonProps) {
  const effectiveBarColor = barColor ?? theme.accentPrimary;
  const effectiveNameColor = nameColor ?? theme.accentOnPrimary;
  const effectiveCrestBackground = crestBackgroundColor ?? theme.surfaceBase;
  const effectiveCrestBorder = crestBorderColor ?? theme.surfaceBase;
  const crestOffset = Math.max(0, Math.round((crestSize - barHeight) / 2));
  const resolvedNameTextClassName = nameTextClassName ?? 'font-slab text-base font-bold uppercase leading-5';

  return (
    <View
      className="relative w-full flex-row items-center justify-center overflow-visible"
      style={{ height: crestSize }}
      {...hookProps(hookId)}
    >
      <View
        className="absolute inset-x-0 flex-row items-center justify-between"
        style={{
          backgroundColor: effectiveBarColor,
          height: barHeight,
          top: crestOffset,
        }}
        {...hookProps(hookId ? `${hookId}-bar` : undefined)}
      >
        <View className="h-full items-end justify-center px-1 flex-1" style={{ width: nameWidth }}>
          <Text className={`${resolvedNameTextClassName} text-right ${leftNameClassName ?? ''}`} numberOfLines={2} style={{ color: effectiveNameColor }}>
            {leftLabel}
          </Text>
        </View>

        <View className="z-10 flex-row items-center justify-center mx-1" style={{ gap: 10 }}>
          <AngledImage
            backgroundColor={effectiveCrestBackground}
            fallback={<Ionicons color={theme.accentPrimary} name="shield-outline" size={Math.round(crestSize * 0.48)} />}
            height={crestSize}
            imageUri={leftCrestUrl}
            leftBorderColor={effectiveCrestBorder}
            leftBorderWidth={crestBorderWidth}
            resizeMode="contain"
            rightBorderColor={effectiveCrestBorder}
            rightBorderWidth={crestBorderWidth}
            skewDeg={angle}
            testID={hookId ? `${hookId}-image-left-crest` : undefined}
            tiltDirection="left"
            width={crestSize}
          />

          <View className="items-center justify-center" style={{ minWidth: 14 }}>
            <Text className="font-slab text-2xl uppercase leading-8" style={{ color: effectiveNameColor }}>
              {centerLabel}
            </Text>
          </View>

          <AngledImage
            backgroundColor={effectiveCrestBackground}
            fallback={<Ionicons color={theme.accentPrimary} name="shield-outline" size={Math.round(crestSize * 0.48)} />}
            height={crestSize}
            imageUri={rightCrestUrl}
            leftBorderColor={effectiveCrestBorder}
            leftBorderWidth={crestBorderWidth}
            resizeMode="contain"
            rightBorderColor={effectiveCrestBorder}
            rightBorderWidth={crestBorderWidth}
            skewDeg={angle}
            testID={hookId ? `${hookId}-image-right-crest` : undefined}
            tiltDirection="right"
            width={crestSize}
          />
        </View>

        <View className="h-full items-start justify-center px-1 flex-1" style={{ width: nameWidth }}>
          <Text className={`${resolvedNameTextClassName} text-left ${rightNameClassName ?? ''}`} numberOfLines={2} style={{ color: effectiveNameColor }}>
            {rightLabel}
          </Text>
        </View>
      </View>

      
    </View>
  );
}
