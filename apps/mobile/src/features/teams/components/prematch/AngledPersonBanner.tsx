import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { DiagonalBand } from '../../../../components/layout/DiagonalBand';
import { AngledImage } from '../../../../components/media/AngledImage';
import type { TeamExperienceTheme } from '../../../../theme/teamExperienceTheme';

type AngledPersonBannerProps = {
  actionIconName?: ComponentProps<typeof Ionicons>['name'];
  angle?: number;
  avatarBorderColor?: string;
  avatarHeight?: number;
  avatarTiltDirection?: 'left' | 'right';
  avatarUrl?: string | null;
  avatarWidth?: number;
  bannerColor?: string;
  bannerHeight?: number;
  children?: ReactNode;
  edgeColor?: string;
  hookId?: string;
  onActionPress?: () => void;
  showActionButton?: boolean;
  subtitle?: string;
  subtitleClassName?: string;
  title: string;
  titleClassName?: string;
  titleColor?: string;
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

export function AngledPersonBanner({
  actionIconName = 'create-outline',
  angle = 9,
  avatarBorderColor,
  avatarHeight = 92,
  avatarTiltDirection = 'left',
  avatarUrl,
  avatarWidth = 92,
  bannerColor = '#1E1E1E',
  bannerHeight = 68,
  children,
  edgeColor = '#686868',
  hookId,
  onActionPress,
  showActionButton = true,
  subtitle,
  subtitleClassName,
  title,
  titleClassName,
  titleColor,
  theme,
}: AngledPersonBannerProps) {
  const containerHeight = Math.max(avatarHeight, bannerHeight);
  const verticalInset = Math.max(0, Math.round((containerHeight - bannerHeight) / 2));
  const effectiveAvatarBorderColor = avatarBorderColor ?? theme.accentPrimary;
  const effectiveTitleColor = titleColor ?? theme.accentPrimary;

  return (
    <View
      className="relative w-full flex-row overflow-visible pr-3"
      style={{ height: containerHeight }}
      {...hookProps(hookId)}
    >
      

      <View
        className=" left-0 items-center justify-center overflow-visible z-1"
        style={{
          height: avatarHeight,
          top: Math.round((containerHeight - avatarHeight) / 2),
          width: avatarWidth,
        }}
        {...hookProps(hookId ? `${hookId}-avatar-shell` : undefined)}
      >
        <AngledImage
          backgroundColor={theme.surfaceBase}
          height={avatarHeight}
          imageUri={avatarUrl}
          leftBorderColor={effectiveAvatarBorderColor}
          leftBorderWidth={3}
          resizeMode="cover"
          rightBorderColor={effectiveAvatarBorderColor}
          rightBorderWidth={3}
          skewDeg={angle}
          testID={hookId ? `${hookId}-avatar` : undefined}
          tiltDirection={avatarTiltDirection}
          width={avatarWidth}
        />
      </View>

      <View
        className="flex-row items-center flex-1 ml-[-5px] pl-3"
        style={{
          height: bannerHeight,
          // left: Math.round(avatarWidth * 1.18),
          // right: 5,
          top: verticalInset,
          backgroundColor: bannerColor
        }}
        {...hookProps(hookId ? `${hookId}-content-row` : undefined)}
      >
        <View className="min-w-0 flex-1" {...hookProps(hookId ? `${hookId}-text-content` : undefined)}>
          {children ?? (
            <>
              <Text
                className={titleClassName ?? 'font-slab text-2xl font-bold uppercase'}
                numberOfLines={1}
                style={{ color: effectiveTitleColor }}
              >
                {title}
              </Text>
              {subtitle ? (
                <Text
                  className={subtitleClassName ?? 'font-slab text-lg leading-4 uppercase'}
                  numberOfLines={1}
                  style={{ color: theme.textMuted }}
                >
                  {subtitle}
                </Text>
              ) : null}
            </>
          )}
        </View>

        {showActionButton ? (
          <Pressable
            accessibilityRole="button"
            className="h-12 w-12 items-center justify-center"
            onPress={onActionPress}
            style={{ borderColor: edgeColor }}
            {...hookProps(hookId ? `${hookId}-action-button` : undefined)}
          >
            <Ionicons color={edgeColor} name={actionIconName} size={30} />
          </Pressable>
        ) : null}

        <DiagonalBand
          bodyColor={bannerColor}
          cutColor={theme.surfaceBase}
          edgeColor={edgeColor}
          edgeBleed={2}
          height={bannerHeight}
          hookId={hookId ? `${hookId}-background-DiagonalBand` : undefined}
          rightInclined
          rightDirection="in"
          diagonalWidth={5}
        />
      </View>
    </View>
  );
}
