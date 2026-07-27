import { Pressable, Text, View } from 'react-native';

import type { TeamExperienceTheme } from '../../../../theme/teamExperienceTheme';
import {
  hookProps,
  type MatchResult,
  SUMMARY_FILTERS,
  type SummaryFilterKey,
  type SummaryStats,
} from './teamProfileUtils';

type TeamProfileSummaryCardProps = {
  availableFilters: Record<SummaryFilterKey, boolean>;
  experienceTheme: TeamExperienceTheme;
  isCompact: boolean;
  onSummaryFilterChange: (filter: SummaryFilterKey) => void;
  shouldBreakSummaryRows: boolean;
  summary: SummaryStats;
  summaryFilter: SummaryFilterKey;
};

export function TeamProfileSummaryCard({
  availableFilters,
  experienceTheme,
  isCompact,
  onSummaryFilterChange,
  shouldBreakSummaryRows,
  summary,
  summaryFilter,
}: TeamProfileSummaryCardProps) {
  return (
    <View
      className={isCompact ? 'gap-3 rounded-xl pb-4 overflow-hidden' : 'gap-3 rounded-xl pb-4 overflow-hidden'}
      style={{
        backgroundColor: experienceTheme.surfaceCard,
        borderColor: experienceTheme.borderDefault,
        borderWidth: 1,
      }}
      {...hookProps('team-profile-card-summary')}
    >
      <View className="flex-row flex-wrap bg-black/20" {...hookProps('team-profile-container-summary-filters')}>
        {SUMMARY_FILTERS.map((filter, index) => {
          const enabled = availableFilters[filter.key];
          const active = summaryFilter === filter.key;
          const isLast = index === SUMMARY_FILTERS.length - 1;

          return (
            <Pressable
              accessibilityRole="button"
              className={['min-h-8 items-center justify-center px-3 py-[6px]', !enabled ? 'opacity-30' : ''].join(' ')}
              disabled={!enabled}
              key={filter.key}
              onPress={() => {
                if (enabled) {
                  onSummaryFilterChange(filter.key);
                }
              }}
              style={{
                backgroundColor: active ? experienceTheme.accentPrimary : 'transparent',
                borderRightColor: isLast ? 'transparent' : experienceTheme.borderDefault,
                borderRightWidth: isLast ? 0 : 1,
              }}
              {...hookProps(`team-profile-filter-${filter.key}`)}
            >
              <Text
                className="text-sm"
                style={{ color: active ? experienceTheme.accentOnPrimary : experienceTheme.textPrimary }}
              >
                {filter.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {shouldBreakSummaryRows ? (
        <CompactSummaryRows experienceTheme={experienceTheme} isCompact={isCompact} summary={summary} />
      ) : (
        <DesktopSummaryRow experienceTheme={experienceTheme} summary={summary} />
      )}
    </View>
  );
}

function CompactSummaryRows({
  experienceTheme,
  isCompact,
  summary,
}: {
  experienceTheme: TeamExperienceTheme;
  isCompact: boolean;
  summary: SummaryStats;
}) {
  return (
    <>
      <View className="w-full flex-row justify-between gap-[5px] px-3" {...hookProps('team-profile-container-summary-top-row')}>
        <SummaryMetric compact label="Vitórias" theme={experienceTheme} value={summary.wins} {...hookProps('team-profile-metric-wins')} />
        <SummaryMetric compact label="Derrotas" theme={experienceTheme} value={summary.losses} {...hookProps('team-profile-metric-losses')} />
        <SummaryMetric compact label="Empates" theme={experienceTheme} value={summary.draws} {...hookProps('team-profile-metric-draws')} />
        <SummaryMetric compact label="Gols feitos" theme={experienceTheme} value={summary.goalsFor} {...hookProps('team-profile-metric-goals-for')} />
        <SummaryMetric
          compact
          label="Gols sofridos"
          theme={experienceTheme}
          value={summary.goalsAgainst}
          {...hookProps('team-profile-metric-goals-against')}
        />
      </View>

      <View className="w-full flex-row justify-between gap-4" {...hookProps('team-profile-container-summary-bottom-row')}>
        <SummaryHistory compact experienceTheme={experienceTheme} summary={summary} />

        <View className="min-w-0 w-[34%] gap-2" {...hookProps('team-profile-container-summary-performance')}>
          <Text 
            className={
              isCompact
              ? "w-full overflow-hidden text-[10px] uppercase leading-4"
              : "w-full overflow-hidden text-xs uppercase leading-4"
            }
            style={{ color: experienceTheme.textMuted }}>
            Aproveitamento %
          </Text>
          <Text
            className={
              isCompact
                ? 'font-slab text-5xl leading-3 text-center uppercase'
                : 'font-slab text-5xl leading-3 text-center uppercase'
            }
            style={{ color: experienceTheme.accentPrimary }}
          >
            {summary.performanceLabel}
          </Text>
        </View>
      </View>
    </>
  );
}

function DesktopSummaryRow({ experienceTheme, summary }: { experienceTheme: TeamExperienceTheme; summary: SummaryStats }) {
  return (
    <View className="w-full flex-row justify-between gap-3 px-3" {...hookProps('team-profile-container-summary-desktop-row')}>
      <SummaryMetric desktop label="Vitórias" theme={experienceTheme} value={summary.wins} {...hookProps('team-profile-metric-wins')} />
      <SummaryMetric desktop label="Derrotas" theme={experienceTheme} value={summary.losses} {...hookProps('team-profile-metric-losses')} />
      <SummaryMetric desktop label="Empates" theme={experienceTheme} value={summary.draws} {...hookProps('team-profile-metric-draws')} />
      <SummaryMetric desktop label="Gols feitos" theme={experienceTheme} value={summary.goalsFor} {...hookProps('team-profile-metric-goals-for')} />
      <SummaryMetric
        desktop
        label="Gols sofridos"
        theme={experienceTheme}
        value={summary.goalsAgainst}
        {...hookProps('team-profile-metric-goals-against')}
      />

      <SummaryHistory experienceTheme={experienceTheme} maxWidthClass="max-w-fit" summary={summary} />

      <View className="w-fit gap-2" {...hookProps('team-profile-container-summary-performance')}>
        <Text className="w-full overflow-hidden text-xs uppercase leading-4" style={{ color: experienceTheme.textMuted }}>
          Aproveitamento %
        </Text>
        <Text className="self-start font-slab text-5xl leading-3 uppercase" style={{ color: experienceTheme.accentPrimary }}>
          {summary.performanceLabel}
        </Text>
      </View>
    </View>
  );
}

function SummaryHistory({
  compact = false,
  experienceTheme,
  maxWidthClass = '',
  summary,
}: {
  compact?: boolean;
  experienceTheme: TeamExperienceTheme;
  maxWidthClass?: string;
  summary: SummaryStats;
}) {
  return (
    <View className={`min-w-0 flex-1 gap-[10px] px-3 ${maxWidthClass}`} {...hookProps('team-profile-container-summary-history')}>
      <Text 
        className={
          compact
          ? "w-full overflow-hidden text-[10px] uppercase leading-4"
          : "w-full overflow-hidden text-xs uppercase leading-4"
        }
        style={{ color: experienceTheme.textMuted }}
      >
        Histórico dos últimos jogos
      </Text>
      <View className="flex-row gap-[6px]" {...hookProps('team-profile-container-summary-results')}>
        {summary.lastResults.length ? (
          summary.lastResults.slice(0, 5).map((item, index) => <ResultBadge item={item} key={`${item.label}-${item.tone}-${index}`} />)
        ) : (
          <Text className="text-xs leading-3" style={{ color: experienceTheme.textPrimary }}>
            Sem jogos no filtro
          </Text>
        )}
      </View>
    </View>
  );
}

type SummaryMetricProps = {
  compact?: boolean;
  desktop?: boolean;
  label: string;
  value: number;
  theme: TeamExperienceTheme;
  nativeID?: string;
  testID?: string;
};

function SummaryMetric({ compact, desktop, label, value, theme, ...props }: SummaryMetricProps) {
  const widthClass = compact ? 'overflow-hidden' : desktop ? 'w-fit' : 'min-w-[72px] flex-1';

  return (
    <View className={widthClass} {...props}>
      <View className="w-fit gap-2 overflow-hidden">
        <Text 
          numberOfLines={1} 
          className={
            compact
            ? "w-full overflow-hidden text-[10px] uppercase leading-4"
            : "w-full overflow-hidden text-xs uppercase leading-4"
          } 
          style={{ color: theme.textMuted }}>
          {label}
        </Text>
        <Text
          className={
            compact
              ? 'font-slab text-5xl leading-3 text-center uppercase'
              : 'font-slab text-5xl leading-3 text-center uppercase'
          }
          style={{ color: theme.accentPrimary }}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}

function ResultBadge({
  item,
}: {
  item: {
    label: MatchResult;
    tone: 'positive' | 'neutral' | 'negative';
  };
}) {
  const backgroundColor =
    item.tone === 'positive'
      ? '#4FA44F'
      : item.tone === 'neutral'
        ? '#555555'
        : '#C3473F';

  return (
    <View className="h-[30px] w-[30px] items-center justify-center rounded-full" style={{ backgroundColor }}>
      <Text className="text-[13px] font-bold leading-[18px] text-white">{item.label}</Text>
    </View>
  );
}
