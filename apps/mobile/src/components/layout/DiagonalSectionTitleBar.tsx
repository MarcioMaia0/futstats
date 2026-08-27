import type { ReactNode } from 'react';
import { Text, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';

import { DiagonalBand } from './DiagonalBand';

type DiagonalSectionTitleBarProps = {
  backgroundColor?: string;
  bandColor?: string;
  centerWidth?: DimensionValue;
  children?: ReactNode;
  className?: string;
  diagonalWidth?: number;
  edgeBleed?: number;
  height?: DimensionValue;
  hookId?: string;
  label?: string;
  leftBandHookId?: string;
  rightBandHookId?: string;
  style?: StyleProp<ViewStyle>;
  textClassName?: string;
  textColor: string;
};

function hookProps(id?: string) {
  return id
    ? {
        nativeID: id,
        testID: id,
      }
    : {};
}

export function DiagonalSectionTitleBar({
  backgroundColor = '#242424',
  bandColor = '#3F3F3F',
  centerWidth = 130,
  children,
  className,
  diagonalWidth = 5,
  edgeBleed = 0,
  height = 32,
  hookId,
  label,
  leftBandHookId,
  rightBandHookId,
  style,
  textClassName = 'text-center font-slab text-2xl font-bold',
  textColor,
}: DiagonalSectionTitleBarProps) {
  return (
    <View
      className={`w-full flex-row items-center justify-center overflow-hidden ${className ?? ''}`}
      style={[{ backgroundColor, height }, style]}
      {...hookProps(hookId)}
    >
      <View className="h-full flex-1" style={{ backgroundColor }} />

      <DiagonalBand
        bodyColor={bandColor}
        cutColor={backgroundColor}
        diagonalWidth={diagonalWidth}
        edgeBleed={edgeBleed}
        edgeColor={bandColor}
        height={height}
        hookId={leftBandHookId}
        leftDirection="in"
        leftInclined
      />

      <View className="items-center justify-center" style={{ backgroundColor: bandColor, height, width: centerWidth }}>
        {children ?? (
          <Text className={textClassName} style={{ color: textColor }}>
            {label}
          </Text>
        )}
      </View>

      <DiagonalBand
        bodyColor={bandColor}
        cutColor={backgroundColor}
        diagonalWidth={diagonalWidth}
        edgeBleed={edgeBleed}
        edgeColor={bandColor}
        height={height}
        hookId={rightBandHookId}
        rightDirection="in"
        rightInclined
      />

      <View className="h-full flex-1" style={{ backgroundColor }} />
    </View>
  );
}
