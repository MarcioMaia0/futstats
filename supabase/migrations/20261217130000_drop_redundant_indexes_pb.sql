-- Performance lote P-B (diagnostico 2026-12-17, item P6): indices duplicados e redundantes.
--
-- Lista calculada do catalogo: indice btree comum (nao unico, sem constraint, sem predicado)
-- cujas colunas sao exatamente o inicio de outro indice btree da mesma tabela. O indice
-- que cobre continua existindo (UNIQUE/constraint ou composto), entao as buscas e os
-- FKs continuam indexados. Menos escrita e menos ruido no advisor.
--
-- Rollback (recria cada indice):
--   CREATE INDEX idx_local_opponents_team_id ON public.local_opponents USING btree (team_id);
--   CREATE INDEX idx_match_attendance_responses_scheduled_match_id ON public.match_attendance_responses USING btree (scheduled_match_id);
--   CREATE INDEX idx_match_opponent_players_match_id ON public.match_opponent_players USING btree (match_id);
--   CREATE INDEX idx_match_players_match_id ON public.match_players USING btree (match_id);
--   CREATE INDEX idx_match_players_positions_match_player_id ON public.match_players_positions USING btree (match_player_id);
--   CREATE INDEX idx_match_staff_match_id ON public.match_staff USING btree (match_id);
--   CREATE INDEX idx_matches_team_id ON public.matches USING btree (team_id);
--   CREATE INDEX idx_media_assets_upload_token ON public.media_assets USING btree (upload_token);
--   CREATE INDEX idx_modality_positions_modality ON public.modality_positions USING btree (modality);
--   CREATE INDEX idx_notifications_recipient_user_id ON public.notifications USING btree (recipient_user_id);
--   CREATE INDEX idx_person_claim_request_notifications_claim_request_id ON public.person_claim_request_notifications USING btree (claim_request_id);
--   CREATE INDEX idx_person_social_connections_person_id ON public.person_social_connections USING btree (person_id);
--   CREATE INDEX idx_player_modalities_player_id ON public.player_modalities USING btree (player_id);
--   CREATE INDEX idx_player_positions_player_id ON public.player_positions USING btree (player_id);
--   CREATE INDEX idx_players_person_id ON public.players USING btree (person_id);
--   CREATE INDEX idx_scheduled_matches_team_id ON public.scheduled_matches USING btree (team_id);
--   CREATE INDEX idx_team_contact_squads_contact_id ON public.team_contact_squads USING btree (team_contact_id);
--   CREATE INDEX idx_team_modalities_team_id ON public.team_modalities USING btree (team_id);
--   CREATE INDEX idx_team_player_frame_defaults_team_id ON public.team_player_frame_defaults USING btree (team_id);
--   CREATE INDEX idx_team_presidency_election_votes_election_id ON public.team_presidency_election_votes USING btree (election_id);
--   CREATE INDEX idx_team_social_connections_team_id ON public.team_social_connections USING btree (team_id);
--   CREATE INDEX idx_team_squad_player_frame_positions_assignment_id ON public.team_squad_player_frame_positions USING btree (team_squad_player_frame_assignment_id);
--   CREATE INDEX idx_team_squads_team_id ON public.team_squads USING btree (team_id);
--   CREATE INDEX idx_team_view_preferences_user_id ON public.team_view_preferences USING btree (user_id);
--   CREATE INDEX idx_teams_slug ON public.teams USING btree (slug);
--   CREATE INDEX idx_users_person_id ON public.users USING btree (person_id);
--   CREATE INDEX idx_users_username ON public.users USING btree (username);

drop index if exists public.idx_local_opponents_team_id;  -- prefix, coberto por idx_local_opponents_team_search
drop index if exists public.idx_match_attendance_responses_scheduled_match_id;  -- prefix, coberto por uq_match_attendance_responses_scheduled_match_team_member
drop index if exists public.idx_match_opponent_players_match_id;  -- prefix, coberto por idx_match_opponent_players_shirt_number
drop index if exists public.idx_match_players_match_id;  -- prefix, coberto por idx_match_players_match_id_is_starter
drop index if exists public.idx_match_players_positions_match_player_id;  -- prefix, coberto por uq_match_players_positions_match_player_modality_position
drop index if exists public.idx_match_staff_match_id;  -- prefix, coberto por uq_match_staff_match_team_role
drop index if exists public.idx_matches_team_id;  -- prefix, coberto por idx_matches_team_id_status
drop index if exists public.idx_media_assets_upload_token;  -- duplicate, coberto por media_assets_upload_token_key
drop index if exists public.idx_modality_positions_modality;  -- prefix, coberto por uq_modality_positions_modality_code
drop index if exists public.idx_notifications_recipient_user_id;  -- prefix, coberto por idx_notifications_recipient_status_created_at
drop index if exists public.idx_person_claim_request_notifications_claim_request_id;  -- prefix, coberto por uq_person_claim_request_notifications_recipient
drop index if exists public.idx_person_social_connections_person_id;  -- prefix, coberto por uq_person_social_connections_person_platform
drop index if exists public.idx_player_modalities_player_id;  -- prefix, coberto por uq_player_modalities_player_modality
drop index if exists public.idx_player_positions_player_id;  -- prefix, coberto por uq_player_positions_player_modality_position
drop index if exists public.idx_players_person_id;  -- duplicate, coberto por players_person_id_key
drop index if exists public.idx_scheduled_matches_team_id;  -- prefix, coberto por idx_scheduled_matches_team_id_match_date
drop index if exists public.idx_team_contact_squads_contact_id;  -- prefix, coberto por uq_team_contact_squads_contact_squad
drop index if exists public.idx_team_modalities_team_id;  -- prefix, coberto por uq_team_modalities_team_modality
drop index if exists public.idx_team_player_frame_defaults_team_id;  -- prefix, coberto por uq_team_player_frame_defaults_team_player_modality
drop index if exists public.idx_team_presidency_election_votes_election_id;  -- prefix, coberto por uq_team_presidency_election_votes_election_voter
drop index if exists public.idx_team_social_connections_team_id;  -- prefix, coberto por uq_team_social_connections_team_platform
drop index if exists public.idx_team_squad_player_frame_positions_assignment_id;  -- prefix, coberto por uq_team_squad_player_frame_positions_assignment_position
drop index if exists public.idx_team_squads_team_id;  -- prefix, coberto por idx_team_squads_team_id_modality
drop index if exists public.idx_team_view_preferences_user_id;  -- prefix, coberto por uq_team_view_preferences_user_team
drop index if exists public.idx_teams_slug;  -- duplicate, coberto por teams_slug_key
drop index if exists public.idx_users_person_id;  -- duplicate, coberto por users_person_id_key
drop index if exists public.idx_users_username;  -- duplicate, coberto por users_username_key
