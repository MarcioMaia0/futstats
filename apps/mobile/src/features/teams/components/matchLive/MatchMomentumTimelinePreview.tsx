import { useState } from 'react';
import { Pressable, ScrollView, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { MatchEventIcon, type MatchEventIconName } from '../../../../components/icons/matchEvents';
import {
  type DevMatchLiveMatchEvent,
  type DevMatchLiveMomentumAreaPoint,
  type DevMatchLiveMomentumEventType,
  type DevMatchLiveMomentumPoint,
} from '../../../../config/devMatchLiveEvents';
import { resolveTeamExperienceTheme } from '../../../../theme/teamExperienceTheme';
import { hookProps } from '../profile/teamProfileUtils';

const MOMENTUM_FILTERS: Array<{ icon: MatchEventIconName; label: string; value: DevMatchLiveMomentumEventType }> = [
  { icon: 'all', label: 'Todos', value: 'ALL' },
  { icon: 'shot', label: 'Chutes', value: 'SHOTS' },
  { icon: 'goal', label: 'Gols', value: 'GOALS' },
  { icon: 'foul', label: 'Faltas', value: 'FOULS' },
  { icon: 'save', label: 'Defesas', value: 'SAVES' },
  { icon: 'dribble', label: 'Dribles', value: 'DRIBBLES' },
];
const MOMENTUM_WINDOWS = [5, 10, 15] as const;
type MomentumWindowMinutes = typeof MOMENTUM_WINDOWS[number];

type MatchMomentumTimelinePreviewProps = {
  areaPoints: DevMatchLiveMomentumAreaPoint[];
  connectedToTabs?: boolean;
  graphPeriodPhase: DevMatchLiveMatchEvent['period_phase'];
  hasSecondHalfContext: boolean;
  height: number;
  onGraphPeriodChange: (periodPhase: DevMatchLiveMatchEvent['period_phase']) => void;
  opponentName: string;
  points: DevMatchLiveMomentumPoint[];
  teamName: string;
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
  variant?: 'default' | 'compact';
};

export function MatchMomentumTimelinePreview({
  areaPoints,
  connectedToTabs = false,
  graphPeriodPhase,
  height,
  hasSecondHalfContext,
  onGraphPeriodChange,
  opponentName,
  points,
  teamName,
  theme,
  variant = 'default',
}: MatchMomentumTimelinePreviewProps) {
  const [selectedFilter, setSelectedFilter] = useState<DevMatchLiveMomentumEventType>('ALL');
  const [selectedWindowMinutes, setSelectedWindowMinutes] = useState<MomentumWindowMinutes>(10);
  const [chartViewportWidth, setChartViewportWidth] = useState(0);
  const isCompact = variant === 'compact';
  const chartHeight = Math.max(isCompact ? 54 : 58, height - (isCompact ? 78 : 88));
  const axisHeight = isCompact ? 18 : 22;
  const eventAreaHeight = Math.max(36, chartHeight - axisHeight);
  const eventIconSize = Math.round(Math.max(20, Math.min(isCompact ? 30 : 40, eventAreaHeight * 0.18)));
  const eventGlyphSize = Math.round(Math.max(16, Math.min(32, eventIconSize * 0.82)));
  const eventIconGap = Math.max(2, Math.round(eventIconSize * 0.12));
  const eventBarWidth = Math.round(Math.max(5, Math.min(9, eventIconSize * 0.2)));
  const maxBarHeight = Math.max(10, eventAreaHeight / 2 - eventIconSize - eventIconGap);
  const visiblePoints = selectedFilter === 'ALL' ? points : points.filter((point) => point.eventType === selectedFilter);
  const totalMinutes = Math.max(
    selectedWindowMinutes,
    Math.ceil(Math.max(0, ...points.map((point) => point.minute), ...areaPoints.map((point) => point.minute))),
  );
  const effectiveViewportWidth = Math.max(1, chartViewportWidth);
  const chartContentWidth = Math.max(effectiveViewportWidth, (effectiveViewportWidth / selectedWindowMinutes) * totalMinutes);
  const minuteMarkers = buildMomentumMinuteMarkers(totalMinutes, selectedWindowMinutes);
  const homeAreaPaths = buildMomentumAreaPaths(areaPoints, totalMinutes, chartContentWidth, eventAreaHeight, 'team');
  const opponentAreaPaths = buildMomentumAreaPaths(areaPoints, totalMinutes, chartContentWidth, eventAreaHeight, 'opponent');

  function handleChartLayout(event: LayoutChangeEvent) {
    setChartViewportWidth(event.nativeEvent.layout.width);
  }

  return (
    <View
      className="overflow-hidden rounded-xl border px-3 py-2 justify-between"
      style={{
        backgroundColor: theme.surfaceCard,
        borderColor: theme.borderDefault,
        borderTopLeftRadius: connectedToTabs ? 0 : 12,
        borderTopRightRadius: connectedToTabs ? 0 : 12,
        height,
      }}
      {...hookProps('team-match-live-momentum')}
    >
      <View className="shrink-0" {...hookProps('team-match-live-momentum-header')}>
        <View className="flex-row items-center">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0, minWidth: 0, width: '100%' }}
            contentContainerStyle={{ alignItems: 'center', gap: 6 }}
            {...hookProps('team-match-live-momentum-filters')}
          >
            {MOMENTUM_FILTERS.map((filter) => {
              const isActive = filter.value === selectedFilter;
              return (
                <Pressable
                  accessibilityRole="button"
                  className="h-7 flex-row items-center gap-1 rounded-md border px-2"
                  key={filter.value}
                  onPress={() => setSelectedFilter(filter.value)}
                  style={{
                    backgroundColor: isActive ? theme.accentPrimary : theme.surfaceBase,
                    borderColor: theme.borderDefault,
                  }}
                  {...hookProps(`team-match-live-momentum-filter-${filter.value.toLowerCase()}`)}
                >
                  <MatchEventIcon
                    backgroundColor={isActive ? theme.accentPrimary : theme.surfaceBase}
                    color={isActive ? theme.accentOnPrimary : theme.textMuted}
                    name={filter.icon}
                    size={isCompact ? 14 : 16}
                  />
                  <Text className={`${isCompact ? 'text-xs' : 'text-xs'}`} style={{ color: isActive ? theme.accentOnPrimary : theme.textMuted }}>
                    {filter.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>

      <View className="overflow-hidden" onLayout={handleChartLayout} style={{ height: chartHeight }} {...hookProps('team-match-live-momentum-chart')}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="relative" style={{ height: chartHeight, width: chartContentWidth }} {...hookProps('team-match-live-momentum-chart-content')}>
            <View className="relative overflow-hidden" style={{ height: eventAreaHeight }} {...hookProps('team-match-live-momentum-event-area')}>
              <Svg height={eventAreaHeight} style={{ left: 0, position: 'absolute', top: 0 }} width={chartContentWidth}>
                {homeAreaPaths.map((path, index) => (
                  <Path d={path} fill={`${theme.accentPrimary}33`} key={`home-area-${index}`} />
                ))}
                {opponentAreaPaths.map((path, index) => (
                  <Path d={path} fill={`${theme.textMuted}40`} key={`opponent-area-${index}`} />
                ))}
              </Svg>
              <View className="absolute inset-x-0 top-1/2 h-[2px]" style={{ backgroundColor: `${theme.textMuted}80` }} />
              {minuteMarkers.map((minute) => (
                <View
                  className="absolute top-0 h-full border-l border-dashed"
                  key={minute}
                  style={{ borderColor: `${theme.textMuted}45`, left: `${(minute / totalMinutes) * 100}%` }}
                />
              ))}
              {visiblePoints.map((point) => {
                const isTeam = point.side === 'team';
                const barHeight = Math.max(10, point.value * maxBarHeight);
                const iconPosition = Math.max(0, barHeight - eventIconGap);
                const pointColor = isTeam ? theme.accentPrimary : point.eventType === 'FOULS' ? '#B74335' : theme.textMuted;
                const iconName = getMomentumPointIcon(point.eventType);
                return (
                  <View
                    className="absolute items-center"
                    key={point.id}
                    style={{
                      bottom: isTeam ? eventAreaHeight / 2 : undefined,
                      height: barHeight,
                      left: `${Math.min(99, (point.minute / totalMinutes) * 100)}%`,
                      marginLeft: -eventIconSize / 2,
                      top: isTeam ? undefined : eventAreaHeight / 2,
                      width: eventIconSize,
                    }}
                    {...hookProps(`team-match-live-momentum-point-${point.id}`)}
                  >
                    <View
                      className="h-full rounded-t"
                      style={{ backgroundColor: pointColor, width: eventBarWidth }}
                    />
                    <View
                      className="absolute items-center justify-center rounded-full border"
                      style={{
                        backgroundColor: theme.surfaceCard,
                        borderColor: pointColor,
                        bottom: isTeam ? iconPosition : undefined,
                        height: eventIconSize,
                        top: isTeam ? undefined : iconPosition,
                        width: eventIconSize,
                      }}
                    >
                      <MatchEventIcon backgroundColor={theme.surfaceCard} color={pointColor} name={iconName} size={eventGlyphSize} />
                    </View>
                  </View>
                );
              })}
            </View>
            <View className="relative" style={{ height: axisHeight }} {...hookProps('team-match-live-momentum-time-axis')}>
              {minuteMarkers.map((minute) => (
                <Text
                  className={`absolute top-0 font-slab ${isCompact ? 'text-sm' : 'text-base'}`}
                  key={`label-${minute}`}
                  style={{ color: theme.textMuted, left: `${(minute / totalMinutes) * 100}%` }}
                >
                  {formatMomentumMinuteLabel(minute)}
                </Text>
              ))}
            </View>
          </View>
        </ScrollView>
      </View>

      <View className="mt-1 flex-row items-center justify-between gap-2" {...hookProps('team-match-live-momentum-footer')}>
        <View className={`min-w-0 flex-row items-center ${isCompact ? 'gap-1.5' : 'gap-2'}`} {...hookProps('team-match-live-momentum-legend')}>
          <MomentumTeamBadge backgroundColor={theme.accentPrimary} label={teamName} textColor={theme.accentOnPrimary} />
          <MomentumTeamBadge backgroundColor={theme.textMuted} label={opponentName} textColor={theme.surfaceBase} />
        </View>
        {hasSecondHalfContext ? (
          <View className="shrink-0 flex-row gap-1" {...hookProps('team-match-live-momentum-period-filter')}>
            {(['FIRST_HALF', 'SECOND_HALF'] as const).map((periodPhase) => {
              const isActive = graphPeriodPhase === periodPhase;

              return (
                <Pressable
                  accessibilityRole="button"
                  className={`items-center rounded border ${isCompact ? 'min-w-[32px] px-1 py-0.5' : 'min-w-[36px] px-2 py-1'}`}
                  key={periodPhase}
                  onPress={() => onGraphPeriodChange(periodPhase)}
                  style={{
                    backgroundColor: isActive ? theme.accentPrimary : theme.surfaceBase,
                    borderColor: theme.borderDefault,
                  }}
                  {...hookProps(`team-match-live-momentum-period-${periodPhase.toLowerCase()}`)}
                >
                  <Text className={`font-slab font-bold ${isCompact ? 'text-sm' : 'text-base'}`} style={{ color: isActive ? theme.accentOnPrimary : theme.textMuted }}>
                    {periodPhase === 'FIRST_HALF' ? '1º' : '2º'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
        <View className="shrink-0 flex-row gap-1" {...hookProps('team-match-live-momentum-time-zoom')}>
          {MOMENTUM_WINDOWS.map((windowMinutes) => {
            const isActive = windowMinutes === selectedWindowMinutes;

            return (
              <Pressable
                accessibilityRole="button"
                className={`items-center rounded border ${isCompact ? 'min-w-[34px] px-1 py-0.5' : 'min-w-[38px] px-2 py-1'}`}
                key={windowMinutes}
                onPress={() => setSelectedWindowMinutes(windowMinutes)}
                style={{
                  backgroundColor: isActive ? theme.accentPrimary : theme.surfaceBase,
                  borderColor: theme.borderDefault,
                }}
              >
                <Text className={`${isCompact ? 'text-xs' : 'text-sm'}`} style={{ color: isActive ? theme.accentOnPrimary : theme.textMuted }}>
                  {windowMinutes}m
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

function MomentumTeamBadge({
  backgroundColor,
  label,
  textColor,
}: {
  backgroundColor: string;
  label: string;
  textColor: string;
}) {
  return (
    <View className="max-w-[92px] rounded px-2 py-0.5" style={{ backgroundColor }}>
      <Text adjustsFontSizeToFit className="font-slab text-sm font-bold uppercase" minimumFontScale={0.65} numberOfLines={1} style={{ color: textColor }}>
        {label}
      </Text>
    </View>
  );
}

function buildMomentumAreaPaths(
  areaPoints: DevMatchLiveMomentumAreaPoint[],
  totalMinutes: number,
  width: number,
  height: number,
  side: 'team' | 'opponent',
) {
  if (!areaPoints.length || totalMinutes <= 0 || width <= 0 || height <= 0) {
    return [];
  }

  const middleY = height / 2;
  const maxAreaHeight = Math.max(0, middleY - 4);
  const renderedPoints = areaPoints
    .slice()
    .sort((a, b) => a.minute - b.minute)
    .map((point) => {
      const x = Math.max(0, Math.min(width, (point.minute / totalMinutes) * width));
      const normalizedValue = side === 'team' ? Math.max(0, point.value) : Math.abs(Math.min(0, point.value));
      const y = side === 'team' ? middleY - normalizedValue * maxAreaHeight : middleY + normalizedValue * maxAreaHeight;

      return { normalizedValue, x, y };
    });

  if (!renderedPoints.some((point) => point.normalizedValue > 0.01)) {
    return [];
  }

  return [buildSmoothAreaPath(renderedPoints, middleY)];
}

function buildSmoothAreaPath(points: Array<{ x: number; y: number }>, baselineY: number) {
  if (!points.length) {
    return '';
  }

  const firstPoint = points[0];
  const lastPoint = points[points.length - 1];

  if (points.length === 1) {
    const halfWidth = 3;

    return [
      `M ${Math.max(0, firstPoint.x - halfWidth).toFixed(1)} ${baselineY.toFixed(1)}`,
      `L ${firstPoint.x.toFixed(1)} ${firstPoint.y.toFixed(1)}`,
      `L ${(firstPoint.x + halfWidth).toFixed(1)} ${baselineY.toFixed(1)}`,
      'Z',
    ].join(' ');
  }

  const commands = [
    `M ${firstPoint.x.toFixed(1)} ${baselineY.toFixed(1)}`,
    `L ${firstPoint.x.toFixed(1)} ${firstPoint.y.toFixed(1)}`,
  ];

  for (let index = 1; index < points.length; index += 1) {
    const beforePreviousPoint = points[Math.max(0, index - 2)];
    const previousPoint = points[index - 1];
    const point = points[index];
    const nextPoint = points[Math.min(points.length - 1, index + 1)];
    const controlPointOneX = previousPoint.x + (point.x - beforePreviousPoint.x) / 6;
    const controlPointOneY = previousPoint.y + (point.y - beforePreviousPoint.y) / 6;
    const controlPointTwoX = point.x - (nextPoint.x - previousPoint.x) / 6;
    const controlPointTwoY = point.y - (nextPoint.y - previousPoint.y) / 6;

    commands.push([
      'C',
      controlPointOneX.toFixed(1),
      controlPointOneY.toFixed(1),
      controlPointTwoX.toFixed(1),
      controlPointTwoY.toFixed(1),
      point.x.toFixed(1),
      point.y.toFixed(1),
    ].join(' '));
  }

  commands.push(`L ${lastPoint.x.toFixed(1)} ${baselineY.toFixed(1)}`);
  commands.push('Z');

  return commands.join(' ');
}

function buildMomentumMinuteMarkers(totalMinutes: number, windowMinutes: MomentumWindowMinutes) {
  const step = windowMinutes / 4;
  const markers: number[] = [];

  for (let minute = 0; minute <= totalMinutes; minute += step) {
    markers.push(Number(minute.toFixed(2)));
  }

  if (markers[markers.length - 1] !== totalMinutes) {
    markers.push(totalMinutes);
  }

  return markers;
}

function formatMomentumMinuteLabel(minute: number) {
  if (Number.isInteger(minute)) {
    return `${minute}’`;
  }

  const fullMinutes = Math.floor(minute);
  const seconds = Math.round((minute - fullMinutes) * 60);

  return `${fullMinutes}’${String(seconds).padStart(2, '0')}`;
}

function getMomentumPointIcon(eventType: DevMatchLiveMomentumEventType): MatchEventIconName {
  switch (eventType) {
    case 'GOALS':
      return 'goal';
    case 'SHOTS':
      return 'shot';
    case 'FOULS':
      return 'foul';
    case 'SAVES':
      return 'save';
    case 'DRIBBLES':
      return 'dribble';
    default:
      return 'all';
  }
}
