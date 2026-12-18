-- Hardening lote H4 (diagnostico 2026-12-17, itens S3, S5 e S6): colunas sensiveis,
-- policies TO public, TRUNCATE e escrita de anon.
--
-- Fora deste lote: persons.birth_date. O app instalado ainda le essa coluna direto
-- (userProfileService.fetchPerson). Este lote cria get_my_person_profile() para o app
-- novo; a revogacao fica no lote H4b, a aplicar depois que a versao nova do app
-- estiver em uso.
--
-- Rollback:
--   grant select on public.players to anon, authenticated;
--   grant select, insert, update on public.team_social_connections, public.person_social_connections to anon, authenticated;
--   grant select, insert, update, delete, truncate, references, trigger on public.social_connection_secrets to anon, authenticated;
--   alter policy ... to public;  (8 policies listadas na secao 3)
--   grant truncate on all tables in schema public to anon, authenticated;
--   grant insert, update, delete on all tables in schema public to anon;
--   alter default privileges for role postgres in schema public grant truncate on tables to anon, authenticated;
--   alter default privileges for role postgres in schema public grant insert, update, delete on tables to anon;
--   drop function if exists public.get_my_person_profile();

-- 1. Colunas sensiveis: SELECT so nas colunas que o app/RPCs de leitura usam.
--    As RPCs SECURITY DEFINER (owner postgres) continuam lendo tudo.
revoke select on public.players from anon, authenticated;
grant select (id, person_id, dominant_foot, profile_completeness_status, merge_status,
              merged_into_player_id, merged_at, created_at, updated_at)
  on public.players to authenticated;

-- access_token_ref/refresh_token_ref: so service_role le e grava.
-- PRE-REQUISITO: publicar antes a Edge Function team-social-instagram que grava a
-- referencia do token com o service role (a versao antiga grava com a sessao do gestor
-- e passaria a receber 42501 ao conectar o Instagram).
-- O app grava somente handle/channel_url/connection_status/publish_events_enabled.
revoke select, insert, update on public.team_social_connections from anon, authenticated;
grant select (id, team_id, platform, handle, channel_url, connection_status, external_account_id,
              token_expires_at, publish_events_enabled, last_validated_at, last_publish_at,
              created_by_user_id, created_at, updated_at)
  on public.team_social_connections to authenticated;
grant insert (team_id, platform, handle, channel_url, connection_status, external_account_id,
              token_expires_at, publish_events_enabled, last_validated_at, created_by_user_id),
      update (team_id, platform, created_by_user_id, handle, channel_url, connection_status,
              external_account_id, token_expires_at,
              publish_events_enabled, last_validated_at)
  on public.team_social_connections to authenticated;

revoke select, insert, update on public.person_social_connections from anon, authenticated;
grant select (id, person_id, platform, handle, channel_url, connection_status, is_visible,
              display_order, last_validated_at, external_account_id, token_expires_at,
              created_by_user_id, created_at, updated_at)
  on public.person_social_connections to authenticated;
grant insert (person_id, platform, handle, channel_url, connection_status, is_visible,
              display_order, last_validated_at, external_account_id, token_expires_at,
              created_by_user_id),
      update (person_id, platform, created_by_user_id, handle, channel_url, connection_status,
              is_visible, display_order,
              last_validated_at, external_account_id, token_expires_at)
  on public.person_social_connections to authenticated;

-- 2. social_connection_secrets: acesso apenas por service_role.
revoke all on public.social_connection_secrets from anon, authenticated;
comment on table public.social_connection_secrets is
  'Acesso apenas via service_role (Edge Functions). RLS habilitada sem policies e intencional.';

-- 3. Policies TO public -> TO authenticated.
alter policy "Team members can read team contacts" on public.team_contacts to authenticated;
alter policy "Team members can read team contact squads" on public.team_contact_squads to authenticated;
alter policy "Users can read their team view preferences" on public.team_view_preferences to authenticated;
alter policy "Users can create their team view preferences" on public.team_view_preferences to authenticated;
alter policy "Users can update their team view preferences" on public.team_view_preferences to authenticated;
alter policy "Users can delete their team view preferences" on public.team_view_preferences to authenticated;
-- (as policies ALL de team_contacts/team_contact_squads ja foram removidas no H3)

-- 4. TRUNCATE nao passa por RLS; anon nao escreve em nenhuma tabela.
revoke truncate on all tables in schema public from anon, authenticated;
revoke insert, update, delete on all tables in schema public from anon;

-- Tabelas novas criadas por postgres nao recebem mais esses privilegios por padrao.
alter default privileges for role postgres in schema public revoke truncate on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke insert, update, delete on tables from anon;

-- 5. Leitura do proprio perfil pessoal (inclui birth_date) sem depender do grant de coluna.
create or replace function public.get_my_person_profile()
returns table (id uuid, full_name text, nickname text, gender text, birth_date date)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.full_name, p.nickname, p.gender::text, p.birth_date
  from public.users u
  join public.persons p on p.id = u.person_id
  where u.id = (select auth.uid())
    and u.deleted_at is null;
$$;

revoke execute on function public.get_my_person_profile() from public, anon;
grant execute on function public.get_my_person_profile() to authenticated;
