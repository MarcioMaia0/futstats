import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { useResponsiveCourtLayout } from '../../../components/court/useResponsiveCourtLayout';
import { MatchEventIcon, type MatchEventIconName } from '../../../components/icons/matchEvents';
import { DiagonalSectionTitleBar } from '../../../components/layout/DiagonalSectionTitleBar';
import { AngledImage } from '../../../components/media/AngledImage';
import type { DevMatchLiveMomentumAreaPoint, DevMatchLiveMomentumPoint } from '../../../config/devMatchLiveEvents';
import { resolveTeamExperienceTheme } from '../../../theme/teamExperienceTheme';
import { MatchMomentumTimelinePreview } from '../components/matchLive/MatchMomentumTimelinePreview';
import { hookProps } from '../components/profile/teamProfileUtils';
import { AppView } from '../../../components/layout/AppPrimitives';
import {
  buildMatchPeriodSummaryRows,
  formatMatchClockLabel,
  type MatchPeriodSummary,
  type MatchPeriodSummaryGoalGroup,
  type MatchSummaryMetricRow,
} from '../utils/matchPeriodSummary';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

type TeamMatchHalftimeSummaryScreenProps = {
  match: {
    awayScore: number;
    homeScore: number;
  };
  momentumAreaPoints: DevMatchLiveMomentumAreaPoint[];
  momentumPoints: DevMatchLiveMomentumPoint[];
  onContinue: () => void;
  opponentCrestUrl: string | null;
  opponentName: string;
  summary: MatchPeriodSummary;
  teamCrestUrl?: string | null;
  teamName: string;
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
};

export function TeamMatchHalftimeSummaryScreen({
  match,
  momentumAreaPoints,
  momentumPoints,
  onContinue,
  opponentCrestUrl,
  opponentName,
  summary,
  teamCrestUrl,
  teamName,
  theme,
}: TeamMatchHalftimeSummaryScreenProps) {
  const layout = useResponsiveCourtLayout();
  const rows = buildMatchPeriodSummaryRows(summary);
  const momentumGraphHeight = layout.isTabletLike ? 430 : 230;

  return (
    <View className="w-full flex-1 self-center" {...hookProps('team-match-live-halftime-summary')}>
      <ScrollView
        contentContainerStyle={{ gap: 12, paddingBottom: 16, width: '100%' }}
        showsVerticalScrollIndicator={false}
        style={{ width: '100%' }}
      >
        <View className="justify-center items-center w-full">
          <View className="w-full min-w-0 pt-3">
            <View className="w-full px-2 py-3">
              <View className="flex-row items-start justify-center gap-4">
                <MatchSummaryTeam crestUrl={teamCrestUrl} name={teamName} theme={theme} tiltDirection="left" />
                <View className="min-w-[118px] flex-row items-baseline justify-center items-center mt-3">
                  <Text className="font-slab text-[80px] font-bold uppercase leading-[70px]" style={{ color: theme.accentPrimary }}>
                    {match.homeScore}
                  </Text>
                  <Text className="mx-2 font-slab text-4xl font-bold uppercase" style={{ color: theme.textPrimary }}>
                    x
                  </Text>
                  <Text className="font-slab text-[80px] font-bold uppercase leading-[70px]" style={{ color: theme.accentPrimary }}>
                    {match.awayScore}
                  </Text>
                </View>
                <MatchSummaryTeam crestUrl={opponentCrestUrl} name={opponentName} theme={theme} tiltDirection="right" />
              </View>
            </View>

            <View className="items-center mb-4">
              <DiagonalSectionTitleBar
                label="intervalo"
                bandColor={theme.accentPrimary}
                backgroundColor={theme.surfaceCard}
                centerWidth={125}
                height={35}
                hookId="team-pre-match-selection-container-title"
                leftBandHookId="team-pre-match-selection-title-left-band"
                rightBandHookId="team-pre-match-selection-title-right-band"
                textClassName="text-center font-slab text-xl font-bold uppercase"
                textColor={theme.accentOnPrimary}
              />
              {/*<Text className="font-slab text-4xl font-bold uppercase" style={{ color: theme.accentOnPrimary }}>
                Intervalo
              </Text>*/}
            </View>

            <View className="w-full gap-4 px-4">
              <AppView grid={{ base: 1, md: 2 }} gap={12}>
                <AppView span={{ base: 1, md: 1 }}>
                  {summary.goalGroups.length ? (
                    <MatchSummaryGoalGroups goalGroups={summary.goalGroups} theme={theme} />
                  ) : null}
                </AppView>
                <AppView span={{ base: 1, md: 1 }}>
                  {rows.length ? (
                    <View className="rounded-xl border p-4" style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}>
                      <View className="gap-2">
                        <Text className="font-slab text-3xl font-bold uppercase" style={{ color: theme.accentPrimary }}>
                          Resumo
                        </Text>

                        {rows.map((row) => (
                          <MatchSummaryStatRow key={row.label} row={row} theme={theme} />
                        ))}
                      </View>
                    </View>
                  ) : null}
                </AppView>
              </AppView>

              <MatchMomentumTimelinePreview
                areaPoints={momentumAreaPoints}
                graphPeriodPhase="FIRST_HALF"
                hasSecondHalfContext={false}
                height={momentumGraphHeight}
                onGraphPeriodChange={() => undefined}
                points={momentumPoints}
                opponentName={opponentName}
                teamName={teamName}
                theme={theme}
              />
            </View>
          </View>
        </View>
      </ScrollView>
      <View className="w-full items-center justify-center px-4 py-4">
        <Pressable
          accessibilityRole="button"
          className="min-h-[54px] w-full items-center justify-center rounded-lg max-w-[420px]"
          onPress={onContinue}
          style={{ backgroundColor: theme.accentPrimary }}
          {...hookProps('team-match-live-halftime-continue')}
        >
          <Text className="font-slab text-base font-bold uppercase" style={{ color: theme.accentOnPrimary }}>
            Continuar
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function MatchSummaryTeam({
  crestUrl,
  name,
  theme,
  tiltDirection,
}: {
  crestUrl?: string | null;
  name: string;
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
  tiltDirection: 'left' | 'right';
}) {
  return (
    <View className="w-[96px] items-center gap-2">
      <AngledImage
        backgroundColor="#FFFFFF"
        fallback={<Ionicons color={theme.accentPrimary} name="shield-outline" size={28} />}
        height={82}
        imageStyle={{ height: '105%', width: '105%' }}
        imageUri={crestUrl}
        leftBorderColor={theme.accentPrimary}
        leftBorderWidth={2}
        resizeMode="contain"
        rightBorderColor={theme.accentPrimary}
        rightBorderWidth={2}
        skewDeg={9}
        tiltDirection={tiltDirection}
        width={74}
      />
      <Text adjustsFontSizeToFit className="text-center font-slab text-xl font-bold uppercase" minimumFontScale={0.7} numberOfLines={1} style={{ color: theme.accentPrimary }}>
        {formatScoreHeaderTeamName(name)}
      </Text>
    </View>
  );
}

function MatchSummaryGoalGroups({
  goalGroups,
  theme,
}: {
  goalGroups: MatchPeriodSummaryGoalGroup[];
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
}) {
  return (
    <View className="gap-2 px-2" {...hookProps('team-match-live-halftime-goals')}>
      {goalGroups.map((group) => {
        const isHome = group.side === 'home';
        const color = isHome ? theme.accentPrimary : theme.textMuted;

        return (
          <View
            className={`w-full flex-row ${isHome ? 'justify-start' : 'justify-end'}`}
            key={group.id}
            {...hookProps(`team-match-live-halftime-goal-group-${group.id}`)}
          >
            <View className={`max-w-[72%] flex-row items-center gap-2 ${isHome ? '' : 'flex-row-reverse'}`}>
              <View className="h-9 w-9 overflow-hidden rounded-full border" style={{ borderColor: color, backgroundColor: theme.surfaceCard }}>
                <AngledImage
                  backgroundColor={theme.surfaceCard}
                  height={40}
                  imageUri={group.avatarUrl}
                  resizeMode="cover"
                  skewDeg={0}
                  tiltDirection="right"
                  width={40}
                />
              </View>
              <View className={isHome ? 'items-start' : 'items-end'}>
                <Text adjustsFontSizeToFit className="font-slab text-xl font-bold uppercase" minimumFontScale={0.75} numberOfLines={1} style={{ color }}>
                  {group.playerName}
                </Text>
                {group.clockSeconds.map((clockSecond) => (
                  <Text className="text-sm leading-4" key={`${group.id}-${clockSecond}`} style={{ color: theme.textPrimary }}>
                    {formatMatchClockLabel(clockSecond)}
                  </Text>
                ))}
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function MatchSummaryStatRow({
  row,
  theme,
}: {
  row: MatchSummaryMetricRow;
  theme: ReturnType<typeof resolveTeamExperienceTheme>;
}) {
  return (
    <View className="min-h-[36px] flex-row items-center rounded-lg px-2" style={{ backgroundColor: `${theme.surfaceBase}AA` }}>
      <Text className="w-16 text-left font-slab text-2xl font-bold uppercase" style={{ color: theme.accentPrimary }}>
        {row.homeValue}
      </Text>
      <View className="min-w-0 flex-1 flex-row items-center justify-center gap-2">
        {row.isMatchEventIcon ? (
          <MatchEventIcon backgroundColor={theme.surfaceBase} color={theme.textMuted} name={row.icon as MatchEventIconName} size={18} />
        ) : (
          <Ionicons color={theme.textMuted} name={row.icon as IoniconName} size={18} />
        )}
        <Text adjustsFontSizeToFit className="font-slab text-base font-bold uppercase" minimumFontScale={0.75} numberOfLines={1} style={{ color: theme.textPrimary }}>
          {row.label}
        </Text>
      </View>
      <Text className="w-16 text-right font-slab text-2xl font-bold uppercase" style={{ color: theme.textMuted }}>
        {row.opponentValue}
      </Text>
    </View>
  );
}

function formatScoreHeaderTeamName(name: string) {
  return name
    .replace(/\s+F\.?\s*C\.?$/i, '')
    .replace(/\s+Futebol\s+Clube$/i, '')
    .trim();
}
