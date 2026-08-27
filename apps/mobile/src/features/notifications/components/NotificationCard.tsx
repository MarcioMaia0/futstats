import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';

import { PersonAvatarSummary } from '../../../components/person/PersonAvatarSummary';
import type { ApprovedMembershipMode } from '../../teams/services/teamService';
import type { PersonGender } from '../../../config/personGender';
import type { TeamExperienceTheme } from '../../../theme/teamExperienceTheme';

export type NotificationFilterKey = 'all' | 'attention' | 'team' | 'social' | 'games';

type BaseNotificationItem = {
  createdAt: string;
  id: string;
  pendingAction?: boolean;
  read?: boolean;
  teamCrestUrl?: string | null;
  teamId: string;
  teamName: string;
};

export type TeamJoinRequestCreatedNotification = BaseNotificationItem & {
  applicantAvatarUrl?: string | null;
  applicantGender?: PersonGender | null;
  applicantName: string;
  applicantRoleLabel: string;
  applicantSubtitle?: string | null;
  approvalModeOptions: Array<{
    description: string;
    label: string;
    value: ApprovedMembershipMode;
  }>;
  joinRequestId: string | null;
  requestStatus?: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | null;
  respondedAt?: string | null;
  responderName?: string | null;
  type: 'TEAM_JOIN_REQUEST_CREATED';
};

export type TeamJoinRequestResolvedNotification = BaseNotificationItem & {
  actionUrl?: string | null;
  decisionLabel: string;
  description: string;
  applicantName: string;
  type: 'TEAM_JOIN_REQUEST_APPROVED' | 'TEAM_JOIN_REQUEST_REJECTED';
};

export type GenericNotificationItem = BaseNotificationItem & {
  actionUrl?: string | null;
  canVote?: boolean;
  description: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  presidencyElectionId?: string | null;
  title: string;
  type:
    | 'SOCIAL_CONNECTION_ATTENTION'
    | 'PLAYER_WELCOME_PUBLISHED'
    | 'TEAM_PRESIDENCY_ELECTION_OPENED'
    | 'TEAM_PRESIDENCY_ELECTION_APPROVED';
};

export type MatchReminderNotificationItem = BaseNotificationItem & {
  actionUrl?: string | null;
  description: string;
  frameCount?: number | null;
  icon: ComponentProps<typeof Ionicons>['name'];
  matchDate?: string | null;
  matchTime?: string | null;
  modality?: string | null;
  opponentCrestUrl?: string | null;
  opponentName?: string | null;
  scheduledMatchId?: string | null;
  title: string;
  type: 'MATCH_REMINDER';
  venueAddress?: string | null;
  venueName?: string | null;
};

export type TeamPersonClaimRequestNotification = BaseNotificationItem & {
  claimMode?: 'CLAIM_PERSON_ONLY' | 'MERGE_OPERATIONAL_PLAYER' | string | null;
  description: string;
  personClaimRequestId: string;
  requestStatus?: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | null;
  requesterAvatarUrl?: string | null;
  requesterBirthDate?: string | null;
  requesterEmail?: string | null;
  requesterFullName?: string | null;
  requesterName: string;
  requesterNickname?: string | null;
  requesterPhone?: string | null;
  sourceAvatarUrl?: string | null;
  sourceFullName?: string | null;
  sourceName: string;
  sourceNickname?: string | null;
  type: 'TEAM_PERSON_CLAIM_REQUEST_CREATED';
};

export type TeamPersonClaimResolvedNotification = BaseNotificationItem & {
  actionUrl?: string | null;
  decisionLabel: string;
  description: string;
  personClaimRequestId?: string | null;
  type: 'TEAM_PERSON_CLAIM_REQUEST_APPROVED' | 'TEAM_PERSON_CLAIM_REQUEST_REJECTED' | 'TEAM_PERSON_CLAIM_MERGE_REVERTED';
};

export type NotificationCardItem =
  | TeamJoinRequestCreatedNotification
  | TeamJoinRequestResolvedNotification
  | TeamPersonClaimRequestNotification
  | TeamPersonClaimResolvedNotification
  | MatchReminderNotificationItem
  | GenericNotificationItem;

type NotificationCardProps = {
  item: NotificationCardItem;
  onPress?: (item: NotificationCardItem) => void;
  theme: TeamExperienceTheme;
};

function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

export function NotificationCard({ item, onPress, theme }: NotificationCardProps) {
  const hookBase = `notifications-card-${item.id}`;
  const leadVisual = getLeadVisual(item);
  const createdAtLabel = formatNotificationCardTimestamp(item.createdAt);
  const showAttentionDot = !item.read || item.pendingAction;
  const isPendingAction = Boolean(item.pendingAction);

  return (
    <Pressable
      accessibilityRole="button"
      className="gap-4 rounded-lg border p-4"
      onPress={() => onPress?.(item)}
      style={{
        backgroundColor: isPendingAction ? theme.surfaceCard : 'transparent',
        borderColor: isPendingAction ? theme.accentPrimary : theme.borderDefault,
      }}
      {...hookProps(hookBase)}
    >
      <View className="flex-row items-start gap-3" {...hookProps(`${hookBase}-header`)}>
        <View className="min-w-0 flex-1" {...hookProps(`${hookBase}-header-content`)}>
          <PersonAvatarSummary
            avatarBorderColor={theme.surfaceBase}
            avatarUrl={leadVisual.kind === 'team' ? leadVisual.crestUrl ?? null : leadVisual.kind === 'person' ? leadVisual.avatarUrl ?? null : null}
            fallbackIconName={leadVisual.kind === 'team' ? 'shield-outline' : leadVisual.kind === 'person' ? 'person-outline' : leadVisual.icon}
            hookId={`${hookBase}-person-summary`}
            name={getCardTitle(item)}
            nameColor={theme.accentPrimary}
            showName
            showNumber={false}
            showPositions={false}
            supportingText={getCardSubtitle(item, theme)}
            supportingTextColor={theme.textPrimary}
            theme={theme}
          />
        </View>

        <View className="max-w-[72px] flex flex-col items-end" {...hookProps(`${hookBase}-meta`)}>
          {showAttentionDot ? <View className="mt-[6px] h-[10px] w-[10px] rounded-full" style={{ backgroundColor: theme.accentPrimary }} {...hookProps(`${hookBase}-unread-dot`)} /> : null}
          <Text className="text-[0.9rem] leading-[1.35rem] text-right max-w-[55px]" style={{ color: theme.textMuted }} {...hookProps(`${hookBase}-timestamp`)}>
            {createdAtLabel}
          </Text>
        </View>
      </View>

    </Pressable>
  );
}

function getCardTitle(item: NotificationCardItem) {
  if (item.type === 'TEAM_PERSON_CLAIM_REQUEST_CREATED') {
    return 'Solicitação de histórico';
  }

  if (item.type === 'TEAM_PERSON_CLAIM_REQUEST_APPROVED') {
    return 'Histórico vinculado';
  }

  if (item.type === 'TEAM_PERSON_CLAIM_REQUEST_REJECTED') {
    return 'Histórico recusado';
  }

  if (item.type === 'TEAM_PERSON_CLAIM_MERGE_REVERTED') {
    return 'Histórico desvinculado';
  }

  if (item.type === 'TEAM_JOIN_REQUEST_CREATED') {
    return `${item.applicantName}`;
  }

  if (item.type === 'TEAM_JOIN_REQUEST_APPROVED') {
    return 'Solicitação aprovada';
  }

  if (item.type === 'TEAM_JOIN_REQUEST_REJECTED') {
    return 'Solicitação recusada';
  }

  if (
    item.type === 'MATCH_REMINDER' ||
    item.type === 'SOCIAL_CONNECTION_ATTENTION' ||
    item.type === 'PLAYER_WELCOME_PUBLISHED' ||
    item.type === 'TEAM_PRESIDENCY_ELECTION_OPENED' ||
    item.type === 'TEAM_PRESIDENCY_ELECTION_APPROVED'
  ) {
    return item.title;
  }

  return '';
}

function getCardSubtitle(item: NotificationCardItem, theme: TeamExperienceTheme) {
  if (item.type === 'TEAM_PERSON_CLAIM_REQUEST_CREATED') {
    return (
      <>
        <Text style={{ color: theme.accentPrimary, fontWeight: '700' }}>{item.requesterName}</Text>
        {' '}solicitou o histórico de{' '}
        <Text style={{ color: theme.accentPrimary, fontWeight: '700' }}>{item.sourceName}</Text>
        .
      </>
    );
  }

  if (
    item.type === 'TEAM_PERSON_CLAIM_REQUEST_APPROVED' ||
    item.type === 'TEAM_PERSON_CLAIM_REQUEST_REJECTED' ||
    item.type === 'TEAM_PERSON_CLAIM_MERGE_REVERTED'
  ) {
    return item.description;
  }

  if (item.type === 'TEAM_JOIN_REQUEST_CREATED') {
    return (
      <>
        Solicitou entrar em{' '}
        <Text style={{ color: theme.accentPrimary, fontWeight: '700' }}>{item.teamName}</Text>
        .
      </>
    );
  }

  if (item.type === 'TEAM_JOIN_REQUEST_APPROVED') {
    // return item.teamName;
    return (
      <>
        <Text style={{ color: theme.accentPrimary, fontWeight: '700' }}>{item.applicantName}</Text>
        {' '}é o novo integrante do time{' '}
        <Text style={{ color: theme.accentPrimary, fontWeight: '700' }}>{item.teamName}</Text>
        .
      </>
    );
  }

  if (item.type === 'TEAM_JOIN_REQUEST_REJECTED') {
    return item.teamName;
  }

  if (
    item.type === 'TEAM_PRESIDENCY_ELECTION_OPENED' ||
    item.type === 'TEAM_PRESIDENCY_ELECTION_APPROVED'
  ) {
    return item.description;
  }

  if (item.type === 'MATCH_REMINDER') {
    return (
      <>
        <Text style={{ color: theme.textPrimary, fontWeight: '700' }}>{buildMatchupLabel(item)}</Text>
        {formatMatchDateTimeLabel(item.matchDate, item.matchTime) ? (
          <>
            {'\n'}
            {formatMatchDateTimeLabel(item.matchDate, item.matchTime)}
          </>
        ) : null}
      </>
    );
  }

  return item.teamName;
}

function buildMatchupLabel(item: NotificationCardItem) {
  if (item.type !== 'MATCH_REMINDER') {
    return item.teamName;
  }

  const opponentName = item.opponentName?.trim();

  if (!opponentName) {
    return item.teamName;
  }

  return `${item.teamName} x ${opponentName}`;
}

function formatMatchDateTimeLabel(matchDate?: string | null, matchTime?: string | null) {
  const dateLabel = formatMatchDateLabel(matchDate);
  const timeLabel = formatMatchTimeLabel(matchTime);

  if (dateLabel && timeLabel) {
    return `${dateLabel} as ${timeLabel}`;
  }

  return dateLabel ?? timeLabel ?? null;
}

function formatMatchDateLabel(matchDate?: string | null) {
  if (!matchDate) {
    return null;
  }

  const [year, month, day] = matchDate.split('-');

  if (!year || !month || !day) {
    return matchDate;
  }

  return `${day}/${month}/${year}`;
}

function formatMatchTimeLabel(matchTime?: string | null) {
  if (!matchTime) {
    return null;
  }

  const [hours, minutes] = matchTime.split(':');

  if (!hours || !minutes) {
    return matchTime;
  }

  return `${hours.padStart(2, '0')}:${minutes.padStart(2, '0')}`;
}

type NotificationLeadVisual =
  | { kind: 'team'; crestUrl?: string | null }
  | { kind: 'person'; avatarUrl?: string | null }
  | { kind: 'icon'; icon: ComponentProps<typeof Ionicons>['name'] };

function getLeadVisual(item: NotificationCardItem): NotificationLeadVisual {
  if (item.type === 'TEAM_PERSON_CLAIM_REQUEST_CREATED') {
    return {
      kind: 'person',
      avatarUrl: item.requesterAvatarUrl ?? null,
    };
  }

  if (
    item.type === 'TEAM_PERSON_CLAIM_REQUEST_APPROVED' ||
    item.type === 'TEAM_PERSON_CLAIM_REQUEST_REJECTED' ||
    item.type === 'TEAM_PERSON_CLAIM_MERGE_REVERTED'
  ) {
    return {
      kind: 'team',
      crestUrl: item.teamCrestUrl ?? null,
    };
  }

  if (item.type === 'TEAM_JOIN_REQUEST_CREATED') {
    return {
      kind: 'person',
      avatarUrl: item.applicantAvatarUrl ?? null,
    };
  }

  if (item.type === 'TEAM_JOIN_REQUEST_APPROVED' || item.type === 'TEAM_JOIN_REQUEST_REJECTED') {
    return {
      kind: 'team',
      crestUrl: item.teamCrestUrl ?? null,
    };
  }

  if (
    item.type === 'MATCH_REMINDER' ||
    item.type === 'SOCIAL_CONNECTION_ATTENTION' ||
    item.type === 'PLAYER_WELCOME_PUBLISHED' ||
    item.type === 'TEAM_PRESIDENCY_ELECTION_OPENED' ||
    item.type === 'TEAM_PRESIDENCY_ELECTION_APPROVED'
  ) {
    return {
      kind: 'icon',
      icon: item.icon,
    };
  }

  return {
    kind: 'team',
    crestUrl: item.teamCrestUrl ?? null,
  };
}

function formatNotificationCardTimestamp(createdAt: string) {
  const date = new Date(createdAt);

  if (Number.isNaN(date.getTime())) {
    return '--';
  }

  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.max(0, Math.floor(diffMs / 60000));

  if (diffMinutes < 1) {
    return 'Agora';
  }

  if (diffMinutes < 60) {
    return `${diffMinutes}m`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}h`;
  }

  return `${Math.floor(diffHours / 24)}d`;
}
