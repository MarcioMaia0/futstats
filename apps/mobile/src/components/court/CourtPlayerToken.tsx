import { Ionicons } from '@expo/vector-icons';
import { Image, PanResponder, Text, View, type GestureResponderEvent, type ViewStyle } from 'react-native';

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
  badgeSize?: number;
  hookId?: string;
  onDragEnd?: (playerId: string, screenPoint: { x: number; y: number }) => void;
  onDragMove?: (playerId: string, screenPoint: { x: number; y: number }) => void;
  onDragStart?: (playerId: string, screenPoint: { x: number; y: number }) => void;
  player: CourtPlayerTokenData;
  theme: TeamExperienceTheme;
  tokenSize?: number;
};

function hookProps(id?: string) {
  return id
    ? {
        nativeID: id,
        testID: id,
      }
    : {};
}

export function CourtPlayerToken({
  badgeSize = 20,
  hookId,
  onDragEnd,
  onDragMove,
  onDragStart,
  player,
  theme,
  tokenSize = 58,
}: CourtPlayerTokenProps) {
  const panResponder = PanResponder.create({
    onMoveShouldSetPanResponder: () => Boolean(onDragEnd),
    onMoveShouldSetPanResponderCapture: () => Boolean(onDragEnd),
    onPanResponderGrant: (event: GestureResponderEvent) => {
      onDragStart?.(player.id, { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY });
    },
    onPanResponderMove: (event: GestureResponderEvent) => {
      onDragMove?.(player.id, { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY });
    },
    onPanResponderRelease: (event: GestureResponderEvent) => {
      onDragEnd?.(player.id, { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY });
    },
    onPanResponderTerminate: (event: GestureResponderEvent) => {
      onDragEnd?.(player.id, { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY });
    },
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
    onStartShouldSetPanResponder: () => Boolean(onDragEnd),
    onStartShouldSetPanResponderCapture: () => Boolean(onDragEnd),
  });

  return (
    <View
      className="items-center justify-center"
      style={webDragLockStyle}
      {...panResponder.panHandlers}
      {...hookProps(hookId ?? `court-player-token-${player.id}`)}
    >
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
          {/*<Text className="text-center font-slab text-base font-bold leading-5" style={{ color: theme.accentOnPrimary }}>*/}
          <Text className="text-center font-slab text-base font-bold leading-5" style={{ color: theme.accentPrimary }}>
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
          {...hookProps(hookId ? `${hookId}-goalkeeper-badge` : undefined)}
        >
          <Ionicons color={theme.accentPrimary} name="hand-left-outline" size={Math.max(12, badgeSize * 0.58)} />
        </View>
      ) : null}
    </View>
  );
}
