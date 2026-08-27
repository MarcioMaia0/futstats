import { supabase } from '../../../lib/supabase';

export type TeamHistoryConsolidationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
export type TeamHistoryMergeStatus = 'APPLIED' | 'REVERTED' | string;

export type TeamHistoryPersonSnapshot = {
  avatarUrl: string | null;
  displayName: string;
  email: string | null;
  fullName: string | null;
  nickname: string | null;
  phone: string | null;
};

export type TeamHistoryConsolidationItem = {
  appliedAt: string | null;
  cancelledAt: string | null;
  cancelledByName: string | null;
  claimMode: string | null;
  id: string;
  mergeId: string | null;
  mergeItemCount: number;
  mergeStatus: TeamHistoryMergeStatus | null;
  rejectionReason: string | null;
  requestedAt: string;
  requester: TeamHistoryPersonSnapshot;
  resolvedAt: string | null;
  resolvedByName: string | null;
  revertedAt: string | null;
  revertedByName: string | null;
  rollbackReason: string | null;
  source: TeamHistoryPersonSnapshot;
  status: TeamHistoryConsolidationStatus;
};

export type TeamHistoryConsolidationResult = {
  canManage: boolean;
  items: TeamHistoryConsolidationItem[];
};

export async function fetchTeamHistoryConsolidations(teamId: string): Promise<TeamHistoryConsolidationResult> {
  const { data, error } = await supabase.rpc('get_team_person_claim_history', {
    p_team_id: teamId,
  });

  if (error) {
    throw error;
  }

  const payload = readRecord(data);
  const items = Array.isArray(payload?.items) ? payload.items : [];

  return {
    canManage: Boolean(payload?.can_manage),
    items: items.map(mapHistoryItem),
  };
}

export async function revertTeamHistoryConsolidation(mergeId: string, reason: string) {
  const { error } = await supabase.rpc('revert_person_claim_merge', {
    p_merge_id: mergeId,
    p_reason: reason,
  });

  if (error) {
    throw error;
  }
}

function mapHistoryItem(row: unknown): TeamHistoryConsolidationItem {
  const record = readRecord(row) ?? {};

  return {
    appliedAt: readString(record.applied_at),
    cancelledAt: readString(record.cancelled_at),
    cancelledByName: readString(record.cancelled_by_name),
    claimMode: readString(record.claim_mode),
    id: readString(record.id) ?? '',
    mergeId: readString(record.merge_id),
    mergeItemCount: readNumber(record.merge_item_count) ?? 0,
    mergeStatus: readString(record.merge_status),
    rejectionReason: readString(record.rejection_reason),
    requestedAt: readString(record.requested_at) ?? '',
    requester: mapPersonSnapshot(record.requester_snapshot, 'Solicitante'),
    resolvedAt: readString(record.resolved_at),
    resolvedByName: readString(record.resolved_by_name),
    revertedAt: readString(record.reverted_at),
    revertedByName: readString(record.reverted_by_name),
    rollbackReason: readString(record.rollback_reason),
    source: mapPersonSnapshot(record.source_snapshot, 'Histórico solicitado'),
    status: (readString(record.status) as TeamHistoryConsolidationStatus | null) ?? 'PENDING',
  };
}

function mapPersonSnapshot(value: unknown, fallbackName: string): TeamHistoryPersonSnapshot {
  const snapshot = readRecord(value) ?? {};
  const displayName =
    readString(snapshot.display_name) ??
    readString(snapshot.full_name) ??
    readString(snapshot.nickname) ??
    fallbackName;

  return {
    avatarUrl: readString(snapshot.avatar_url),
    displayName,
    email: readString(snapshot.email),
    fullName: readString(snapshot.full_name),
    nickname: readString(snapshot.nickname),
    phone: readString(snapshot.contact_phone) ?? readString(snapshot.phone),
  };
}

function readRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function readString(value: unknown) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function readNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}
