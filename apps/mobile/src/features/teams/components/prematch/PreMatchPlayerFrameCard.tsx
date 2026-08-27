import { Pressable, Text, View, type ViewStyle } from 'react-native';
import Svg, { ClipPath, Defs, G, Image as SvgImage, Path, Rect } from 'react-native-svg';

import type { TeamExperienceTheme } from '../../../../theme/teamExperienceTheme';

const fallbackPlayerAthleteImage = require('../../../../assets/player-frames/fallback-player-athlete.png');

type PreMatchPlayerFrameCardProps = {
  avatarUrl?: string | null;
  height?: number;
  hookId?: string;
  jerseyNumber?: number | null;
  mutedWhenUnselected?: boolean;
  name: string;
  onPress?: () => void;
  positionLabels?: string[];
  selected: boolean;
  usePrimaryFrameWhenUnselected?: boolean;
  theme: TeamExperienceTheme;
  width?: number;
};

const FRAME_VIEW_BOX = '0 0 118.63 175.27';
const FRAME_PATH = 'M59.31,174.19s-24.24-9.81-41.85-16.74S1.02,141.1,1.02,135.52V32.49c0-6.35,2.89-21.36,21.07-23.95C40.27,5.94,59.31,1.03,59.31,1.03c0,0,19.05,4.91,37.23,7.5,18.18,2.6,21.07,17.6,21.07,23.95,0,6.35,0,97.45,0,103.03,0,5.58,1.15,15.01-16.45,21.93-17.6,6.93-41.85,16.74-41.85,16.74Z';
const FRAME_INNER_PATH = 'M59.31,5.59c-4.05,1.01-20.79,5.06-36.6,7.32C6.27,15.26,5.44,29.63,5.44,32.49v104.02c-.06,5.1-.13,11.4,13.65,16.83,15.07,5.93,35.08,14,40.23,16.08,5.14-2.08,25.16-10.16,40.23-16.08,13.78-5.42,13.71-11.73,13.65-16.79v-1.02s0-103.03,0-103.03c0-2.86-.83-17.23-17.27-19.57-15.82-2.26-32.55-6.32-36.6-7.32Z';

function hookProps(id?: string) {
  return id
    ? {
        nativeID: id,
        testID: id,
      }
    : {};
}

function getCardShadowStyle(hasPrimaryVisual: boolean): ViewStyle {
  return {
    boxShadow: hasPrimaryVisual ? '0px 5px 7px rgba(0, 0, 0, 0.34)' : '0px 2px 3px rgba(0, 0, 0, 0.16)',
    elevation: hasPrimaryVisual ? 6 : 1,
  } as ViewStyle;
}

export function PreMatchPlayerFrameCard({
  avatarUrl,
  hookId,
  jerseyNumber,
  mutedWhenUnselected = true,
  name,
  onPress,
  positionLabels = [],
  selected,
  usePrimaryFrameWhenUnselected = false,
  theme,
  height = 176,
  width = 119,
}: PreMatchPlayerFrameCardProps) {
  const hasPrimaryVisual = selected || usePrimaryFrameWhenUnselected;
  const borderColor = hasPrimaryVisual ? theme.accentPrimary : '#D8D8D8';
  const textColor = hasPrimaryVisual ? theme.accentPrimary : '#D4D4D4';
  const badgeBackground = hasPrimaryVisual ? '#252525' : '#343434';
  const firstPosition = positionLabels[0] ?? 'AE';
  const secondPosition = positionLabels[1] ?? null;
  const widthScale = width / 119;
  const heightScale = height / 176;
  const scale = Math.min(widthScale, heightScale);
  const nameTop = 104 * heightScale;
  const badgeTop = 126 * heightScale;

  return (
    <Pressable
      accessibilityRole="button"
      className="items-center"
      onPress={onPress}
      style={{
        ...getCardShadowStyle(hasPrimaryVisual),
        opacity: hasPrimaryVisual || !mutedWhenUnselected ? 1 : 0.95,
        marginTop: selected ? -10 : 0,
      }}
      {...hookProps(hookId)}
    >
      <View className="relative" style={{ height, width }}>
        <Svg height={height} viewBox={FRAME_VIEW_BOX} width={width} {...hookProps(hookId ? `${hookId}-frame` : undefined)}>
          <Defs>
            <ClipPath id={`clip-${hookId ?? 'prematch-player'}`}>
              <Path d={FRAME_PATH} />
            </ClipPath>
          </Defs>
          <G clipPath={`url(#clip-${hookId ?? 'prematch-player'})`}>
            <Rect fill={theme.surfaceCard} height="176" width="119" x="0" y="0" />
            {avatarUrl ? (
              <SvgImage
                height="126"
                href={{ uri: avatarUrl }}
                preserveAspectRatio="xMidYMid slice"
                width="126"
                x="-4"
                y="-5"
              />
            ) : (
              <SvgImage
                height="126"
                href={fallbackPlayerAthleteImage}
                preserveAspectRatio="xMidYMid slice"
                width="126"
                x="-4"
                y="-5"
              />
            )}
            {!hasPrimaryVisual && mutedWhenUnselected ? <Rect fill="#D8D8D8" height="126" opacity="0.2" width="126" x="-4" y="-5" /> : null}
            <Path d="M1.02,98.84v20.59h116.59v-20.59H1.02Z" fill={hasPrimaryVisual ? '#111111' : '#252525'} />
            <Path d="M1.02,118.01v17.51c0,5.58-1.15,15.01,16.45,21.93,17.61,6.93,41.85,16.74,41.85,16.74,0,0,24.24-9.81,41.85-16.74,17.6-6.93,16.45-16.35,16.45-21.93v-17.51H1.02Z" fill="#1E1E1E" />
          </G>
          <Path d={FRAME_PATH} fill="none" stroke={borderColor} strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
          <Path d={FRAME_INNER_PATH} fill="none" opacity={hasPrimaryVisual ? 0.95 : 0.55} stroke={borderColor} strokeMiterlimit="10" strokeWidth="1.6" />
        </Svg>

        <Text
          className="absolute text-center font-slab uppercase"
          ellipsizeMode="tail"
          numberOfLines={1}
          style={{
            color: textColor,
            fontSize: 18 * scale,
            left: 8 * widthScale,
            lineHeight: 14 * scale,
            right: 8 * widthScale,
            top: nameTop,
          }}
          {...hookProps(hookId ? `${hookId}-name` : undefined)}
        >
          {name}
        </Text>

        <View
          className="absolute flex-row"
          style={{ gap: 4 * scale, left: 15 * widthScale, top: badgeTop }}
          {...hookProps(hookId ? `${hookId}-badges` : undefined)}
        >
          <PlayerFrameBadge backgroundColor={badgeBackground} label={firstPosition} scale={scale} theme={theme} />
          {secondPosition ? <PlayerFrameBadge backgroundColor={badgeBackground} label={secondPosition} scale={scale} theme={theme} /> : null}
          {jerseyNumber ? <PlayerFrameBadge backgroundColor={badgeBackground} label={String(jerseyNumber)} scale={scale} theme={theme} /> : null}
        </View>
      </View>
    </Pressable>
  );
}

function PlayerFrameBadge({
  backgroundColor,
  label,
  scale = 1,
  theme,
}: {
  backgroundColor: string;
  label: string;
  scale?: number;
  theme: TeamExperienceTheme;
}) {
  return (
    <View
      className="items-center justify-center rounded"
      style={{ backgroundColor, height: 16 * scale, minWidth: 25 * scale, paddingHorizontal: 4 * scale }}
    >
      <Text className="text-center font-bold" style={{ color: theme.textMuted, fontSize: 12 * scale, lineHeight: 16 * scale }}>
        {label}
      </Text>
    </View>
  );
}
