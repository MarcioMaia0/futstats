import { Ionicons } from '@expo/vector-icons';
import { useRef } from 'react';
import { Image, PanResponder, Text, View, type GestureResponderEvent, type PanResponderGestureState, type ViewStyle } from 'react-native';

import type { TeamExperienceTheme } from '../../theme/teamExperienceTheme';

const fallbackPlayerAthleteImage = require('../../assets/player-frames/fallback-player-athlete.png');

const webDragLockStyle = {
  overscrollBehavior: 'contain',
  touchAction: 'none',
  userSelect: 'none',
  WebkitUserSelect: 'none',
} as unknown as ViewStyle;

export type CourtPlayerTokenData = {
  avatarUrl?: string | null;
  id: string;
  isGoalkeeper?: boolean;
  label?: string;
  name: string;
};

type CourtPlayerTokenProps = {
  hookId?: string;
  onDragEnd?: (playerId: string, screenPoint: { x: number; y: number }) => void;
  onDragMove?: (playerId: string, screenPoint: { x: number; y: number }) => void;
  onDragStart?: (playerId: string, screenPoint: { x: number; y: number }) => void;
  onPress?: (playerId: string) => void;
  player: CourtPlayerTokenData;
  theme: TeamExperienceTheme;
} & Partial<CourtPlayerTokenVisualSizing>;

export type CourtPlayerTokenVisualSizing = {
  badgeFontSize?: number;
  badgeSize: number;
  tokenSize: number;
};

type CourtPlayerTokenVisualProps = {
  goalkeeperBadgeHookId?: string;
  player: CourtPlayerTokenData;
  theme: TeamExperienceTheme;
} & Partial<CourtPlayerTokenVisualSizing>;

function hookProps(id?: string) {
  return id
    ? {
        nativeID: id,
        testID: id,
      }
    : {};
}

export function CourtPlayerToken({
  badgeFontSize = 16,
  badgeSize = 20,
  hookId,
  onDragEnd,
  onDragMove,
  onDragStart,
  onPress,
  player,
  theme,
  tokenSize = 58,
}: CourtPlayerTokenProps) {
  const isDraggingRef = useRef(false);

  const panResponder = PanResponder.create({
    onMoveShouldSetPanResponder: () => Boolean(onDragEnd || onPress),
    onMoveShouldSetPanResponderCapture: () => Boolean(onDragEnd || onPress),
    onPanResponderGrant: (event: GestureResponderEvent) => {
      isDraggingRef.current = false;
    },
    onPanResponderMove: (event: GestureResponderEvent, gestureState: PanResponderGestureState) => {
      if (!isDraggingRef.current && shouldStartPlayerDrag(onDragEnd, gestureState)) {
        isDraggingRef.current = true;
        onDragStart?.(player.id, { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY });
      }

      if (!isDraggingRef.current) {
        return;
      }

      onDragMove?.(player.id, { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY });
    },
    onPanResponderRelease: (event: GestureResponderEvent) => {
      if (isDraggingRef.current) {
        onDragEnd?.(player.id, { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY });
        isDraggingRef.current = false;
        return;
      }

      onPress?.(player.id);
    },
    onPanResponderTerminate: (event: GestureResponderEvent) => {
      if (isDraggingRef.current) {
        onDragEnd?.(player.id, { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY });
      }

      isDraggingRef.current = false;
    },
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
    onStartShouldSetPanResponder: () => Boolean(onDragEnd || onPress),
    onStartShouldSetPanResponderCapture: () => Boolean(onDragEnd || onPress),
  });

  return (
    <View
      accessibilityRole="button"
      className="items-center justify-center"
      style={webDragLockStyle}
      {...panResponder.panHandlers}
      {...hookProps(hookId ?? `court-player-token-${player.id}`)}
    >
      <CourtPlayerTokenVisual
        badgeFontSize={badgeFontSize}
        badgeSize={badgeSize}
        goalkeeperBadgeHookId={hookId ? `${hookId}-goalkeeper-badge` : undefined}
        player={player}
        theme={theme}
        tokenSize={tokenSize}
      />
    </View>
  );
}

export function CourtPlayerTokenVisual({
  badgeFontSize = 16,
  badgeSize = 20,
  goalkeeperBadgeHookId,
  player,
  theme,
  tokenSize = 58,
}: CourtPlayerTokenVisualProps) {
  const badgeTextLineHeight = Math.max(10, Math.round(badgeFontSize * 1.08));

  return (
    <View className="items-center justify-center" style={{ height: tokenSize, width: tokenSize }}>
      <View
        className="items-center justify-center overflow-hidden rounded-full"
        style={{
          backgroundColor: theme.surfaceCard,
          borderColor: theme.accentPrimary,
          borderWidth: 3,
          height: tokenSize,
          width: tokenSize,
        }}
      >
        <Image
          resizeMode="cover"
          source={player.avatarUrl ? { uri: player.avatarUrl } : fallbackPlayerAthleteImage}
          style={{ height: '100%', width: '100%' }}
        />
      </View>
      {player.label ? (
        <View
          className="absolute bottom-0 items-center justify-center rounded-full border translate-y-1/2"
          style={{
            backgroundColor: theme.surfaceBase,
            borderColor: theme.accentPrimary,
            height: badgeSize,
            width: badgeSize,
          }}
        >
          <Text
            className="text-center font-slab font-bold"
            numberOfLines={1}
            style={{ color: theme.accentPrimary, fontSize: badgeFontSize, lineHeight: badgeTextLineHeight }}
          >
            {player.label}
          </Text>
        </View>
      ) : null}
      {player.isGoalkeeper ? (
        <View
          className="absolute -right-1 -top-1 items-center justify-center rounded-full border"
          style={{
            backgroundColor: theme.surfaceBase,
            borderColor: theme.accentPrimary,
            height: Math.max(18, badgeSize * 0.9),
            width: Math.max(18, badgeSize * 0.9),
        }}
          {...hookProps(goalkeeperBadgeHookId)}
        >
          <Ionicons color={theme.accentPrimary} name="hand-left-outline" size={Math.max(12, badgeSize * 0.58)} />
        </View>
      ) : null}
    </View>
  );
}

function shouldStartPlayerDrag(
  onDragEnd: CourtPlayerTokenProps['onDragEnd'],
  gestureState: PanResponderGestureState,
) {
  if (!onDragEnd) {
    return false;
  }

  return Math.abs(gestureState.dx) > 4 || Math.abs(gestureState.dy) > 4;
}
