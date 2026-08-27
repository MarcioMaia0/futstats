import { supabase } from '../../../lib/supabase';
import type { PersonGender } from '../../../config/personGender';
import type { ApprovedMembershipMode, TeamSummary } from '../../teams/services/teamService';
import { fetchTeamScheduledMatches, type TeamScheduleItem } from '../../teams/services/teamScheduleService';
import type { NotificationCardItem } from '../components/NotificationCard';

type NotificationRow = {
  action_url: string | null;
  archived_at: string | null;
  body: string | null;
  created_at: string;
  id: string;
  payload: Record<string, unknown> | null;
  read_at: string | null;
  status: 'UNREAD' | 'READ' | 'ARCHIVED';
  title: string;
  type:
    | 'TEAM_JOIN_REQUEST_CREATED'
    | 'TEAM_JOIN_REQUEST_APPROVED'
    | 'TEAM_JOIN_REQUEST_REJECTED'
    | 'MATCH_REMINDER'
    | 'SOCIAL_CONNECTION_ATTENTION'
    | 'PLAYER_WELCOME_PUBLISHED'
    | 'TEAM_PRESIDENCY_ELECTION_OPENED'
    | 'TEAM_PRESIDENCY_ELECTION_APPROVED'
    | 'TEAM_PERSON_CLAIM_REQUEST_CREATED'
    | 'TEAM_PERSON_CLAIM_REQUEST_APPROVED'
    | 'TEAM_PERSON_CLAIM_REQUEST_REJECTED'
    | 'TEAM_PERSON_CLAIM_REQUEST_CANCELLED'
    | 'TEAM_PERSON_CLAIM_MERGE_REVERTED';
};

type JoinRequestQueueRow = {
  approved_membership_mode: ApprovedMembershipMode | null;
  id: string;
  rejection_reason: string | null;
  requested_at: string;
  requester: {
    avatar_url: string | null;
    display_name: string | null;
    full_name: string | null;
    gender: PersonGender | null;
    has_player: boolean;
    nickname: string | null;
    person_id: string;
  };
  responder: {
    display_name: string | null;
    full_name: string | null;
    nickname: string | null;
    user_id: string;
  } | null;
  requester_user_id: string;
  responded_at: string | null;
  responded_by_user_id: string | null;
  source_context: 'START_PATH_SELECTION' | 'TEAM_DISCOVERY' | 'TEAM_PROFILE' | 'OTHER' | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  team_crest_url?: string | null;
  team_id: string;
  team_name?: string | null;
};

type JoinRequestTeamRow = {
  crest_media_id: string | null;
  id: string;
  name: string;
};

type JoinRequestMediaRow = {
  id: string;
  public_url: string | null;
};

type NotificationFeedResult = {
  items: NotificationCardItem[];
};

type PersonClaimRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

type PersonClaimRequestQueueRow = {
  claim_mode: 'CLAIM_PERSON_ONLY' | 'MERGE_OPERATIONAL_PLAYER' | string | null;
  id: string;
  notification_id: string | null;
  requested_at: string;
  requester_snapshot: Record<string, unknown> | null;
  resolved_at: string | null;
  resolved_by_user_id: string | null;
  source_snapshot: Record<string, unknown> | null;
  status: PersonClaimRequestStatus;
  team_id: string;
  team_name: string;
};

export type ApproveJoinRequestPayload = {
  staffFrameAssignments?: Array<{
    frame_type: 'FIRST_FRAME' | 'SECOND_FRAME';
    role: 'COMMITTEE';
    squad_id: string;
    staff_function: 'HEAD_COACH';
  }>;
  staffSquadIdsByRole?: Partial<Record<'COMMITTEE' | 'DIRECTOR' | 'PRESIDENT', string[]>>;
  sportContexts?: Array<{
    default_frame_type: 'UNASSIGNED' | 'FIRST_FRAME' | 'SECOND_FRAME';
    default_jersey_number?: number | null;
    modality: string;
    squad_id: string;
  }>;
};

const APPROVAL_MODE_OPTIONS: Array<{
  description: string;
  label: string;
  value: ApprovedMembershipMode;
}> = [
  {
    description: 'Entra apenas para compor o elenco esportivo.',
    label: 'Jogador',
    value: 'PLAYER',
  },
  {
    description: 'Entra para apoiar a operação do time sem vínculo esportivo.',
    label: 'Comissão',
    value: 'COMMITTEE',
  },
  {
    description: 'Entra com acesso de gestão do time.',
    label: 'Diretoria',
    value: 'DIRECTOR',
  },
  {
    description: 'Entra como responsável principal pelo time.',
    label: 'Presidência',
    value: 'PRESIDENT',
  },
  {
    description: 'Entra no elenco e também fica disponível para apoiar a comissão do time.',
    label: 'Jogador + comissão',
    value: 'PLAYER_COMMITTEE',
  },
  {
    description: 'Entra no elenco e também ganha acesso de diretoria.',
    label: 'Jogador + diretoria',
    value: 'PLAYER_DIRECTOR',
  },
  {
    description: 'Entra no elenco e também ganha acesso de presidência.',
    label: 'Jogador + presidência',
    value: 'PLAYER_PRESIDENT',
  },
];

export async function fetchNotificationsFeed(team: TeamSummary | null, options: { isAppAdmin?: boolean } = {}): Promise<NotificationFeedResult> {
  const { data, error } = await supabase.rpc('get_my_notifications', {
    p_include_archived: false,
  });

  if (error) {
    throw error;
  }

  const notifications = (data ?? []) as NotificationRow[];
  const joinRequests = await fetchJoinRequestMap(team, notifications, options);
  const personClaimRequests = await fetchPersonClaimRequestMap(notifications, options);
  const matchReminderSchedules = await fetchMatchReminderScheduleMap(team, notifications);
  const notificationItems = notifications
    .map((row) =>
      mapNotificationRowToCardItem(
        row,
        team,
        joinRequests.get(readPayloadString(row.payload, 'join_request_id') ?? ''),
        personClaimRequests.get(readPayloadString(row.payload, 'person_claim_request_id') ?? ''),
        matchReminderSchedules.get(readPayloadString(row.payload, 'scheduled_match_id') ?? ''),
      ),
    )
    .filter((item): item is NotificationCardItem => item !== null);
  const notificationClaimIds = new Set(
    notificationItems
      .filter((item): item is Extract<NotificationCardItem, { type: 'TEAM_PERSON_CLAIM_REQUEST_CREATED' }> => item.type === 'TEAM_PERSON_CLAIM_REQUEST_CREATED')
      .map((item) => item.personClaimRequestId),
  );
  const adminClaimItems = options.isAppAdmin
    ? [...personClaimRequests.values()]
        .filter((row) => !notificationClaimIds.has(row.id))
        .map((row) => mapPersonClaimRequestRowToCardItem(row, team))
    : [];
  const notificationJoinRequestIds = new Set(
    notificationItems
      .filter((item): item is Extract<NotificationCardItem, { type: 'TEAM_JOIN_REQUEST_CREATED' }> => item.type === 'TEAM_JOIN_REQUEST_CREATED')
      .map((item) => item.joinRequestId)
      .filter((id): id is string => Boolean(id)),
  );
  const adminJoinRequestItems = options.isAppAdmin
    ? [...joinRequests.values()]
        .filter((row) => row.status === 'PENDING' && !notificationJoinRequestIds.has(row.id))
        .map((row) => mapJoinRequestRowToCardItem(row, team))
    : [];

  return {
    items: [...notificationItems, ...adminJoinRequestItems, ...adminClaimItems].sort(sortNotificationItems),
  };
}

export async function fetchUnreadNotificationsCount(team: TeamSummary | null = null, options: { isAppAdmin?: boolean } = {}) {
  const result = await fetchNotificationsFeed(team, options);

  return result.items.filter((item) => !item.read || item.pendingAction).length;
}

export async function markNotificationRead(notificationId: string) {
  const { error } = await supabase.rpc('mark_notification_read', {
    p_notification_id: notificationId,
  });

  if (error) {
    throw error;
  }
}

export async function archiveNotification(notificationId: string) {
  const { error } = await supabase.rpc('archive_notification', {
    p_notification_id: notificationId,
  });

  if (error) {
    throw error;
  }
}

export async function approveJoinRequest(
  requestId: string,
  approvedMembershipMode: ApprovedMembershipMode,
  payload: ApproveJoinRequestPayload = {},
) {
  const { error } = await supabase.rpc('approve_team_join_request', {
    p_approved_membership_mode: approvedMembershipMode,
    p_payload: {
      staff_frame_assignments: payload.staffFrameAssignments ?? [],
      staff_squad_ids_by_role: payload.staffSquadIdsByRole ?? {},
      sport_contexts: payload.sportContexts ?? [],
    },
    p_request_id: requestId,
  });

  if (error) {
    throw error;
  }
}

export async function rejectJoinRequest(requestId: string, reason?: string | null) {
  const { error } = await supabase.rpc('reject_team_join_request', {
    p_reason: normalizeOptionalText(reason),
    p_request_id: requestId,
  });

  if (error) {
    throw error;
  }
}

export async function approvePersonClaimRequest(personClaimRequestId: string) {
  const { error } = await supabase.rpc('approve_person_claim_request', {
    p_claim_request_id: personClaimRequestId,
  });

  if (error) {
    throw error;
  }
}

export async function rejectPersonClaimRequest(personClaimRequestId: string, reason?: string | null) {
  const { error } = await supabase.rpc('reject_person_claim_request', {
    p_claim_request_id: personClaimRequestId,
    p_reason: normalizeOptionalText(reason),
  });

  if (error) {
    throw error;
  }
}

export async function voteTeamPresidencyElection(
  presidencyElectionId: string,
  vote: 'ACCEPTED' | 'REJECTED',
) {
  const { error } = await supabase.rpc('vote_team_presidency_election', {
    p_election_id: presidencyElectionId,
    p_vote: vote,
  });

  if (error) {
    throw error;
  }
}

function mapNotificationRowToCardItem(
  row: NotificationRow,
  team: TeamSummary | null,
  joinRequestRow?: JoinRequestQueueRow,
  personClaimRequestRow?: PersonClaimRequestQueueRow,
  matchReminderSchedule?: TeamScheduleItem,
): NotificationCardItem | null {
  const payload = row.payload ?? {};
  const isClaimMergeRevertedNotification = row.type === 'TEAM_PERSON_CLAIM_MERGE_REVERTED';
  const teamId = readPayloadString(payload, 'team_id') ?? joinRequestRow?.team_id ?? team?.id ?? 'unknown-team';
  const teamName = readPayloadString(payload, 'team_name') ?? joinRequestRow?.team_name ?? team?.name ?? 'Seu time';
  const teamCrestUrl = joinRequestRow?.team_crest_url ?? (team?.id === teamId ? team.crest_url ?? null : null);

  if (row.type === 'TEAM_JOIN_REQUEST_CREATED') {
    const joinRequestId = readPayloadString(payload, 'join_request_id') ?? joinRequestRow?.id ?? null;
    const requestStatus = joinRequestRow?.status ?? null;
    const hasPendingJoinRequest = requestStatus === 'PENDING';
    const applicantName =
      joinRequestRow?.requester.display_name ??
      readPayloadString(payload, 'requester_display_name') ??
      'Pessoa interessada';
    const responderName =
      joinRequestRow?.responder?.display_name ??
      joinRequestRow?.responder?.full_name ??
      joinRequestRow?.responder?.nickname ??
      null;

    return {
      applicantAvatarUrl: joinRequestRow?.requester.avatar_url ?? null,
      applicantGender: joinRequestRow?.requester.gender ?? null,
      applicantName,
      applicantRoleLabel: '',
      applicantSubtitle: buildApplicantSubtitle(joinRequestRow),
      approvalModeOptions: APPROVAL_MODE_OPTIONS,
      createdAt: row.created_at,
      id: row.id,
      joinRequestId,
      pendingAction: hasPendingJoinRequest,
      read: row.status !== 'UNREAD',
      requestStatus,
      respondedAt: joinRequestRow?.responded_at ?? null,
      responderName,
      teamCrestUrl,
      teamId,
      teamName,
      type: 'TEAM_JOIN_REQUEST_CREATED',
    };
  }

  if (row.type === 'TEAM_JOIN_REQUEST_APPROVED' || row.type === 'TEAM_JOIN_REQUEST_REJECTED') {
    return {
      actionUrl: row.action_url,
      applicantName: readPayloadString(payload, 'requester_display_name') ?? 'Sua solicitação',
      createdAt: row.created_at,
      decisionLabel: row.type === 'TEAM_JOIN_REQUEST_APPROVED' ? 'Aprovada' : 'Recusada',
      description: row.body ?? '',
      id: row.id,
      read: row.status !== 'UNREAD',
      teamCrestUrl,
      teamId,
      teamName,
      type: row.type,
    };
  }

  if (row.type === 'TEAM_PERSON_CLAIM_REQUEST_CREATED') {
    const personClaimRequestId = readPayloadString(payload, 'person_claim_request_id') ?? personClaimRequestRow?.id ?? null;
    const requestStatus = personClaimRequestRow?.status ?? null;
    const requesterSnapshot = personClaimRequestRow?.requester_snapshot ?? {};
    const sourceSnapshot = personClaimRequestRow?.source_snapshot ?? {};
    const requesterName = readPayloadString(requesterSnapshot, 'display_name') ?? 'Solicitante';
    const sourceName = readPayloadString(sourceSnapshot, 'display_name') ?? 'histórico solicitado';

    if (!personClaimRequestId) {
      return null;
    }

    return {
      claimMode: personClaimRequestRow?.claim_mode ?? readPayloadString(payload, 'claim_mode'),
      createdAt: row.created_at,
      description: row.body ?? `${requesterName} solicitou o histórico de ${sourceName}.`,
      id: row.id,
      pendingAction: requestStatus === 'PENDING',
      personClaimRequestId,
      read: row.status !== 'UNREAD',
      requestStatus,
      requesterAvatarUrl: readPayloadString(requesterSnapshot, 'avatar_url'),
      requesterBirthDate: readPayloadString(requesterSnapshot, 'birth_date'),
      requesterEmail: readPayloadString(requesterSnapshot, 'email'),
      requesterFullName: readPayloadString(requesterSnapshot, 'full_name'),
      requesterName,
      requesterNickname: readPayloadString(requesterSnapshot, 'nickname'),
      requesterPhone: readPayloadString(requesterSnapshot, 'contact_phone'),
      sourceAvatarUrl: readPayloadString(sourceSnapshot, 'avatar_url'),
      sourceFullName: readPayloadString(sourceSnapshot, 'full_name'),
      sourceName,
      sourceNickname: readPayloadString(sourceSnapshot, 'nickname'),
      teamCrestUrl,
      teamId,
      teamName,
      type: 'TEAM_PERSON_CLAIM_REQUEST_CREATED',
    };
  }

  if (
    row.type === 'TEAM_PERSON_CLAIM_REQUEST_APPROVED' ||
    row.type === 'TEAM_PERSON_CLAIM_REQUEST_REJECTED' ||
    isClaimMergeRevertedNotification
  ) {
    const resolvedClaimNotificationType: 'TEAM_PERSON_CLAIM_REQUEST_APPROVED' | 'TEAM_PERSON_CLAIM_REQUEST_REJECTED' | 'TEAM_PERSON_CLAIM_MERGE_REVERTED' =
      isClaimMergeRevertedNotification
        ? 'TEAM_PERSON_CLAIM_MERGE_REVERTED'
        : row.type === 'TEAM_PERSON_CLAIM_REQUEST_APPROVED'
          ? 'TEAM_PERSON_CLAIM_REQUEST_APPROVED'
          : 'TEAM_PERSON_CLAIM_REQUEST_REJECTED';

    return {
      actionUrl: row.action_url,
      createdAt: row.created_at,
      decisionLabel:
        row.type === 'TEAM_PERSON_CLAIM_REQUEST_APPROVED'
          ? 'Aprovado'
          : row.type === 'TEAM_PERSON_CLAIM_REQUEST_REJECTED' && !isClaimMergeRevertedNotification
            ? 'Recusado'
            : 'Revertido',
      description: row.body ?? '',
      id: row.id,
      personClaimRequestId: readPayloadString(payload, 'person_claim_request_id'),
      read: row.status !== 'UNREAD',
      teamCrestUrl,
      teamId,
      teamName,
      type: resolvedClaimNotificationType,
    };
  }

  if (row.type === 'MATCH_REMINDER') {
    const payloadTeamCrestUrl = readPayloadString(payload, 'team_crest_url');

    return {
      actionUrl: row.action_url,
      createdAt: row.created_at,
      description: row.body ?? '',
      frameCount: readPayloadNumber(payload, 'match_frame_count') ?? matchReminderSchedule?.frameCount ?? null,
      icon: 'calendar-outline',
      id: row.id,
      matchDate: readPayloadString(payload, 'match_date'),
      matchTime: readPayloadString(payload, 'match_time'),
      modality: readPayloadString(payload, 'modality') ?? matchReminderSchedule?.modality ?? null,
      opponentCrestUrl: readPayloadString(payload, 'opponent_crest_url') ?? matchReminderSchedule?.opponentCrestUrl ?? null,
      opponentName: readPayloadString(payload, 'opponent_name') ?? matchReminderSchedule?.opponent ?? null,
      read: row.status !== 'UNREAD',
      scheduledMatchId: readPayloadString(payload, 'scheduled_match_id'),
      teamCrestUrl: payloadTeamCrestUrl ?? teamCrestUrl,
      teamId,
      teamName,
      title: row.title,
      venueAddress: readPayloadString(payload, 'venue_address'),
      venueName: readPayloadString(payload, 'venue_name') ?? matchReminderSchedule?.venue ?? null,
      type: 'MATCH_REMINDER',
    };
  }

  if (row.type === 'SOCIAL_CONNECTION_ATTENTION') {
    return {
      actionUrl: row.action_url,
      createdAt: row.created_at,
      description: row.body ?? '',
      icon: resolveSocialNotificationIcon(payload),
      id: row.id,
      read: row.status !== 'UNREAD',
      teamCrestUrl,
      teamId,
      teamName,
      title: row.title,
      type: 'SOCIAL_CONNECTION_ATTENTION',
    };
  }

  if (row.type === 'PLAYER_WELCOME_PUBLISHED') {
    return {
      actionUrl: row.action_url,
      createdAt: row.created_at,
      description: row.body ?? '',
      icon: 'megaphone-outline',
      id: row.id,
      read: row.status !== 'UNREAD',
      teamCrestUrl,
      teamId,
      teamName,
      title: row.title,
      type: 'PLAYER_WELCOME_PUBLISHED',
    };
  }

  if (row.type === 'TEAM_PRESIDENCY_ELECTION_OPENED' || row.type === 'TEAM_PRESIDENCY_ELECTION_APPROVED') {
    const canVote = row.type === 'TEAM_PRESIDENCY_ELECTION_OPENED' && payload.can_vote === true;

    return {
      actionUrl: row.action_url,
      canVote,
      createdAt: row.created_at,
      description: row.body ?? '',
      icon: 'ribbon-outline',
      id: row.id,
      pendingAction: canVote,
      presidencyElectionId: readPayloadString(payload, 'presidency_election_id'),
      read: row.status !== 'UNREAD',
      teamCrestUrl,
      teamId,
      teamName,
      title: row.title,
      type: row.type,
    };
  }

  return null;
}

function sortNotificationItems(a: NotificationCardItem, b: NotificationCardItem) {
  const aPending = a.pendingAction ? 1 : 0;
  const bPending = b.pendingAction ? 1 : 0;

  if (aPending !== bPending) {
    return bPending - aPending;
  }

  return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
}

async function fetchMatchReminderScheduleMap(team: TeamSummary | null, notifications: NotificationRow[]) {
  const map = new Map<string, TeamScheduleItem>();
  const hasMatchReminderNotification = notifications.some((item) => item.type === 'MATCH_REMINDER');

  if (!team?.id || !hasMatchReminderNotification) {
    return map;
  }

  const schedules = await fetchTeamScheduledMatches(team.id, true);
  schedules.forEach((schedule) => {
    map.set(schedule.id, schedule);
  });

  return map;
}

async function fetchJoinRequestMap(team: TeamSummary | null, notifications: NotificationRow[], options: { isAppAdmin?: boolean } = {}) {
  const map = new Map<string, JoinRequestQueueRow>();
  const hasJoinRequestNotification = notifications.some((item) => item.type === 'TEAM_JOIN_REQUEST_CREATED');

  if (!hasJoinRequestNotification && !options.isAppAdmin) {
    return map;
  }

  const teams = options.isAppAdmin ? await fetchJoinRequestTeams(team) : team ? [{ id: team.id, name: team.name, crest_url: team.crest_url }] : [];

  if (!teams.length) {
    return map;
  }

  const results = await Promise.all(
    teams.flatMap((requestTeam) => [
      supabase.rpc('get_team_join_request_queue', {
        p_status: 'PENDING',
        p_team_id: requestTeam.id,
      }),
      supabase.rpc('get_team_join_request_queue', {
        p_status: 'APPROVED',
        p_team_id: requestTeam.id,
      }),
      supabase.rpc('get_team_join_request_queue', {
        p_status: 'REJECTED',
        p_team_id: requestTeam.id,
      }),
    ]),
  );

  const failedResult = results.find((result) => result.error);
  if (failedResult?.error) {
    throw failedResult.error;
  }

  const teamById = new Map(teams.map((requestTeam) => [requestTeam.id, requestTeam]));
  const rows = results.flatMap((result) => (result.data ?? []) as JoinRequestQueueRow[]);
  rows.forEach((row) => {
    const requestTeam = teamById.get(row.team_id) ?? null;
    map.set(row.id, {
      ...row,
      team_crest_url: requestTeam?.crest_url ?? null,
      team_name: requestTeam?.name ?? null,
    });
  });

  return map;
}

async function fetchJoinRequestTeams(activeTeam: TeamSummary | null) {
  const { data, error } = await supabase
    .from('teams')
    .select('id, name, crest_media_id')
    .order('name', { ascending: true });

  if (error) {
    throw error;
  }

  const teamRows = (data ?? []) as JoinRequestTeamRow[];
  const crestMediaIds = teamRows.map((row) => row.crest_media_id).filter((value): value is string => Boolean(value));
  const { data: mediaData, error: mediaError } = crestMediaIds.length
    ? await supabase
        .from('media_assets')
        .select('id, public_url')
        .in('id', crestMediaIds)
    : { data: [], error: null };

  if (mediaError) {
    throw mediaError;
  }

  const mediaById = new Map(((mediaData ?? []) as JoinRequestMediaRow[]).map((media) => [media.id, media.public_url]));

  return teamRows.map((row) => ({
    crest_url: activeTeam?.id === row.id ? activeTeam.crest_url ?? null : row.crest_media_id ? mediaById.get(row.crest_media_id) ?? null : null,
    id: row.id,
    name: row.name,
  }));
}

function mapJoinRequestRowToCardItem(
  row: JoinRequestQueueRow,
  team: TeamSummary | null,
): Extract<NotificationCardItem, { type: 'TEAM_JOIN_REQUEST_CREATED' }> {
  const applicantName =
    row.requester.display_name ??
    row.requester.full_name ??
    row.requester.nickname ??
    'Solicitante';
  const responderName =
    row.responder?.display_name ??
    row.responder?.full_name ??
    row.responder?.nickname ??
    null;

  return {
    applicantAvatarUrl: row.requester.avatar_url ?? null,
    applicantGender: row.requester.gender ?? null,
    applicantName,
    applicantRoleLabel: '',
    applicantSubtitle: buildApplicantSubtitle(row),
    approvalModeOptions: APPROVAL_MODE_OPTIONS,
    createdAt: row.requested_at,
    id: `join-request-${row.id}`,
    joinRequestId: row.id,
    pendingAction: row.status === 'PENDING',
    read: row.status !== 'PENDING',
    requestStatus: row.status,
    respondedAt: row.responded_at ?? null,
    responderName,
    teamCrestUrl: row.team_crest_url ?? team?.crest_url ?? null,
    teamId: row.team_id,
    teamName: row.team_name ?? team?.name ?? 'Time',
    type: 'TEAM_JOIN_REQUEST_CREATED',
  };
}

async function fetchPersonClaimRequestMap(notifications: NotificationRow[], options: { isAppAdmin?: boolean } = {}) {
  const map = new Map<string, PersonClaimRequestQueueRow>();
  const hasPersonClaimNotification = notifications.some((item) => item.type.startsWith('TEAM_PERSON_CLAIM_REQUEST_'));

  if (!hasPersonClaimNotification && !options.isAppAdmin) {
    return map;
  }

  const results = await Promise.all([
    supabase.rpc('get_received_person_claim_requests', {
      p_status: 'PENDING',
    }),
    supabase.rpc('get_received_person_claim_requests', {
      p_status: 'APPROVED',
    }),
    supabase.rpc('get_received_person_claim_requests', {
      p_status: 'REJECTED',
    }),
    supabase.rpc('get_received_person_claim_requests', {
      p_status: 'CANCELLED',
    }),
  ]);

  const failedResult = results.find((result) => result.error);
  if (failedResult?.error) {
    throw failedResult.error;
  }

  const rows = results.flatMap((result) => (result.data ?? []) as PersonClaimRequestQueueRow[]);
  rows.forEach((row) => {
    map.set(row.id, row);
  });

  return map;
}

function mapPersonClaimRequestRowToCardItem(
  row: PersonClaimRequestQueueRow,
  team: TeamSummary | null,
): Extract<NotificationCardItem, { type: 'TEAM_PERSON_CLAIM_REQUEST_CREATED' }> {
  const requesterSnapshot = row.requester_snapshot ?? {};
  const sourceSnapshot = row.source_snapshot ?? {};
  const requesterName = readPayloadString(requesterSnapshot, 'display_name') ?? 'Solicitante';
  const sourceName = readPayloadString(sourceSnapshot, 'display_name') ?? 'histórico solicitado';

  return {
    claimMode: row.claim_mode,
    createdAt: row.requested_at,
    description: `${requesterName} solicitou o histórico de ${sourceName}.`,
    id: `person-claim-${row.id}`,
    pendingAction: row.status === 'PENDING',
    personClaimRequestId: row.id,
    read: row.status !== 'PENDING',
    requestStatus: row.status,
    requesterAvatarUrl: readPayloadString(requesterSnapshot, 'avatar_url'),
    requesterBirthDate: readPayloadString(requesterSnapshot, 'birth_date'),
    requesterEmail: readPayloadString(requesterSnapshot, 'email'),
    requesterFullName: readPayloadString(requesterSnapshot, 'full_name'),
    requesterName,
    requesterNickname: readPayloadString(requesterSnapshot, 'nickname'),
    requesterPhone: readPayloadString(requesterSnapshot, 'contact_phone'),
    sourceAvatarUrl: readPayloadString(sourceSnapshot, 'avatar_url'),
    sourceFullName: readPayloadString(sourceSnapshot, 'full_name'),
    sourceName,
    sourceNickname: readPayloadString(sourceSnapshot, 'nickname'),
    teamCrestUrl: team?.crest_url ?? null,
    teamId: row.team_id,
    teamName: row.team_name,
    type: 'TEAM_PERSON_CLAIM_REQUEST_CREATED',
  };
}

function buildApplicantSubtitle(joinRequestRow?: JoinRequestQueueRow) {
  if (!joinRequestRow?.requester.has_player) {
    return null;
  }

  return 'Já possui perfil de jogador no app. A função final no time será definida pela gestão.';
}

function normalizeOptionalText(value?: string | null) {
  const normalized = value?.trim() ?? '';
  return normalized.length ? normalized : null;
}

function readPayloadString(payload: Record<string, unknown> | null, key: string) {
  const value = payload?.[key];
  return typeof value === 'string' && value.trim().length ? value : null;
}

function readPayloadNumber(payload: Record<string, unknown> | null, key: string) {
  const value = payload?.[key];

  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string' && value.trim().length) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function resolveSocialNotificationIcon(payload: Record<string, unknown> | null) {
  const platform = readPayloadString(payload, 'platform')?.toUpperCase();

  if (platform === 'YOUTUBE') {
    return 'logo-youtube';
  }

  if (platform === 'TIKTOK') {
    return 'logo-tiktok';
  }

  return 'logo-instagram';
}
