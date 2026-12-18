import { useMemo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { quadraHorizontalSvg, quadraVerticalSvg } from '../../assets/quadras/quadraSvgXml';
import type { TeamExperienceTheme } from '../../theme/teamExperienceTheme';
import { CourtPlayerToken, type CourtPlayerTokenData } from './CourtPlayerToken';
import { courtPointToVisualPercent, type CourtOrientation } from './courtPerspective';

export type CourtArtworkColors = Partial<{
  area: string;
  centerCircle: string;
  line: string;
  outerSurface: string;
  surface: string;
}>;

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
  badgeFontSize?: number;
  badgeSize?: number;
  hiddenPlayerId?: string | null;
  hookId?: string;
  onPlayerDragEnd?: (playerId: string, screenPoint: { x: number; y: number }) => void;
  onPlayerDragMove?: (playerId: string, screenPoint: { x: number; y: number }) => void;
  onPlayerDragStart?: (playerId: string, screenPoint: { x: number; y: number }) => void;
  onPlayerPress?: (playerId: string, anchorPoint: { x: number; y: number }) => void;
  orientation: CourtOrientation;
  playerTokenHookPrefix?: string;
  players: PerspectiveCourtPlayer[];
  courtColors?: CourtArtworkColors;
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
  badgeFontSize,
  badgeSize,
  hiddenPlayerId,
  hookId,
  onPlayerDragEnd,
  onPlayerDragMove,
  onPlayerDragStart,
  onPlayerPress,
  orientation,
  playerTokenHookPrefix = 'court-player-token',
  players,
  courtColors,
  style,
  theme,
  tokenSize = 58,
}: PerspectiveCourtProps) {
  const isHorizontal = orientation === 'horizontal';
  const viewBoxWidth = isHorizontal ? 641 : 376.48;
  const viewBoxHeight = isHorizontal ? 276.6 : 422.1;
  const sourceCourtSvg = isHorizontal ? sanitizedQuadraHorizontalSvg : sanitizedQuadraVerticalSvg;
  const courtSvg = useMemo(() => colorizeCourtSvg(sourceCourtSvg, courtColors), [courtColors, sourceCourtSvg]);

  return (
    <View
      className="relative w-full items-center justify-center overflow-visible"
      style={[
        { aspectRatio: viewBoxWidth / viewBoxHeight },
        courtColors?.outerSurface ? { backgroundColor: courtColors.outerSurface } : null,
        webCourtGestureLockStyle,
        style,
      ]}
      {...hookProps(hookId)}
    >
      <SvgXml height="100%" width="100%" xml={courtSvg} {...hookProps(hookId ? `${hookId}-svg` : undefined)} />

      {players.map((player) => {
        const visualPoint = courtPointToVisualPercent({ x: player.courtX, y: player.courtY }, orientation);
        const isHidden = player.id === hiddenPlayerId;
        const anchorPoint = { x: visualPoint.x, y: visualPoint.y };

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
                badgeFontSize={badgeFontSize}
                badgeSize={badgeSize}
                hookId={`${playerTokenHookPrefix}-${player.id}`}
                onDragEnd={onPlayerDragEnd}
                onDragMove={onPlayerDragMove}
                onDragStart={onPlayerDragStart}
                onPress={() => onPlayerPress?.(player.id, anchorPoint)}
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

function colorizeCourtSvg(svg: string, colors?: CourtArtworkColors) {
  if (!colors) {
    return svg;
  }

  return COURT_COLOR_ROLES.reduce((nextSvg, role) => {
    const color = colors[role.colorKey];

    if (!color) {
      return nextSvg;
    }

    const escapedRole = escapeRegex(role.svgRole);

    return nextSvg.replace(new RegExp(`<[^>]*data-court-role="${escapedRole}"[^>]*>`, 'g'), (tag) => {
      if (/\sfill="[^"]*"/.test(tag)) {
        return tag.replace(/\sfill="[^"]*"/, ` fill="${escapeSvgAttribute(color)}"`);
      }

      return tag;
    });
  }, svg);
}

const COURT_COLOR_ROLES: Array<{ colorKey: keyof CourtArtworkColors; svgRole: string }> = [
  { colorKey: 'surface', svgRole: 'surface' },
  { colorKey: 'area', svgRole: 'area' },
  { colorKey: 'centerCircle', svgRole: 'center-circle' },
  { colorKey: 'line', svgRole: 'line' },
  { colorKey: 'outerSurface', svgRole: 'outer-surface' },
];

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function escapeSvgAttribute(value: string) {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}
