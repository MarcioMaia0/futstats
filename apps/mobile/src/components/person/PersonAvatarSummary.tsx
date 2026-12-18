import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { Image, Text, View, type StyleProp, type TextStyle } from 'react-native';
import { RemoteImage } from '../media/RemoteImage';

const fallbackPlayerAthleteImage = require('../../assets/player-frames/fallback-player-athlete.png');

type PersonAvatarSummaryTheme = {
  accentPrimary: string;
  surfaceCard: string;
  textMuted: string;
  textPrimary: string;
};

type PersonAvatarSummaryProps = {
  accentColor?: string | null;
  avatarBorderColor?: string | null;
  avatarSize?: number;
  avatarUrl?: string | null;
  fallbackIconColor?: string;
  fallbackIconName?: ComponentProps<typeof Ionicons>['name'];
  hookId?: string;
  name?: string | null;
  nameClassName?: string;
  nameColor?: string;
  nameFontSize?: number;
  nameStyle?: StyleProp<TextStyle>;
  numberColor?: string | null;
  positionColors?: Array<string | null>;
  positionLabels?: string[];
  shirtNumber?: number | null;
  showName?: boolean;
  showNumber?: boolean;
  showPositions?: boolean;
  supportingText?: ReactNode;
  supportingTextClassName?: string;
  supportingTextColor?: string;
  supportingTextFontSize?: number;
  supportingTextStyle?: StyleProp<TextStyle>;
  theme: PersonAvatarSummaryTheme;
};

function hookProps(id?: string) {
  return id
    ? {
        nativeID: id,
        testID: id,
      }
    : {};
}

export function PersonAvatarSummary({
  accentColor = null,
  avatarBorderColor = null,
  avatarSize = 75,
  avatarUrl = null,
  fallbackIconColor,
  fallbackIconName = 'person-outline',
  hookId,
  name = null,
  nameClassName = 'text-2xl font-slab uppercase leading-6',
  nameColor,
  nameFontSize,
  nameStyle,
  numberColor = null,
  positionColors = [],
  positionLabels = [],
  shirtNumber = null,
  showName = true,
  showNumber = true,
  showPositions = true,
  supportingText = null,
  supportingTextClassName = 'text-lg leading-5',
  supportingTextColor,
  supportingTextFontSize,
  supportingTextStyle,
  theme,
}: PersonAvatarSummaryProps) {
  const [didAvatarFail, setDidAvatarFail] = useState(false);

  useEffect(() => {
    setDidAvatarFail(false);
  }, [avatarUrl]);

  const calculatedColor = mixHexColors(positionColors);
  const effectiveAccentColor = accentColor ?? calculatedColor ?? theme.accentPrimary;
  const effectiveAvatarBorderColor = avatarBorderColor ?? effectiveAccentColor;
  const effectiveNumberColor = numberColor ?? effectiveAccentColor;
  const numberBadgeSize = Math.max(24, Math.round(avatarSize * 0.36));
  const fallbackSize = Math.max(18, Math.round(avatarSize * 0.6));
  const shouldShowNumber = showNumber && Boolean(shirtNumber);
  const shouldUseIconFallback = fallbackIconName !== 'person-outline' && fallbackIconName !== 'person-circle-outline';
  const shouldUseRemoteAvatar = Boolean(avatarUrl && !didAvatarFail);

  return (
    <View className="min-w-0 flex-row gap-3" {...hookProps(hookId)}>
      <View className="relative overflow-visible" style={{ height: avatarSize, width: avatarSize }} {...hookProps(hookId ? `${hookId}-avatar-wrapper` : undefined)}>
        <View
          className="items-center justify-center overflow-hidden rounded-full"
          style={{
            backgroundColor: theme.surfaceCard,
            borderColor: effectiveAvatarBorderColor,
            borderWidth: 2,
            height: avatarSize,
            width: avatarSize,
          }}
          {...hookProps(hookId ? `${hookId}-avatar-container` : undefined)}
        >
          {shouldUseRemoteAvatar ? (
            <RemoteImage
              displayHeight={avatarSize}
              displayWidth={avatarSize}
              onError={() => setDidAvatarFail(true)}
              resizeMode="cover"
              style={{ height: '100%', width: '100%' }}
              uri={avatarUrl ?? ''}
              {...hookProps(hookId ? `${hookId}-avatar-image` : undefined)}
            />
          ) : shouldUseIconFallback ? (
            <Ionicons color={fallbackIconColor ?? theme.accentPrimary} name={fallbackIconName} size={fallbackSize} />
          ) : (
            <Image
              resizeMode="cover"
              source={fallbackPlayerAthleteImage}
              style={{ height: '100%', width: '100%' }}
              {...hookProps(hookId ? `${hookId}-avatar-fallback-image` : undefined)}
            />
          )}
        </View>

        {shouldShowNumber ? (
          <View
            className="absolute bottom-0 items-center justify-center rounded-full border"
            style={{
              backgroundColor: theme.surfaceCard,
              borderColor: effectiveNumberColor,
              height: numberBadgeSize,
              right: -Math.round(numberBadgeSize * 0.28),
              width: numberBadgeSize,
            }}
            {...hookProps(hookId ? `${hookId}-shirt-number` : undefined)}
          >
            <Text
              className="text-center font-bold"
              style={{
                color: effectiveNumberColor,
                fontSize: Math.max(11, Math.round(numberBadgeSize * 0.48)),
                lineHeight: Math.max(14, Math.round(numberBadgeSize * 0.58)),
              }}
            >
              {shirtNumber}
            </Text>
          </View>
        ) : null}
      </View>

      {showName || supportingText || showPositions ? (
        <View className="min-w-0 flex-1 gap-1" {...hookProps(hookId ? `${hookId}-content` : undefined)}>
          {showName ? (
            <Text
              className={nameClassName}
              style={[
                { color: nameColor ?? theme.textPrimary },
                nameFontSize ? { fontSize: nameFontSize } : null,
                nameStyle,
              ]}
              {...hookProps(hookId ? `${hookId}-name` : undefined)}
            >
              {name}
            </Text>
          ) : null}

          {supportingText ? (
            <Text
              className={supportingTextClassName}
              style={[
                { color: supportingTextColor ?? theme.textMuted },
                supportingTextFontSize ? { fontSize: supportingTextFontSize } : null,
                supportingTextStyle,
              ]}
              {...hookProps(hookId ? `${hookId}-supporting-text` : undefined)}
            >
              {supportingText}
            </Text>
          ) : null}

          {showPositions ? (
            positionLabels.length ? (
              <View className="flex-row flex-wrap gap-1" {...hookProps(hookId ? `${hookId}-position-badges` : undefined)}>
                {positionLabels.map((positionLabel, index) => {
                  const positionColor = positionColors[index] ?? theme.textMuted;

                  return (
                    <Text
                      key={`${positionLabel}-${index}`}
                      className="rounded-full border px-2 py-0.25 text-sm leading-5"
                      style={{
                        backgroundColor: `${positionColor}18`,
                        borderColor: `${positionColor}90`,
                        borderWidth: 1,
                        color: theme.textPrimary,
                      }}
                      {...hookProps(hookId ? `${hookId}-position-badge-${positionLabel.toLowerCase()}` : undefined)}
                    >
                      {positionLabel}
                    </Text>
                  );
                })}
              </View>
            ) : (
              <Text
                className="self-start rounded-full border px-2 py-1 text-base leading-5"
                style={{ borderColor: `${theme.textMuted}50`, borderWidth: 1, color: theme.textMuted }}
                {...hookProps(hookId ? `${hookId}-position-empty` : undefined)}
              >
                Posição em definição
              </Text>
            )
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function mixHexColors(colors: Array<string | null>) {
  const rgbColors = colors
    .map((color) => color ? parseHexColor(color) : null)
    .filter(Boolean) as Array<{ b: number; g: number; r: number }>;

  if (!rgbColors.length) {
    return null;
  }

  const mixed = rgbColors.reduce(
    (total, color) => ({
      b: total.b + color.b,
      g: total.g + color.g,
      r: total.r + color.r,
    }),
    { b: 0, g: 0, r: 0 },
  );

  return rgbToHex({
    b: Math.round(mixed.b / rgbColors.length),
    g: Math.round(mixed.g / rgbColors.length),
    r: Math.round(mixed.r / rgbColors.length),
  });
}

function parseHexColor(color: string) {
  const normalizedColor = color.trim().replace('#', '');
  const hex = normalizedColor.length === 3
    ? normalizedColor.split('').map((character) => `${character}${character}`).join('')
    : normalizedColor;

  if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
    return null;
  }

  return {
    b: parseInt(hex.slice(4, 6), 16),
    g: parseInt(hex.slice(2, 4), 16),
    r: parseInt(hex.slice(0, 2), 16),
  };
}

function rgbToHex({ b, g, r }: { b: number; g: number; r: number }) {
  return `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}
