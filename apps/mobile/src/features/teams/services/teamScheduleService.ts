import { supabase } from '../../../lib/supabase';
import type { SportModality, TeamSquad } from './teamService';

export type ScheduleStatus = 'INTERNAL' | 'RELEASED' | 'MATCH_OPEN' | 'CANCELLED';

export type AttendanceSummary = {
  going: number;
  goingNotPlaying: number;
  maybe: number;
  notGoing: number;
  pending: number;
};

export type ScheduleAttendanceGroupKey = 'going' | 'maybe' | 'notGoing' | 'goingNotPlaying' | 'pending';
export type ScheduleAttendanceMember = {
  avatarUrl: string | null;
  frameTypes: Array<'FIRST_FRAME' | 'SECOND_FRAME'>;
  fullName: string;
  nickname: string | null;
  personId: string;
  respondedAt: string | null;
  responseStatus: 'GOING' | 'MAYBE' | 'NOT_GOING' | 'CONFIRMED_NO_SHOW' | 'GOING_NOT_PLAYING' | 'PENDING';
  teamMemberId: string;
};
export type ScheduleAttendanceGroups = Record<ScheduleAttendanceGroupKey, ScheduleAttendanceMember[]>;

export type TeamScheduleItem = {
  ageCategory: TeamSquad['age_category'];
  attendance: AttendanceSummary;
  attendanceGroups: ScheduleAttendanceGroups;
  dateLabel: string;
  day: string;
  distanceLabel?: string;
  frameCount: 1 | 2;
  genderCategory: TeamSquad['gender_category'];
  id: string;
  linkedMatchCount: number;
  matchDate: string;
  modality: SportModality;
  month: string;
  opponent: string;
  opponentContact: TeamScheduleOpponentContact | null;
  opponentCrestUrl: string | null;
  status: ScheduleStatus;
  timeLabel: string;
  title: string;
  venue: string;
};

export type TeamScheduleOpponentContact = {
  avatarUrl: string | null;
  contactEmail: string | null;
  contactPhone: string;
  displayName: string;
  id: string;
  personId: string | null;
  userId: string | null;
};

export type AttendanceReminderResult = {
  notificationsCreated: number;
  rateLimited: boolean;
  retryAfterSeconds: number;
};

export type ScheduledMatchAttendanceResponseStatus = 'GOING' | 'MAYBE' | 'NOT_GOING' | 'GOING_NOT_PLAYING';

type RpcScheduledMatchStatus = 'PLANNED' | 'CONFIRMED_INTERNAL' | 'RELEASED_TO_TEAM' | 'CANCELLED';

type RpcScheduledMatch = {
  age_category?: TeamSquad['age_category'] | null;
  gender_category?: TeamSquad['gender_category'] | null;
  id?: string | null;
  match_date?: string | null;
  match_frame_count?: number | null;
  match_time?: string | null;
  modality?: SportModality | null;
  opponent_name?: string | null;
  status?: RpcScheduledMatchStatus | null;
  venue_address_snapshot?: string | null;
  venue_name_snapshot?: string | null;
};

type RpcScheduleCard = {
  attendance_summary?: {
    going?: number | string | null;
    going_not_playing?: number | string | null;
    maybe?: number | string | null;
    not_going?: number | string | null;
    pending?: number | string | null;
  } | null;
  attendance_groups?: {
    going?: RpcAttendanceMember[] | null;
    going_not_playing?: RpcAttendanceMember[] | null;
    maybe?: RpcAttendanceMember[] | null;
    not_going?: RpcAttendanceMember[] | null;
    pending?: RpcAttendanceMember[] | null;
  } | null;
  linked_matches?: unknown[] | null;
  opponent_summary?: {
    contact?: RpcOpponentContact | null;
    crest_url?: string | null;
    name?: string | null;
  } | null;
  scheduled_match?: RpcScheduledMatch | null;
  venue_summary?: {
    address?: string | null;
    name?: string | null;
  } | null;
};

type RpcOpponentContact = {
  avatar_url?: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
  display_name?: string | null;
  id?: string | null;
  person_id?: string | null;
  user_id?: string | null;
};

type RpcAttendanceMember = {
  avatar_url?: string | null;
  frame_types?: unknown;
  full_name?: string | null;
  nickname?: string | null;
  person_id?: string | null;
  responded_at?: string | null;
  response_status?: ScheduleAttendanceMember['responseStatus'] | null;
  team_member_id?: string | null;
};

const WEEKDAY_LABELS = ['Domingo', 'Segunda', 'Terca', 'Quarta', 'Quinta', 'Sexta', 'Sabado'];
const MONTH_SHORT_LABELS = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const MONTH_LONG_LABELS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export async function fetchTeamScheduledMatches(teamId: string, includeCancelled = false): Promise<TeamScheduleItem[]> {
  const { data, error } = await supabase.rpc('get_team_scheduled_matches', {
    p_team_id: teamId,
    p_include_cancelled: includeCancelled,
  });

  if (error) {
    throw error;
  }

  if (!Array.isArray(data)) {
    return [];
  }

  return data.map(mapRpcScheduleCard).filter((item): item is TeamScheduleItem => item !== null);
}

export async function sendScheduledMatchAttendanceReminders(
  scheduledMatchId: string,
  scope: 'PENDING_ONLY' | 'PENDING_AND_MAYBE' | 'ALL_NOT_CONFIRMED' = 'PENDING_AND_MAYBE',
): Promise<AttendanceReminderResult> {
  const { data, error } = await supabase.rpc('send_scheduled_match_attendance_reminders', {
    p_scheduled_match_id: scheduledMatchId,
    p_payload: {
      enforce_rate_limit: !__DEV__,
      scope,
    },
  });

  if (error) {
    throw error;
  }

  const result = data as {
    notifications_created?: number | string | null;
    rate_limited?: boolean | null;
    retry_after_seconds?: number | string | null;
  } | null;

  return {
    notificationsCreated: toCount(result?.notifications_created),
    rateLimited: result?.rate_limited === true,
    retryAfterSeconds: toCount(result?.retry_after_seconds),
  };
}

export async function respondScheduledMatchAttendance(
  scheduledMatchId: string,
  responseStatus: ScheduledMatchAttendanceResponseStatus,
): Promise<void> {
  const { error } = await supabase.rpc('respond_scheduled_match_attendance', {
    p_payload: {},
    p_response_status: responseStatus,
    p_scheduled_match_id: scheduledMatchId,
  });

  if (error) {
    throw error;
  }
}

function mapRpcScheduleCard(card: RpcScheduleCard): TeamScheduleItem | null {
  const schedule = card.scheduled_match;

  if (!schedule?.id || !schedule.match_date || !schedule.modality) {
    return null;
  }

  const linkedMatchCount = Array.isArray(card.linked_matches) ? card.linked_matches.length : 0;
  const attendance = card.attendance_summary ?? {};
  const opponent = card.opponent_summary?.name ?? schedule.opponent_name ?? 'Adversario';
  const venue = card.venue_summary?.name ?? schedule.venue_name_snapshot ?? 'Local a confirmar';
  const timeLabel = formatTimeLabel(schedule.match_time);
  const dateParts = formatDateParts(schedule.match_date);

  return {
    ageCategory: schedule.age_category ?? 'ADULT',
    attendance: {
      going: toCount(attendance.going),
      goingNotPlaying: toCount(attendance.going_not_playing),
      maybe: toCount(attendance.maybe),
      notGoing: toCount(attendance.not_going),
      pending: toCount(attendance.pending),
    },
    attendanceGroups: mapAttendanceGroups(card.attendance_groups),
    dateLabel: dateParts.dateLabel,
    day: dateParts.day,
    frameCount: schedule.match_frame_count === 2 ? 2 : 1,
    genderCategory: schedule.gender_category ?? 'NOT_APPLICABLE',
    id: schedule.id,
    linkedMatchCount,
    matchDate: schedule.match_date,
    modality: schedule.modality,
    month: dateParts.month,
    opponent,
    opponentContact: mapOpponentContact(card.opponent_summary?.contact),
    opponentCrestUrl: card.opponent_summary?.crest_url ?? null,
    status: mapScheduleStatus(schedule.status, linkedMatchCount),
    timeLabel,
    title: buildScheduleTitle(schedule.status, linkedMatchCount),
    venue,
  };
}

function mapOpponentContact(contact: RpcOpponentContact | null | undefined): TeamScheduleOpponentContact | null {
  if (!contact?.id || !contact.display_name || !contact.contact_phone) {
    return null;
  }

  return {
    avatarUrl: contact.avatar_url ?? null,
    contactEmail: contact.contact_email ?? null,
    contactPhone: contact.contact_phone,
    displayName: contact.display_name,
    id: contact.id,
    personId: contact.person_id ?? null,
    userId: contact.user_id ?? null,
  };
}

function mapAttendanceGroups(groups: RpcScheduleCard['attendance_groups']): ScheduleAttendanceGroups {
  return {
    going: mapAttendanceMembers(groups?.going, 'GOING'),
    goingNotPlaying: mapAttendanceMembers(groups?.going_not_playing, 'GOING_NOT_PLAYING'),
    maybe: mapAttendanceMembers(groups?.maybe, 'MAYBE'),
    notGoing: mapAttendanceMembers(groups?.not_going, 'NOT_GOING'),
    pending: mapAttendanceMembers(groups?.pending, 'PENDING'),
  };
}

function mapAttendanceMembers(
  members: RpcAttendanceMember[] | null | undefined,
  fallbackStatus: ScheduleAttendanceMember['responseStatus'],
): ScheduleAttendanceMember[] {
  if (!Array.isArray(members)) {
    return [];
  }

  return members
    .map((member) => {
      if (!member.team_member_id || !member.person_id || !member.full_name) {
        return null;
      }

      return {
        avatarUrl: member.avatar_url ?? null,
        frameTypes: normalizeFrameTypes(member.frame_types),
        fullName: member.full_name,
        nickname: member.nickname ?? null,
        personId: member.person_id,
        respondedAt: member.responded_at ?? null,
        responseStatus: member.response_status ?? fallbackStatus,
        teamMemberId: member.team_member_id,
      };
    })
    .filter((member): member is ScheduleAttendanceMember => member !== null);
}

function normalizeFrameTypes(value: unknown): ScheduleAttendanceMember['frameTypes'] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((frameType): frameType is 'FIRST_FRAME' | 'SECOND_FRAME' =>
    frameType === 'FIRST_FRAME' || frameType === 'SECOND_FRAME',
  );
}

function mapScheduleStatus(status: RpcScheduledMatch['status'], linkedMatchCount: number): ScheduleStatus {
  if (status === 'CANCELLED') {
    return 'CANCELLED';
  }

  if (linkedMatchCount > 0) {
    return 'MATCH_OPEN';
  }

  if (status === 'RELEASED_TO_TEAM') {
    return 'RELEASED';
  }

  return 'INTERNAL';
}

function buildScheduleTitle(status: RpcScheduledMatch['status'], linkedMatchCount: number) {
  if (status === 'CANCELLED') {
    return 'Cancelado';
  }

  if (linkedMatchCount > 0) {
    return 'Partida aberta';
  }

  if (status === 'RELEASED_TO_TEAM') {
    return 'Amistoso confirmado';
  }

  if (status === 'CONFIRMED_INTERNAL') {
    return 'Aguardando liberacao';
  }

  return 'Planejado';
}

function formatDateParts(dateValue: string) {
  const [year, month, day] = dateValue.split('-').map((part) => Number.parseInt(part, 10));
  const date = new Date(year, month - 1, day);
  const weekday = WEEKDAY_LABELS[date.getDay()] ?? '';
  const monthIndex = Math.max(0, Math.min(11, month - 1));

  return {
    dateLabel: `${weekday}, ${String(day).padStart(2, '0')} ${MONTH_LONG_LABELS[monthIndex]}`,
    day: String(day).padStart(2, '0'),
    month: MONTH_SHORT_LABELS[monthIndex],
  };
}

function formatTimeLabel(timeValue?: string | null) {
  if (!timeValue) {
    return '--:--';
  }

  return timeValue.slice(0, 5);
}

function toCount(value: number | string | null | undefined) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string') {
    const parsed = Number.parseInt(value, 10);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}
