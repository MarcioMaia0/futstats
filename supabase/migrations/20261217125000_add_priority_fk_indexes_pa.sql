-- Performance lote P-A (diagnostico 2026-12-17, item P5): indices de FK prioritarios.
--
-- persons.avatar_media_id e teams.crest_media_id entram na policy de leitura de
-- media_assets (EXISTS ... = media_assets.id) e no ON DELETE de midia. Os de matches/
-- match_events/scheduled_matches cobrem as tabelas que crescem com a operacao ao vivo.
-- As FKs *_by_user_id (auditoria) ficam sem indice de proposito: so pesam ao apagar usuario.
--
-- `create index` simples (sem concurrently): a migration roda em transacao e as tabelas
-- sao pequenas (build instantaneo).
--
-- Rollback: drop index if exists public.<nome>; para cada indice abaixo.

create index if not exists idx_persons_avatar_media_id on public.persons (avatar_media_id) where avatar_media_id is not null;
create index if not exists idx_teams_crest_media_id on public.teams (crest_media_id) where crest_media_id is not null;
create index if not exists idx_teams_primary_venue_id on public.teams (primary_venue_id) where primary_venue_id is not null;
create index if not exists idx_matches_opponent_team_id on public.matches (opponent_team_id);
create index if not exists idx_matches_local_opponent_id on public.matches (local_opponent_id);
create index if not exists idx_matches_venue_id on public.matches (venue_id);
create index if not exists idx_match_events_secondary_match_player_id on public.match_events (secondary_match_player_id);
create index if not exists idx_match_events_secondary_match_opponent_player_id on public.match_events (secondary_match_opponent_player_id);
create index if not exists idx_match_events_marking_failure_match_player_id on public.match_events (marking_failure_match_player_id);
create index if not exists idx_scheduled_matches_venue_id on public.scheduled_matches (venue_id);
create index if not exists idx_local_opponents_crest_media_id on public.local_opponents (crest_media_id);
create index if not exists idx_match_opponent_players_photo_media_asset_id on public.match_opponent_players (photo_media_asset_id);
