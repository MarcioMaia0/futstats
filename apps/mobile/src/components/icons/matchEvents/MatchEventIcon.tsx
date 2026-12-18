import Svg, { Circle, Path } from 'react-native-svg';

import { MATCH_EVENT_ICON_PATHS, type MatchEventIconPathDatum } from './matchEventIconPaths';

export type MatchEventIconName =
  | 'all'
  | 'attack'
  | 'card-red'
  | 'card-yellow'
  | 'defense'
  | 'dribble'
  | 'foul'
  | 'goal'
  | 'pass'
  | 'possession'
  | 'save'
  | 'shot'
  | 'substitution';

type MatchEventIconProps = {
  backgroundColor?: string;
  color: string;
  name: MatchEventIconName;
  size?: number;
};

export function MatchEventIcon({ backgroundColor = '#171717', color, name, size = 20 }: MatchEventIconProps) {
  if (name === 'all') {
    return (
      <Svg height={size} viewBox="0 0 48 48" width={size}>
        <Circle cx="16" cy="16" fill={color} r="5" />
        <Circle cx="32" cy="16" fill={color} r="5" />
        <Circle cx="16" cy="32" fill={color} r="5" />
        <Circle cx="32" cy="32" fill={color} r="5" />
      </Svg>
    );
  }

  const iconData = MATCH_EVENT_ICON_PATHS[name];
  const cardFill = name === 'card-yellow' ? '#FFD23C' : name === 'card-red' ? '#DF3D32' : null;

  return (
    <Svg height={size} viewBox={iconData.viewBox} width={size}>
      {iconData.paths.map((rawPath, index) => {
        const path: MatchEventIconPathDatum = rawPath;

        return (
          <Path
            d={path.d}
            fill={resolvePathFill({
              backgroundColor,
              cardFill,
              color,
              isCutout: path.className === 'cls-1',
              role: path.role,
            })}
            key={`${name}-${index}`}
          />
        );
      })}
    </Svg>
  );
}

function resolvePathFill({
  backgroundColor,
  cardFill,
  color,
  isCutout,
  role,
}: {
  backgroundColor: string;
  cardFill: string | null;
  color: string;
  isCutout: boolean;
  role?: MatchEventIconPathDatum['role'];
}) {
  if (isCutout) {
    return backgroundColor;
  }

  if (cardFill && role === 'card-fill') {
    return cardFill;
  }

  return color;
}
