import { supabase } from '../../../lib/supabase';
import type { PersonGender } from '../../../config/personGender';

export type UserProfileSummary = {
  avatarUrl: string | null;
  birthDate: string | null;
  contactPhone: string | null;
  displayName: string;
  email: string | null;
  fullName: string | null;
  gender: PersonGender | null;
  nickname: string | null;
  personId: string | null;
  userId: string;
  username: string | null;
};

export type SaveCurrentUserProfileSettingsPayload = {
  avatarUploadToken?: string | null;
  birthDate?: string | null;
  contactPhone?: string | null;
  fullName?: string | null;
  gender?: PersonGender | null;
  nickname?: string | null;
  username?: string | null;
};

export type UserPersonClaimRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export type UserPersonClaimRequest = {
  claimMode: string | null;
  cancelledAt: string | null;
  id: string;
  rejectionReason: string | null;
  requestedAt: string;
  resolvedAt: string | null;
  sourceName: string;
  status: UserPersonClaimRequestStatus;
  teamName: string;
};

type UserRow = {
  avatar_url: string | null;
  contact_phone: string | null;
  display_name: string | null;
  id: string;
  person_id: string | null;
  username: string | null;
};

type PersonRow = {
  birth_date: string | null;
  full_name: string | null;
  gender: PersonGender | null;
  id: string;
  nickname: string | null;
};

export async function fetchCurrentUserProfileSummary(): Promise<UserProfileSummary> {
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError) {
    throw authError;
  }

  const authUser = authData.user;

  if (!authUser) {
    throw new Error('AUTH_USER_REQUIRED');
  }

  const { data: userRow, error: userError } = await supabase
    .from('users')
    .select('id, person_id, display_name, username, avatar_url, contact_phone')
    .eq('id', authUser.id)
    .maybeSingle();

  if (userError) {
    throw userError;
  }

  const user = userRow as UserRow | null;
  const person = user?.person_id ? await fetchMyPerson() : null;

  return {
    avatarUrl: user?.avatar_url ?? null,
    birthDate: person?.birth_date ?? null,
    contactPhone: user?.contact_phone ?? null,
    displayName: normalizeDisplayName(user?.display_name, person?.nickname, person?.full_name, authUser.email),
    email: authUser.email ?? null,
    fullName: person?.full_name ?? null,
    gender: person?.gender ?? null,
    nickname: person?.nickname ?? null,
    personId: user?.person_id ?? null,
    userId: authUser.id,
    username: user?.username ?? null,
  };
}

export async function fetchMyPersonClaimRequests(includeResolved = true): Promise<UserPersonClaimRequest[]> {
  const { data, error } = await supabase.rpc('get_my_person_claim_requests', {
    p_include_resolved: includeResolved,
  });

  if (error) {
    throw error;
  }

  return (Array.isArray(data) ? data : []).map(mapPersonClaimRequestRow);
}

export async function cancelMyPersonClaimRequest(claimRequestId: string) {
  const { error } = await supabase.rpc('cancel_person_claim_request', {
    p_claim_request_id: claimRequestId,
  });

  if (error) {
    throw error;
  }
}

export async function saveCurrentUserProfileSettings(
  payload: SaveCurrentUserProfileSettingsPayload,
): Promise<UserProfileSummary> {
  const { error } = await supabase.rpc('save_current_user_profile_settings', {
    p_payload: {
      avatar_upload_token: payload.avatarUploadToken ?? null,
      birth_date: payload.birthDate ?? null,
      contact_phone: payload.contactPhone ?? null,
      full_name: payload.fullName ?? null,
      gender: payload.gender ?? null,
      nickname: payload.nickname ?? null,
      username: payload.username ?? null,
    },
  });

  if (error) {
    throw error;
  }

  return fetchCurrentUserProfileSummary();
}

// birth_date is not readable column-wise by authenticated (hardening H4b), so the
// current user's own person profile comes from a SECURITY DEFINER RPC.
async function fetchMyPerson(): Promise<PersonRow | null> {
  const { data, error } = await supabase.rpc('get_my_person_profile').maybeSingle();

  if (error) {
    throw error;
  }

  return (data as PersonRow | null) ?? null;
}

function mapPersonClaimRequestRow(row: Record<string, unknown>): UserPersonClaimRequest {
  const sourceSnapshot = readRecord(row.source_snapshot);

  return {
    claimMode: readString(row.claim_mode),
    cancelledAt: readString(row.cancelled_at),
    id: readString(row.id) ?? '',
    rejectionReason: readString(row.rejection_reason),
    requestedAt: readString(row.requested_at) ?? '',
    resolvedAt: readString(row.resolved_at),
    sourceName: readString(sourceSnapshot?.display_name) ?? readString(sourceSnapshot?.full_name) ?? 'Histórico solicitado',
    status: (readString(row.status) as UserPersonClaimRequestStatus | null) ?? 'PENDING',
    teamName: readString(row.team_name) ?? 'Time',
  };
}

function normalizeDisplayName(...values: Array<string | null | undefined>) {
  return values.map((value) => value?.trim()).find(Boolean) ?? 'Usuário';
}

function readRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function readString(value: unknown) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}
