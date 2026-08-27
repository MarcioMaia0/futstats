import { View, type StyleProp, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { quadraHorizontalSvg, quadraVerticalSvg } from '../../assets/quadras/quadraSvgXml';
import type { TeamExperienceTheme } from '../../theme/teamExperienceTheme';
import { CourtPlayerToken, type CourtPlayerTokenData } from './CourtPlayerToken';
import { courtPointToVisualPercent, type CourtOrientation } from './courtPerspective';

/*
SVG class map for src/assets/quadras:
- court-surface: main playing surface.
- court-line: field/court markings.
- court-goal: goal/net elements.
- court-shadow: vignette and depth shadows.
- court-marker: small ticks and dots.

The component renders the original SVG artwork through SvgXml. Dynamic color
support should be added by mapping the source SVG classes above before render.
*/

export type PerspectiveCourtPlayer = CourtPlayerTokenData & {
  courtX: number;
  courtY: number;
  quadrant?: string;
};

const sanitizedQuadraHorizontalSvg = sanitizeCourtSvg(quadraHorizontalSvg);
const sanitizedQuadraVerticalSvg = sanitizeCourtSvg(quadraVerticalSvg);

const webCourtGestureLockStyle = {
  overscrollBehavior: 'contain',
  touchAction: 'none',
} as unknown as ViewStyle;

type PerspectiveCourtProps = {
  badgeSize?: number;
  hiddenPlayerId?: string | null;
  hookId?: string;
  onPlayerDragEnd?: (playerId: string, screenPoint: { x: number; y: number }) => void;
  onPlayerDragMove?: (playerId: string, screenPoint: { x: number; y: number }) => void;
  onPlayerDragStart?: (playerId: string, screenPoint: { x: number; y: number }) => void;
  orientation: CourtOrientation;
  playerTokenHookPrefix?: string;
  players: PerspectiveCourtPlayer[];
  style?: StyleProp<ViewStyle>;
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

export function PerspectiveCourt({
  badgeSize,
  hiddenPlayerId,
  hookId,
  onPlayerDragEnd,
  onPlayerDragMove,
  onPlayerDragStart,
  orientation,
  playerTokenHookPrefix = 'court-player-token',
  players,
  style,
  theme,
  tokenSize = 58,
}: PerspectiveCourtProps) {
  const isHorizontal = orientation === 'horizontal';
  const viewBoxWidth = isHorizontal ? 641 : 376.48;
  const viewBoxHeight = isHorizontal ? 276.6 : 422.1;
  const courtSvg = isHorizontal ? sanitizedQuadraHorizontalSvg : sanitizedQuadraVerticalSvg;

  return (
    <View
      className="relative w-full items-center justify-center overflow-visible"
      style={[{ aspectRatio: viewBoxWidth / viewBoxHeight }, webCourtGestureLockStyle, style]}
      {...hookProps(hookId)}
    >
      <SvgXml height="100%" width="100%" xml={courtSvg} {...hookProps(hookId ? `${hookId}-svg` : undefined)} />

      {players.map((player) => {
        const visualPoint = courtPointToVisualPercent({ x: player.courtX, y: player.courtY }, orientation);
        const isHidden = player.id === hiddenPlayerId;

        return (
          <View
            className="absolute items-center justify-center"
            key={player.id}
            style={{
              height: tokenSize,
              left: `${visualPoint.x}%`,
              marginLeft: -tokenSize / 2,
              marginTop: -tokenSize / 2,
              top: `${visualPoint.y}%`,
              ...webCourtGestureLockStyle,
              width: tokenSize,
            }}
          >
            <View style={{ opacity: isHidden ? 0 : 1 }}>
              <CourtPlayerToken
                badgeSize={badgeSize}
                hookId={`${playerTokenHookPrefix}-${player.id}`}
                onDragEnd={onPlayerDragEnd}
                onDragMove={onPlayerDragMove}
                onDragStart={onPlayerDragStart}
                player={player}
                theme={theme}
                tokenSize={tokenSize}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

function sanitizeCourtSvg(svg: string) {
  return svg.replace(/\sdata-hook="[^"]*"/g, '').replace(/\sdata-name="[^"]*"/g, '');
}
