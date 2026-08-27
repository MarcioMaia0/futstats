import { supabase } from '../../../lib/supabase';
import type { SportModality, TeamSquad } from './teamService';

export type TeamContactSquadContext = Pick<TeamSquad, 'age_category' | 'gender_category' | 'id' | 'modality' | 'name'>;

export type TeamContact = {
  avatarUrl: string | null;
  contactEmail: string | null;
  contactPhone: string;
  displayName: string;
  id: string;
  personId: string | null;
  squads: TeamContactSquadContext[];
  userId: string | null;
  username: string | null;
};

export type TeamContactCandidate = {
  avatarUrl: string | null;
  contactPhone: string | null;
  displayName: string | null;
  email: string | null;
  fullName: string | null;
  nickname: string | null;
  personId: string;
  teamMemberId: string;
  userId: string | null;
  username: string | null;
};

export type SaveTeamContactPayload = {
  contactEmail?: string | null;
  contactPhone: string;
  displayName: string;
  personId?: string | null;
  teamSquadIds: string[];
  userId?: string | null;
};

type RpcTeamContact = {
  avatar_url?: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
  display_name?: string | null;
  id?: string | null;
  person_id?: string | null;
  squads?: RpcTeamContactSquad[] | null;
  user_id?: string | null;
  username?: string | null;
};

type RpcTeamContactSquad = {
  age_category?: TeamSquad['age_category'] | null;
  gender_category?: TeamSquad['gender_category'] | null;
  id?: string | null;
  modality?: SportModality | null;
  name?: string | null;
};

type RpcTeamContactCandidate = {
  avatar_url?: string | null;
  contact_phone?: string | null;
  display_name?: string | null;
  email?: string | null;
  full_name?: string | null;
  nickname?: string | null;
  person_id?: string | null;
  team_member_id?: string | null;
  user_id?: string | null;
  username?: string | null;
};

export async function fetchTeamContacts(teamId: string): Promise<TeamContact[]> {
  const { data, error } = await supabase.rpc('get_team_contacts', { p_team_id: teamId });

  if (error) {
    throw error;
  }

  return Array.isArray(data) ? data.map(mapTeamContact).filter((contact): contact is TeamContact => contact !== null) : [];
}

export async function searchTeamContactCandidates(teamId: string, query: string): Promise<TeamContactCandidate[]> {
  if (query.trim().length < 2) {
    return [];
  }

  const { data, error } = await supabase.rpc('search_team_contact_candidates', {
    p_query: query,
    p_team_id: teamId,
  });

  if (error) {
    throw error;
  }

  return Array.isArray(data) ? data.map(mapTeamContactCandidate).filter((candidate): candidate is TeamContactCandidate => candidate !== null) : [];
}

export async function saveTeamContact(
  teamId: string,
  contactId: string | null,
  payload: SaveTeamContactPayload,
): Promise<TeamContact> {
  const { data, error } = await supabase.rpc('save_team_contact', {
    p_contact_id: contactId,
    p_payload: {
      contact_email: payload.contactEmail?.trim() || null,
      contact_phone: payload.contactPhone.trim(),
      display_name: payload.displayName.trim(),
      person_id: payload.personId ?? null,
      team_squad_ids: payload.teamSquadIds,
      user_id: payload.userId ?? null,
    },
    p_team_id: teamId,
  });

  if (error) {
    throw error;
  }

  const mapped = mapTeamContact(data as RpcTeamContact | null);

  if (!mapped) {
    throw new Error('Contato salvo, mas a resposta veio incompleta.');
  }

  return mapped;
}

export async function archiveTeamContact(teamId: string, contactId: string): Promise<void> {
  const { error } = await supabase.rpc('archive_team_contact', {
    p_contact_id: contactId,
    p_team_id: teamId,
  });

  if (error) {
    throw error;
  }
}

function mapTeamContact(row: RpcTeamContact | null): TeamContact | null {
  if (!row?.id || !row.display_name || !row.contact_phone) {
    return null;
  }

  return {
    avatarUrl: row.avatar_url ?? null,
    contactEmail: row.contact_email ?? null,
    contactPhone: row.contact_phone,
    displayName: row.display_name,
    id: row.id,
    personId: row.person_id ?? null,
    squads: Array.isArray(row.squads) ? row.squads.map(mapTeamContactSquad).filter((squad): squad is TeamContactSquadContext => squad !== null) : [],
    userId: row.user_id ?? null,
    username: row.username ?? null,
  };
}

function mapTeamContactSquad(row: RpcTeamContactSquad | null): TeamContactSquadContext | null {
  if (!row?.id || !row.modality || !row.age_category || !row.gender_category) {
    return null;
  }

  return {
    age_category: row.age_category,
    gender_category: row.gender_category,
    id: row.id,
    modality: row.modality,
    name: row.name ?? '',
  };
}

function mapTeamContactCandidate(row: RpcTeamContactCandidate | null): TeamContactCandidate | null {
  if (!row?.team_member_id || !row.person_id) {
    return null;
  }

  return {
    avatarUrl: row.avatar_url ?? null,
    contactPhone: row.contact_phone ?? null,
    displayName: row.display_name ?? null,
    email: row.email ?? null,
    fullName: row.full_name ?? null,
    nickname: row.nickname ?? null,
    personId: row.person_id,
    teamMemberId: row.team_member_id,
    userId: row.user_id ?? null,
    username: row.username ?? null,
  };
}
