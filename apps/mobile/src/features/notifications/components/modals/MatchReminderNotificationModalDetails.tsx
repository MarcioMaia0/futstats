import { View } from 'react-native';

import type { TeamExperienceTheme } from '../../../../theme/teamExperienceTheme';
import { ScheduledMatchSummary } from '../../../teams/components/schedule/ScheduledMatchSummary';
import type { SportModality } from '../../../teams/services/teamService';
import type { MatchReminderNotificationItem } from '../NotificationCard';

type MatchReminderNotificationModalDetailsProps = {
  item: MatchReminderNotificationItem;
  theme: TeamExperienceTheme;
};

function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

export function MatchReminderNotificationModalDetails({
  item,
  theme,
}: MatchReminderNotificationModalDetailsProps) {
  const dateParts = formatMatchReminderDateParts(item.matchDate);
  const timeLabel = formatMatchReminderTimeLabel(item.matchTime);
  const opponentName = item.opponentName?.trim() || 'Adversario';
  const venueLabel = item.venueName?.trim() || item.venueAddress?.trim() || null;
  const modality = normalizeModality(item.modality);

  return (
    <View className="gap-4" {...hookProps('notifications-modal-match-reminder-details')}>
      <ScheduledMatchSummary
        context={{
          forceShowFrameCountChip: item.frameCount != null,
          forceShowModalityChip: item.modality != null,
        }}
        display={{ attendance: false }}
        hookPrefix="notifications-modal-match-reminder-summary"
        item={{
          ageCategory: 'ADULT',
          dateLabel: dateParts.fullLabel ?? '--',
          day: dateParts.day,
          frameCount: item.frameCount === 2 ? 2 : 1,
          genderCategory: 'NOT_APPLICABLE',
          modality,
          month: dateParts.month,
          opponentCrestUrl: item.opponentCrestUrl,
          opponentName,
          statusTitle: 'Amistoso confirmado',
          teamCrestUrl: item.teamCrestUrl,
          teamName: item.teamName,
          timeLabel: timeLabel ?? '--:--',
          venue: venueLabel ?? 'Local a confirmar',
        }}
        theme={theme}
      />
    </View>
  );
}

function formatMatchReminderDateParts(matchDate?: string | null) {
  const fallback = {
    day: '--',
    month: 'DATA',
    fullLabel: null as string | null,
  };

  if (!matchDate) {
    return fallback;
  }

  const [year, month, day] = matchDate.split('-').map((part) => Number(part));

  if (!year || !month || !day) {
    return {
      day: '--',
      month: 'DATA',
      fullLabel: matchDate,
    };
  }

  const monthLabels = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

  return {
    day: String(day).padStart(2, '0'),
    month: monthLabels[month - 1]?.toUpperCase() ?? 'DATA',
    fullLabel: `${String(day).padStart(2, '0')} ${monthLabels[month - 1] ?? String(month).padStart(2, '0')}`,
  };
}

function formatMatchReminderTimeLabel(matchTime?: string | null) {
  if (!matchTime) {
    return null;
  }

  const [hours, minutes] = matchTime.split(':');

  if (!hours || !minutes) {
    return matchTime;
  }

  return `${hours.padStart(2, '0')}:${minutes.padStart(2, '0')}`;
}

function normalizeModality(modality?: string | null): SportModality {
  if (modality === 'FUTSAL') {
    return 'FUTSAL';
  }

  if (modality === 'SOCIETY') {
    return 'SOCIETY';
  }

  if (modality === 'FIELD') {
    return 'FIELD';
  }

  return 'FUTSAL';
}
