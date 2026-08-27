import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Text, View } from 'react-native';

import { AngledImage } from '../../../../components/media/AngledImage';
import type { TeamExperienceTheme } from '../../../../theme/teamExperienceTheme';
import {
  getAgeCategoryShortLabel,
  getGenderCategoryShortLabel,
  getModalityLabel,
} from '../../config/teamOptions';
import type { AttendanceSummary } from '../../services/teamScheduleService';
import type {
  SportModality,
  TeamSquad,
  TeamSquadAgeCategory,
  TeamSquadGenderCategory,
} from '../../services/teamService';

type ScheduledMatchSummaryDisplay = {
  attendance?: boolean;
  contextChips?: boolean;
  info?: boolean;
  matchup?: boolean;
};

type ScheduledMatchSummaryContext = {
  configuredFrameCountForContext?: 1 | 2 | null;
  configuredModalities?: SportModality[];
  configuredSquads?: Array<Pick<TeamSquad, 'age_category' | 'gender_category' | 'modality'>>;
  forceShowAgeCategoryChip?: boolean;
  forceShowFrameCountChip?: boolean;
  forceShowGenderCategoryChip?: boolean;
  forceShowModalityChip?: boolean;
};

export type ScheduledMatchSummaryItem = {
  ageCategory: TeamSquadAgeCategory;
  attendance?: AttendanceSummary | null;
  dateLabel: string;
  day: string;
  frameCount: 1 | 2;
  genderCategory: TeamSquadGenderCategory;
  modality: SportModality;
  month: string;
  opponentCrestUrl?: string | null;
  opponentName: string;
  statusTitle: string;
  teamCrestUrl?: string | null;
  teamName: string;
  timeLabel: string;
  venue: string;
};

type ScheduledMatchSummaryProps = {
  context?: ScheduledMatchSummaryContext;
  display?: ScheduledMatchSummaryDisplay;
  hookPrefix?: string;
  item: ScheduledMatchSummaryItem;
  matchupImageSize?: number;
  theme: TeamExperienceTheme;
  variant?: 'compact' | 'regular';
};

function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

export function ScheduledMatchSummary({
  context,
  display,
  hookPrefix = 'scheduled-match-summary',
  item,
  matchupImageSize,
  theme,
  variant = 'regular',
}: ScheduledMatchSummaryProps) {
  const shouldShowMatchup = display?.matchup ?? true;
  const shouldShowInfo = display?.info ?? true;
  const shouldShowContextChips = display?.contextChips ?? true;
  const shouldShowAttendance = display?.attendance ?? Boolean(item.attendance);
  const contextChips = shouldShowContextChips ? buildContextChips(item, context) : [];

  return (
    <View className="gap-6" {...hookProps(`${hookPrefix}-container`)}>
      {shouldShowMatchup ? (
        <MatchupContainer hookPrefix={hookPrefix} imageSize={matchupImageSize} item={item} theme={theme} variant={variant} />
      ) : null}

      {shouldShowInfo ? (
        <MatchInfoContainer hookPrefix={hookPrefix} item={item} theme={theme} />
      ) : null}

      {contextChips.length ? (
        <View className="flex-row flex-wrap gap-2" {...hookProps(`${hookPrefix}-container-context-chips`)}>
          {contextChips.map((chip) => (
            <InfoChip iconName={chip.iconName} key={chip.key} label={chip.label} theme={theme} />
          ))}
        </View>
      ) : null}

      {shouldShowAttendance && item.attendance ? (
        <AttendanceSummaryContainer attendance={item.attendance} hookPrefix={hookPrefix} theme={theme} />
      ) : null}
    </View>
  );
}

function MatchupContainer({
  hookPrefix,
  imageSize: configuredImageSize,
  item,
  theme,
  variant,
}: {
  hookPrefix: string;
  imageSize?: number;
  item: ScheduledMatchSummaryItem;
  theme: TeamExperienceTheme;
  variant: 'compact' | 'regular';
}) {
  const imageSize = configuredImageSize ?? (variant === 'compact' ? 84 : 108);
  const fallbackSize = variant === 'compact' ? 42 : 56;

  return (
    <View className="flex-row justify-between gap-2 w-full" {...hookProps(`${hookPrefix}-container-matchup`)}>
      <View className="min-w-0 flex-1 items-end gap-2">
        <AngledImage
          backgroundColor={theme.surfaceBase}
          fallback={<Ionicons color={theme.accentPrimary} name="shield-outline" size={fallbackSize} />}
          height={imageSize}
          imageUri={item.teamCrestUrl}
          leftBorderColor={theme.accentPrimary}
          leftBorderWidth={3}
          resizeMode="contain"
          rightBorderColor={theme.accentPrimary}
          rightBorderWidth={3}
          skewDeg={9}
          testID={`${hookPrefix}-image-home-crest`}
          tiltDirection="left"
          width={imageSize}
        />
        <Text
          className="min-w-0 w-full text-right text-xl font-bold leading-5"
          ellipsizeMode="tail"
          numberOfLines={2}
          style={{ color: theme.textPrimary }}
          {...hookProps(`${hookPrefix}-text-home-name`)}
        >
          {item.teamName}
        </Text>
      </View>

      <Text className="font-slab text-3xl uppercase leading-8 min-w-[34px] text-center mt-5" style={{ color: theme.accentPrimary }}>
        X
      </Text>

      <View className="min-w-0 flex-1 items-start gap-2">
        <AngledImage
          backgroundColor={theme.surfaceBase}
          fallback={<Ionicons color={theme.accentPrimary} name="shield-outline" size={fallbackSize} />}
          height={imageSize}
          imageUri={item.opponentCrestUrl}
          leftBorderColor={theme.accentPrimary}
          leftBorderWidth={3}
          resizeMode="contain"
          rightBorderColor={theme.accentPrimary}
          rightBorderWidth={3}
          skewDeg={9}
          testID={`${hookPrefix}-image-opponent-crest`}
          tiltDirection="right"
          width={imageSize}
        />
        <Text
          className="min-w-0 w-full text-xl font-bold leading-5"
          ellipsizeMode="tail"
          numberOfLines={2}
          style={{ color: theme.textPrimary }}
          {...hookProps(`${hookPrefix}-text-opponent-name`)}
        >
          {item.opponentName}
        </Text>
      </View>
    </View>
  );
}

function MatchInfoContainer({
  hookPrefix,
  item,
  theme,
}: {
  hookPrefix: string;
  item: ScheduledMatchSummaryItem;
  theme: TeamExperienceTheme;
}) {
  return (
    <View className="flex-row items-center justify-between gap-3" {...hookProps(`${hookPrefix}-container-info`)}>
      <View>
        <CalendarBadge day={item.day} month={item.month} theme={theme} />
      </View>
      <View className="min-w-0 flex-1 gap-1">
        <Text className="text-xl font-bold leading-5" style={{ color: theme.textPrimary }}>
          {item.statusTitle}
        </Text>
        <View className="flex-row gap-1 items-start">
          <Ionicons color={theme.accentPrimary} name="calendar-outline" size={14} className="mt-1"/>
          <Text className="min-w-0 flex-1 text-base leading-5" numberOfLines={2} style={{ color: theme.textMuted }}>
            {item.dateLabel} as {item.timeLabel}
          </Text>
        </View>
        <View className="flex-row gap-1 items-start">
          <Ionicons color={theme.accentPrimary} name="location-outline" size={14} className="mt-1"/>
          <Text className="min-w-0 flex-1 text-base leading-5" numberOfLines={2} style={{ color: theme.textMuted }}>
            {item.venue}
          </Text>
        </View>
      </View>
    </View>
  );
}

function CalendarBadge({ day, month, theme }: { day: string; month: string; theme: TeamExperienceTheme }) {
  return (
    <View className="w-[78px] items-center justify-center rounded-md overflow-hidden" style={{ backgroundColor: theme.surfaceBase }}>
      <Text className="text-base font-bold uppercase bg-black/30 w-full text-center py-1" style={{ color: theme.textMuted }}>
        {month}
      </Text>
      <Text className="font-slab text-5xl uppercase leading-5" style={{ color: theme.textPrimary }}>
        {day}
      </Text>
    </View>
  );
}

type ContextChip = {
  iconName: ComponentProps<typeof Ionicons>['name'];
  key: string;
  label: string;
};

function buildContextChips(
  item: ScheduledMatchSummaryItem,
  context?: ScheduledMatchSummaryContext,
): ContextChip[] {
  const chips: ContextChip[] = [];

  if (shouldShowModalityChip(item, context)) {
    chips.push({
      iconName: 'football-outline',
      key: 'modality',
      label: getModalityLabel(item.modality),
    });
  }

  if (shouldShowFrameCountChip(item, context)) {
    chips.push({
      iconName: 'albums-outline',
      key: 'frame-count',
      label: `${item.frameCount} quadro${item.frameCount > 1 ? 's' : ''}`,
    });
  }

  if (shouldShowAgeCategoryChip(item, context)) {
    chips.push({
      iconName: 'layers-outline',
      key: 'age-category',
      label: getAgeCategoryShortLabel(item.ageCategory),
    });
  }

  if (shouldShowGenderCategoryChip(item, context)) {
    chips.push({
      iconName: 'people-outline',
      key: 'gender-category',
      label: getGenderCategoryShortLabel(item.genderCategory),
    });
  }

  return chips;
}

function shouldShowModalityChip(item: ScheduledMatchSummaryItem, context?: ScheduledMatchSummaryContext) {
  if (context?.forceShowModalityChip) {
    return true;
  }

  const configuredModalities = uniqueValues(
    context?.configuredModalities?.length
      ? context.configuredModalities
      : context?.configuredSquads?.map((squad) => squad.modality) ?? [],
  );

  if (!configuredModalities.length) {
    return false;
  }

  return configuredModalities.length > 1 || !configuredModalities.includes(item.modality);
}

function shouldShowFrameCountChip(item: ScheduledMatchSummaryItem, context?: ScheduledMatchSummaryContext) {
  if (context?.forceShowFrameCountChip) {
    return true;
  }

  return context?.configuredFrameCountForContext != null && context.configuredFrameCountForContext !== item.frameCount;
}

function shouldShowAgeCategoryChip(item: ScheduledMatchSummaryItem, context?: ScheduledMatchSummaryContext) {
  if (context?.forceShowAgeCategoryChip) {
    return true;
  }

  const configuredSquads = context?.configuredSquads ?? [];
  const ageCategories = uniqueValues(
    configuredSquads
      .filter((squad) => squad.modality === item.modality)
      .map((squad) => squad.age_category),
  );

  return ageCategories.length > 1 || (ageCategories.length > 0 && !ageCategories.includes(item.ageCategory));
}

function shouldShowGenderCategoryChip(item: ScheduledMatchSummaryItem, context?: ScheduledMatchSummaryContext) {
  if (context?.forceShowGenderCategoryChip) {
    return true;
  }

  const configuredSquads = context?.configuredSquads ?? [];
  const genderCategories = uniqueValues(
    configuredSquads
      .filter((squad) => squad.modality === item.modality && squad.age_category === item.ageCategory)
      .map((squad) => squad.gender_category),
  );

  return genderCategories.length > 1 || (genderCategories.length > 0 && !genderCategories.includes(item.genderCategory));
}

function InfoChip({
  iconName,
  label,
  theme,
}: {
  iconName: ComponentProps<typeof Ionicons>['name'];
  label: string;
  theme: TeamExperienceTheme;
}) {
  return (
    <View className="flex-row items-center gap-1 rounded-full px-3 py-1" style={{ backgroundColor: theme.surfaceBase }}>
      <Ionicons color={theme.accentPrimary} name={iconName} size={14} />
      <Text className="text-base leading-4" style={{ color: theme.textPrimary }}>
        {label}
      </Text>
    </View>
  );
}

function AttendanceSummaryContainer({
  attendance,
  hookPrefix,
  theme,
}: {
  attendance: AttendanceSummary;
  hookPrefix: string;
  theme: TeamExperienceTheme;
}) {
  const total = Math.max(attendance.going + attendance.goingNotPlaying + attendance.maybe + attendance.notGoing + attendance.pending, 1);
  const segments = [
    { color: theme.accentPrimary, value: attendance.going },
    { color: theme.textMuted, value: attendance.goingNotPlaying },
    { color: '#D7A63A', value: attendance.maybe },
    { color: '#D85C5C', value: attendance.notGoing },
    { color: theme.textMuted, value: attendance.pending },
  ];

  return (
    <View className="gap-2" {...hookProps(`${hookPrefix}-container-attendance`)}>
      <View className="h-2 flex-row overflow-hidden rounded-full" style={{ backgroundColor: theme.surfaceBase }}>
        {segments.map((segment, index) => (
          <View
            key={`${segment.color}-${index}`}
            style={{
              backgroundColor: segment.color,
              width: `${Math.max((segment.value / total) * 100, segment.value > 0 ? 5 : 0)}%`,
            }}
          />
        ))}
      </View>
      <View className="flex-row flex-wrap gap-2">
        <PresenceLabel color={theme.accentPrimary} iconName="checkmark-circle-outline" label={`${attendance.going} confirmados`} theme={theme} />
        {attendance.goingNotPlaying > 0 ? (
          <PresenceLabel color={theme.textMuted} iconName="eye-outline" label={`${attendance.goingNotPlaying} nao joga`} theme={theme} />
        ) : null}
        {attendance.maybe > 0 ? (
          <PresenceLabel color="#D7A63A" iconName="help-circle-outline" label={`${attendance.maybe} talvez`} theme={theme} />
        ) : null}
        {attendance.notGoing > 0 ? (
          <PresenceLabel color="#D85C5C" iconName="close-circle-outline" label={`${attendance.notGoing} desfalques`} theme={theme} />
        ) : null}
        {attendance.pending > 0 ? (
          <PresenceLabel color={theme.textMuted} iconName="time-outline" label={`${attendance.pending} pendentes`} theme={theme} />
        ) : null}
      </View>
    </View>
  );
}

function PresenceLabel({
  color,
  iconName,
  label,
  theme,
}: {
  color: string;
  iconName: ComponentProps<typeof Ionicons>['name'];
  label: string;
  theme: TeamExperienceTheme;
}) {
  return (
    <View className="flex-row items-center gap-1">
      <Ionicons color={color} name={iconName} size={24} />
      <Text className="text-base leading-4" style={{ color: theme.textMuted }}>
        {label}
      </Text>
    </View>
  );
}

function uniqueValues<TValue extends string>(values: TValue[]) {
  return [...new Set(values)];
}
