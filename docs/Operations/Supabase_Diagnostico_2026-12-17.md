---
title: Diagnostico Supabase - Performance e Seguranca
status: Draft
version: 1.0.0
owner: Product Architecture
last_update: 2026-12-17
related_documents:
  - ./Supabase_Hardening_Phase_6.md
  - ../Release_1_0/Open_Issues.md
  - ../Release_1_0/Current_Project_Status.md
---

# Diagnostico Supabase - Performance e Seguranca (2026-12-17)

## Escopo e metodo

- Projeto remoto `vjivzajsnbhunnbacrgh`, PostgreSQL 17.6.
- Acesso via Supabase MCP em modo `read_only=true`. Validacao: `select current_database(), current_user` retornou `postgres` / `supabase_read_only_user`, com `transaction_read_only = on`.
- **Nada foi alterado no banco.** Todo o SQL abaixo e proposta, nao foi executado.
- Fontes: `get_advisors` (security e performance), catalogo (`pg_policies`, `pg_proc`, `pg_index`, `has_*_privilege`), `pg_stat_user_tables`/`pg_stat_user_indexes` (stats desde 2026-06-30), `extensions.pg_stat_statements` e `EXPLAIN (ANALYZE, BUFFERS)` apenas em `SELECT`.
- Limitacoes:
  - O usuario read-only tem `BYPASSRLS` e nao pode assumir o papel `authenticated`. Os EXPLAINs medem a consulta sem RLS. O custo das policies foi inferido do `pg_stat_statements`.
  - Ele tambem nao tem `EXECUTE` nas RPCs. Por isso o corpo de `get_team_scheduled_matches` foi reproduzido manualmente no EXPLAIN.
  - O volume de dados e pequeno (maior tabela com 204 linhas). Achados de "indice nao usado" devem ser lidos com cautela.

## Resumo executivo

| # | Prioridade | Tema | Achado |
|---|---|---|---|
| S1 | **Alta** | Seguranca | Qualquer usuario logado pode trocar o proprio `users.person_id` via REST e "assumir" uma das 63 pessoas operacionais, sem passar pelo fluxo de claim |
| S2 | **Alta** | Seguranca | Gestores (DIRECTOR) podem escrever direto em `user_team_roles`, `team_presidency_election_votes`, `team_members` etc. via REST, sem passar pelas RPCs. Isso permite se autopromover a PRESIDENT ou forjar votos |
| P1 | **Alta** | Performance | As 73 imagens de `media_assets` estao gravadas como base64 (`data:image/jpeg;base64,...`) em `public_url`, com media de 71 KB e maximo de 186 KB. Isso infla `get_team_scheduled_matches` (~2,7 MB de avatares para um time) e as notificacoes |
| M1 | **Alta** | Migrations | `20260801200000_add_team_geolocation_search` **nao foi aplicada** no remoto, mas o app chama `search_teams_by_location` (`teamService.ts:678`) |
| S3 | Media | Seguranca | `persons`, `players` e `team_social_connections` sao legiveis por qualquer logado, com colunas sensiveis (`birth_date`, `height_cm`, `weight_kg`, `access_token_ref`, `refresh_token_ref`) |
| P2 | Media | Performance | O cron `* * * * *` do push processor e a maior carga do banco (~3.900 s acumulados, 73% do tempo total) |
| P3 | Media | Performance | `get_team_scheduled_matches`: 125 ms de planejamento por chamada (funcao SQL nao inlinavel), sem filtro de data, media de 75 ms e maximo de 2 s |
| P4 | Media | Performance | 35 policies com `auth.uid()` reavaliado por linha (initplan) e 45 combinacoes de policies permissivas sobrepostas |
| P5 | Media | Performance | 38 FKs sem indice, incluindo `persons.avatar_media_id` e `teams.crest_media_id`, usadas na policy de leitura de `media_assets` |
| S4 | Media | Seguranca | Protecao contra senhas vazadas (HaveIBeenPwned) desativada no Auth |
| P6 | Baixa | Performance | 5 indices duplicados de constraints `UNIQUE` e cerca de 30 indices prefixo-redundantes |
| P7 | Baixa | Performance | `bootstrap_current_user` faz `UPDATE users` em todo boot, mesmo sem mudanca, e o app chama `get_me` em seguida |
| S5 | Baixa | Seguranca | Policies `TO public` em `team_contacts`, `team_contact_squads` e `team_view_preferences`, e `TRUNCATE` concedido a `anon`/`authenticated` |
| S6 | Baixa | Seguranca | `social_connection_secrets` com RLS e sem policies (decisao pendente do Open Issues) |
| S7 | Baixa | Seguranca | 79 funcoes `SECURITY DEFINER` com `search_path=public` sem `pg_temp` no fim |
| M2 | Media | Migrations | 10 migrations so no remoto e 10 so no local. O historico nao e reproduzivel |

---

## 1. Advisors do Supabase

### 1.1 Security (4 tipos)

| Lint | Nivel | Qtde | Observacao |
|---|---|---|---|
| `authenticated_security_definer_function_executable` | WARN | 64 | Todas as RPCs pos-login chamadas pelo app. E esperado no desenho atual (RPC + `SECURITY DEFINER`), mas cada uma precisa validar `auth.uid()` e o papel internamente. Inclui helpers que o app nao precisa chamar direto: `is_app_admin(uuid)`, `is_team_member`, `is_team_manager`, `can_manage_team_history_consolidations`, `archive_join_request_operational_notifications`, `seed_match_live_events` |
| `anon_security_definer_function_executable` | WARN | 2 | `check_username_availability` e `resolve_login_identifier`. Sao intencionais (pre-login), conforme a Fase 6 |
| `auth_leaked_password_protection` | WARN | 1 | Ver S4 |
| `rls_enabled_no_policy` | INFO | 1 | `social_connection_secrets` (ver S6) |

Remediacao: <https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable>, <https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection>

### 1.2 Performance (4 tipos)

| Lint | Nivel | Qtde |
|---|---|---|
| `unindexed_foreign_keys` | INFO | 38 FKs em 24 tabelas |
| `auth_rls_initplan` | WARN | 35 policies em 18 tabelas |
| `multiple_permissive_policies` | WARN | 45 combinacoes de papel e acao em 31 tabelas |
| `unused_index` | INFO | 103 indices |

O detalhamento esta nas secoes 2 e 3. Remediacao: <https://supabase.com/docs/guides/database/database-linter?lint=0001_unindexed_foreign_keys>, <https://supabase.com/docs/guides/database/database-linter?lint=0003_auth_rls_initplan>, <https://supabase.com/docs/guides/database/database-linter?lint=0006_multiple_permissive_policies>

---

## 2. Achados de seguranca

### S1 - Alta - Sequestro de identidade via `users.person_id`

**Problema.** A policy `Users can update themselves` (`UPDATE`, `id = auth.uid() OR is_app_admin()`) nao restringe colunas, e `authenticated` tem `UPDATE` na tabela inteira. Nao ha trigger em `users` alem de `touch_updated_at`. Um usuario logado pode mandar `PATCH /rest/v1/users?id=eq.<seu_id>` com `{"person_id": "<pessoa operacional>"}`. A partir dai, `is_team_member()` (que faz join `users.person_id = team_members.person_id`) passa a trata-lo como membro de qualquer time em que aquela pessoa esteja.

**Evidencia.**
```sql
select has_column_privilege('authenticated','public.users','person_id','UPDATE');   -- true
select has_column_privilege('authenticated','public.users','deleted_at','UPDATE');  -- true
select count(*) from persons p where not exists (select 1 from users u where u.person_id = p.id); -- 63
```
`persons` tambem e legivel por qualquer logado (`Authenticated users can read persons`, `qual = true`), entao os IDs sao faceis de descobrir. A constraint `users_person_id_key` so impede assumir uma pessoa que ja tem usuario.

**Impacto.** Desvia todo o fluxo de reivindicacao de historico (claim + aprovacao + auditoria). Da acesso de leitura a elenco, agenda, contatos (telefone e e-mail) e presenca de qualquer time em que a pessoa estiver. A mesma brecha permite alterar `deleted_at`, `terms_accepted_at`, `username` (sem a checagem de reservados) e `contact_phone`.

**Correcao sugerida.** O app so faz update direto de `users.avatar_url` (`identityService.ts:63`). O resto passa por RPC.
```sql
revoke update on public.users from authenticated, anon;
grant update (avatar_url) on public.users to authenticated;
-- opcional (defesa em profundidade): trigger que bloqueia mudanca de person_id fora de RPC
```
**Risco de aplicar.** Baixo. Pode quebrar algum update direto em `users` que nao apareceu no grep de `apps/mobile/src`; validar o upload de avatar. Reversivel com `grant update on public.users to authenticated`.

### S2 - Alta - Escrita direta em tabelas de governanca e operacao

**Problema.** Varias tabelas tem policy `FOR ALL` para gestores (`is_team_manager` = DIRECTOR ou PRESIDENT). Isso libera `INSERT`/`UPDATE`/`DELETE` direto via REST, sem as validacoes das RPCs. As RPCs sao `SECURITY DEFINER` com owner `postgres` (`rolbypassrls = true`), entao nao dependem dessas policies.

Casos criticos confirmados:
- `user_team_roles` (`Team managers can manage team roles`): um DIRECTOR pode inserir `role = 'PRESIDENT'` para si ou revogar o presidente (`revoked_at`). O trigger `prevent_invalid_active_role_conflicts` so impede conflito de papeis, nao checa quem concede.
- `team_presidency_election_votes` (`Team directors can manage ... votes`): o trigger `ensure_team_presidency_election_vote_valid` **nao compara `voter_team_member_id` com `auth.uid()`**. Um diretor pode gravar votos em nome de outros membros.
- `team_members`, `team_players`, `matches`, `scheduled_matches`, `match_*`, `team_squad_*_assignments`, `team_contacts`, `team_presidency_elections`, `local_opponents`, `team_player_frame_defaults`: escrita direta sem as regras das RPCs.
- `team_join_requests` (`Users can create their join requests`): `INSERT` direto so checa `requester_user_id`. Permite inserir com qualquer `status` e escapar das validacoes de `create_team_join_request`.
- `teams` (`Team creators can insert teams`): `INSERT` direto escapa de `create_team`, que cria o presidente.

**Evidencia.** `pg_policies` (secao 3.1). O grep de `.insert/.update/.upsert/.delete` em `apps/mobile/src` mostra que o app **so** escreve direto em: `users` (avatar), `media_assets`, `team_squad_players`, `team_squads`, `team_modalities`, `team_settings`, `teams` (update), `venues`, `team_social_connections` e `team_view_preferences`.

**Correcao sugerida.** Trocar `FOR ALL` por `FOR SELECT` nas tabelas que o app so escreve via RPC. Isso tambem elimina boa parte do `multiple_permissive_policies`. Exemplo para um lote:
```sql
-- user_team_roles
drop policy "Team managers can manage team roles" on public.user_team_roles;
drop policy "Users can read their team roles" on public.user_team_roles;
create policy "Users and managers can read team roles" on public.user_team_roles
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_team_manager(team_id));

-- team_presidency_election_votes
drop policy "Team directors can manage team presidency election votes" on public.team_presidency_election_votes;
-- mantem apenas "Team members can read team presidency election votes" (SELECT)

-- team_join_requests: so via RPC
drop policy "Users can create their join requests" on public.team_join_requests;
drop policy "Team managers can update join requests" on public.team_join_requests;

-- teams: criacao so via create_team
drop policy "Team creators can insert teams" on public.teams;

-- padrao para team_members, team_players, matches, scheduled_matches, match_players,
-- match_players_positions, match_staff, match_events, match_opponent_players,
-- match_attendance_responses, team_presidency_elections, local_opponents,
-- team_squad_player_frame_assignments, team_squad_player_frame_positions,
-- team_squad_staff_assignments, team_squad_staff_frame_assignments,
-- team_player_frame_defaults, team_contacts, team_contact_squads:
--   drop policy "Team managers can manage <X>" on public.<X>;
--   e, se o gestor nao estiver coberto pela policy de leitura, criar uma unica policy SELECT:
--   using (public.is_team_member(team_id) or public.is_team_manager(team_id))
```
Complemento: no trigger de voto, exigir que `voter_team_member_id` pertenca a `auth.uid()` quando a chamada nao vier de RPC interna.

**Risco de aplicar.** Medio. Se algum fluxo ainda grava direto nessas tabelas (por exemplo pre-jogo ou prototipo ao vivo), ele passa a falhar com erro de RLS. Mitigacao: aplicar por tabela, rodar a regressao da Fase 6 (aprovacao de solicitacao, elenco, eleicao, agenda) e reverter com `create policy` se preciso.

### S3 - Media - Exposicao de colunas sensiveis para qualquer usuario logado

**Problema e evidencia.**
- `persons`: `qual = true`, inclui `birth_date` e `gender`.
- `players`: `qual = true`, inclui `birth_date`, `height_cm` e `weight_kg`.
- `team_social_connections`: `qual = true`, inclui `access_token_ref`, `refresh_token_ref` e `external_account_id` (0 linhas hoje).
- `person_social_connections` (visiveis): mesmas colunas de token.
- `users` (`Team members can read roster user profiles`): colegas de time leem `contact_phone`. Pode ser intencional, ver Open Issues "nivel de exposicao publica do elenco".

O app seleciona colunas explicitas e nao pede nenhuma das sensiveis: `personPlayerSearchService.ts`, `teamRosterService.ts`, `teamSocialConnectionsService.ts:40`.

**Impacto.** LGPD: data de nascimento e dados fisicos de todas as pessoas do app ficam enumeraveis por qualquer conta.

**Correcao sugerida (column privileges).**
```sql
revoke select on public.persons from authenticated;
grant select (id, full_name, nickname, avatar_media_id, search_name, gender, merge_status,
              merged_into_person_id, merged_at, created_at, updated_at) on public.persons to authenticated;

revoke select on public.players from authenticated;
grant select (id, person_id, dominant_foot, profile_completeness_status, merge_status,
              merged_into_player_id, merged_at, created_at, updated_at) on public.players to authenticated;

revoke select on public.team_social_connections from authenticated;
grant select (id, team_id, platform, handle, channel_url, connection_status, external_account_id,
              token_expires_at, publish_events_enabled, last_validated_at, last_publish_at,
              created_at, updated_at) on public.team_social_connections to authenticated;
-- o app usa upsert em team_social_connections: manter insert/update conforme a necessidade
```
**Risco de aplicar.** Medio. Qualquer `select('*')` nessas tabelas passa a dar erro 42501. Revisar tambem `TeamMatchLiveScreen.tsx:3208` e o `.from('persons')` de `userProfileService.ts:146` antes. As RPCs nao sao afetadas.

### S4 - Media - Leaked password protection desativada

Habilitar em Dashboard > Authentication > Providers > Email > *Prevent use of leaked passwords*. Nao exige SQL. Risco baixo: so afeta novas senhas e trocas.

### S5 - Baixa - Policies `TO public` e `TRUNCATE` para `anon`/`authenticated`

- `team_contacts`, `team_contact_squads` e `team_view_preferences` usam `roles = {public}`. Na pratica `anon` recebe erro, porque nao tem `EXECUTE` em `is_team_member`, mas o correto e `TO authenticated`. Isso tambem reduz o ruido do advisor (6 papeis listados).
- `anon` e `authenticated` tem `SELECT/INSERT/UPDATE/DELETE/TRUNCATE` em **todas** as 48 tabelas (`has_table_privilege`). E o padrao do Supabase e a RLS protege as quatro primeiras, mas **RLS nao se aplica a `TRUNCATE`**. O PostgREST nao expoe `TRUNCATE`, entao e so defesa em profundidade.
```sql
alter policy "Team members can read team contacts" on public.team_contacts to authenticated;
alter policy "Team managers can manage team contacts" on public.team_contacts to authenticated;
alter policy "Team members can read team contact squads" on public.team_contact_squads to authenticated;
alter policy "Team managers can manage team contact squads" on public.team_contact_squads to authenticated;
alter policy "Users can read their team view preferences" on public.team_view_preferences to authenticated;
alter policy "Users can create their team view preferences" on public.team_view_preferences to authenticated;
alter policy "Users can update their team view preferences" on public.team_view_preferences to authenticated;
alter policy "Users can delete their team view preferences" on public.team_view_preferences to authenticated;

revoke truncate on all tables in schema public from anon, authenticated;
revoke insert, update, delete on all tables in schema public from anon;  -- anon nao escreve em nada hoje
```
Risco: baixo.

### S6 - Baixa - `social_connection_secrets` sem policies

Hoje esta inacessivel via API (RLS sem policy = nega tudo), mas `anon`/`authenticated` mantem grants de tabela. Recomendacao: tornar a decisao explicita.
```sql
revoke all on public.social_connection_secrets from anon, authenticated;
comment on table public.social_connection_secrets is 'Acesso apenas via service_role/RPC interna. RLS sem policies e intencional.';
```
Risco: nulo (0 linhas, app nao le).

### S7 - Baixa - `search_path` sem `pg_temp`

Todas as 118 funcoes `SECURITY DEFINER` tem `search_path` fixo (o advisor de "mutable search_path" ja nao aparece, entao a Fase 6 funcionou). Porem 79 usam `search_path=public` sem `pg_temp` no fim. Quando `pg_temp` nao esta listado, o Postgres o consulta **primeiro** para tabelas. So e exploravel por quem consegue rodar SQL arbitrario (nao e o caso via PostgREST).
```sql
-- gerar os ALTERs (revisar antes de aplicar):
select format('alter function public.%I(%s) set search_path = public, pg_temp;', p.proname, pg_get_function_identity_arguments(p.oid))
from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prosecdef
  and array_to_string(p.proconfig, ',') = 'search_path=public';
```
Risco: baixo. Atencao a `bootstrap_current_user` (`public, auth, extensions`) e `complete_my_profile` (`public, auth`), que devem manter os schemas extras.

Observacao: `check_username_availability` tem `EXECUTE` para `PUBLIC` (os outros pre-login so tem para `anon`). E aceitavel, mas para alinhar: `revoke execute ... from public; grant execute ... to anon, authenticated;`.

---

## 3. RLS - detalhamento de performance

### 3.1 Estado geral

- 48 tabelas em `public`, **todas com RLS ativa**. Nenhuma com `FORCE RLS`. Apenas `social_connection_secrets` nao tem policies.
- `notification_push_outbox`: 4 policies `false` (bloqueio total), correto.

### P4a - Media - `auth.uid()` / `is_app_admin()` por linha (35 policies)

Tabelas: `users`, `user_preferences`, `notifications`, `media_assets` (6), `team_view_preferences` (4), `user_push_tokens` (3), `person_claim_*` (4), `person_social_connections`, `player_positions`, `player_modalities`, `venues`, `teams`, `user_team_roles`, `team_join_requests` (2) e `match_attendance_responses`.

**Correcao (padrao).**
```sql
alter policy "Users can read their notifications" on public.notifications
  using ((recipient_user_id = (select auth.uid())) or (select public.is_app_admin()));
alter policy "Users can update their notifications" on public.notifications
  using ((recipient_user_id = (select auth.uid())) or (select public.is_app_admin()))
  with check ((recipient_user_id = (select auth.uid())) or (select public.is_app_admin()));
-- repetir para as demais policies listadas pelo advisor auth_rls_initplan
```
`is_team_member(team_id)` e `is_team_manager(team_id)` dependem da linha e nao podem virar initplan. Mas os dois chamam `is_app_admin()` (consulta a `app_admins`) a cada linha: `app_admins` tem 140.501 `idx_scan` com 1 linha. Melhoria opcional: reescrever o filtro com `team_id in (select public.my_team_ids())`, uma funcao `STABLE` que devolve os times do usuario uma vez.

**Risco.** Baixo. A semantica e identica. Validar login, notificacoes e tema pessoal.

### P4b - Media - Policies permissivas sobrepostas (45)

Padrao dominante: `Team managers can manage X` (ALL) + `Team members can read X` (SELECT), avaliadas juntas em todo `SELECT`. A correcao do item **S2** remove a maioria. Nas tabelas que o app escreve direto (`team_squads`, `team_squad_players`, `team_modalities`, `team_settings`, `team_social_connections`), separar a policy ALL em `INSERT`/`UPDATE`/`DELETE` e deixar uma unica policy `SELECT`:
```sql
drop policy "Team managers can manage team squads" on public.team_squads;
create policy "Team managers can insert team squads" on public.team_squads for insert to authenticated with check (public.is_team_manager(team_id));
create policy "Team managers can update team squads" on public.team_squads for update to authenticated using (public.is_team_manager(team_id)) with check (public.is_team_manager(team_id));
create policy "Team managers can delete team squads" on public.team_squads for delete to authenticated using (public.is_team_manager(team_id));
-- "Team members can read team squads" (SELECT) ja cobre o gestor
```
Casos especificos:
- `app_admins`: remover `App admins can read app admins`, que ja esta coberta pela ALL.
- `media_assets`: 3 policies SELECT sobrepostas. `Users can read own media assets, public team crests or public p` ja libera o avatar de **qualquer** pessoa, o que torna redundante `Team members can read roster person avatar media` (com join triplo). Consolidar em uma so policy.
- `match_attendance_responses`: `Team members can upsert own attendance` e `FOR ALL`. O app usa a RPC `respond_scheduled_match_attendance`, entao pode ser removida (ver S2).

**Risco.** Medio (mesmo do S2). Aplicar por tabela, com regressao.

---

## 4. Indices

### P5 - Media - FKs sem indice (38)

Lista do advisor (FK -> coluna):
- `app_admins.granted_by_user_id`
- `local_opponents.created_by_user_id`, `crest_media_id`
- `match_attendance_responses.confirmed_no_show_by_user_id`, `responded_by_user_id`
- `match_events.created_by_user_id`, `marking_failure_match_player_id`, `secondary_match_opponent_player_id`, `secondary_match_player_id`
- `match_opponent_players.photo_media_asset_id`, `removed_by_user_id`
- `match_players.removed_by_user_id`
- `match_staff.created_by_user_id`
- `matches.cancelled_by_user_id`, `created_by_user_id`, `local_opponent_id`, `opponent_team_id`, `venue_id`
- `person_social_connections.created_by_user_id`
- **`persons.avatar_media_id`** (FK `fk_avatar_media`)
- `scheduled_matches.cancelled_by_user_id`, `confirmed_by_user_id`, `created_by_user_id`, `venue_id`
- `team_contacts.created_by_user_id`
- `team_join_requests.responded_by_user_id`
- `team_modalities`, `team_player_frame_defaults`, `team_social_connections`, `team_squad_player_frame_assignments`, `team_squad_players`, `team_squad_staff_assignments`, `team_squad_staff_frame_assignments`, `team_squads`: `created_by_user_id`
- **`teams.crest_media_id`**, `teams.primary_venue_id`
- `user_team_roles.granted_by_user_id`
- `venues.created_by_user_id`

**Prioridade dentro do lote.** `persons.avatar_media_id` e `teams.crest_media_id` sao usados na policy de leitura de `media_assets` (`EXISTS ... WHERE crest_media_id = media_assets.id`) e em `ON DELETE` de media. A consulta `media_assets ... id = ANY($1)` tem media de 24,6 ms em 1.686 chamadas. Depois vem os FKs de `matches`/`match_events` (tabelas que vao crescer com a operacao ao vivo). As colunas `*_by_user_id` so importam para deletar usuarios (podem ir num lote final ou ser ignoradas).
```sql
create index concurrently if not exists idx_persons_avatar_media_id on public.persons (avatar_media_id) where avatar_media_id is not null;
create index concurrently if not exists idx_teams_crest_media_id on public.teams (crest_media_id) where crest_media_id is not null;
create index concurrently if not exists idx_teams_primary_venue_id on public.teams (primary_venue_id) where primary_venue_id is not null;
create index concurrently if not exists idx_matches_opponent_team_id on public.matches (opponent_team_id);
create index concurrently if not exists idx_matches_local_opponent_id on public.matches (local_opponent_id);
create index concurrently if not exists idx_matches_venue_id on public.matches (venue_id);
create index concurrently if not exists idx_match_events_secondary_match_player_id on public.match_events (secondary_match_player_id);
create index concurrently if not exists idx_match_events_secondary_match_opponent_player_id on public.match_events (secondary_match_opponent_player_id);
create index concurrently if not exists idx_match_events_marking_failure_match_player_id on public.match_events (marking_failure_match_player_id);
create index concurrently if not exists idx_scheduled_matches_venue_id on public.scheduled_matches (venue_id);
create index concurrently if not exists idx_local_opponents_crest_media_id on public.local_opponents (crest_media_id);
create index concurrently if not exists idx_match_opponent_players_photo_media_asset_id on public.match_opponent_players (photo_media_asset_id);
```
**Risco.** Baixo. Com o volume atual o build e instantaneo. Atencao: `create index concurrently` **nao roda dentro de transacao**. Via `apply_migration` do MCP, usar `create index` simples (as tabelas sao minusculas) ou aplicar pelo SQL editor.

### P6 - Baixa - Indices duplicados e redundantes

**Duplicados exatos** (indice comum com as mesmas colunas de uma constraint `UNIQUE`):

| Tabela | Remover | Mantido |
|---|---|---|
| `media_assets` | `idx_media_assets_upload_token` | `media_assets_upload_token_key` |
| `players` | `idx_players_person_id` | `players_person_id_key` |
| `teams` | `idx_teams_slug` | `teams_slug_key` |
| `users` | `idx_users_username` | `users_username_key` |
| `users` | `idx_users_person_id` | `users_person_id_key` |

```sql
drop index if exists public.idx_media_assets_upload_token;
drop index if exists public.idx_players_person_id;
drop index if exists public.idx_teams_slug;
drop index if exists public.idx_users_username;
drop index if exists public.idx_users_person_id;
```

**Prefixo-redundantes** (cerca de 30, nao-unicos, cobertos pela coluna lider de outro indice). Exemplos:
- `idx_scheduled_matches_team_id`, coberto por 4 compostos iniciados em `team_id`
- `idx_matches_team_id`
- `idx_match_players_match_id`
- `idx_team_squads_team_id`
- `idx_team_modalities_team_id`
- `idx_player_positions_player_id`
- `idx_player_modalities_player_id`
- `idx_team_view_preferences_user_id`
- `idx_notifications_recipient_user_id` (coberto por `idx_notifications_recipient_status_created_at`)
- `idx_person_social_connections_person_id`
- `idx_team_contact_squads_contact_id`
- `idx_team_presidency_election_votes_election_id`
- `idx_team_squad_player_frame_positions_assignment_id`

**Nao usados** (103 nao-unicos com `idx_scan = 0` desde 2026-06-30, total de 1,5 MB). Com tabelas de 1 a 200 linhas, o planner sempre prefere seq scan, entao "nao usado" aqui **nao e evidencia** de inutilidade. Recomendacao: remover so os duplicados exatos e os prefixo-redundantes. Reavaliar o resto quando houver volume real (por exemplo, mais de 10 mil partidas).

**Risco.** Baixo. Reversivel recriando o indice.

### Tamanho das tabelas (top, incluindo TOAST)

| Tabela | Linhas | Tabela | Indices | Obs. |
|---|---|---|---|---|
| `media_assets` | 73 | 5,4 MB (5,3 MB TOAST) | 80 kB | base64 inline (P1) |
| `notifications` | 62 | 1,2 MB | 80 kB | `payload` com base64 (P1) |
| `notification_push_outbox` | 29 | 1,0 MB | 64 kB | 587 mil `idx_scan` (P2) |
| `person_claim_requests` | 2 | 264 kB | 192 kB | snapshots JSON |
| demais | < 204 | <= 56 kB | <= 208 kB | Os indices sao maiores que as tabelas em quase todas |

Banco total: 149 MB (a maior parte e schema do Supabase, `net._http_response` e WAL).

---

## 5. Funcoes e RPCs

### P1 - Alta - Imagens base64 em `media_assets.public_url`

**Evidencia.**
```sql
select count(*) total, count(*) filter (where public_url like 'data:%') data_uri from media_assets; -- 73 / 73
-- avg pg_column_size(public_url) = 71.002 bytes; max = 186.570
-- notifications.payload: avg 17.337 bytes; max 170.780; 5 MATCH_REMINDER e 2 CLAIM_APPROVED com 'data:image'
-- time 556697f3...: 53 membros ativos, 46 com avatar -> 2,7 MB de avatares
```
`get_team_scheduled_matches` monta `attendance_groups` com `avatar_url = media_assets.public_url` para **cada membro elegivel de cada compromisso**. Para o time 556697f3 isso da cerca de 2,7 MB de JSON por compromisso, o que explica o `max_exec_time` de 2.003 ms. O mesmo acontece com `get_my_notifications` (payload com avatar embutido) e com `get_match_lineup`.

**Impacto.** Latencia e consumo de dados moveis no app, CPU de serializacao JSON no banco e egress. Cresce linearmente com elenco e compromissos.

**Correcao sugerida (arquitetural, em fases).**
1. Novas midias passam a ir para o Supabase Storage (o bucket `user-avatars` ja existe), e `public_url` guarda so a URL. Ajustar `temporaryUploadService.ts:44` e `teamService.ts:933`.
2. Script de migracao dos 73 registros existentes (fora do escopo deste diagnostico; exige upload pelo service role).
3. Enquanto isso, nas RPCs de lista, devolver `avatar_media_id` em vez de `public_url` e deixar o app buscar e cachear a imagem sob demanda.
4. Parar de copiar avatar para `notifications.payload`.

**Risco.** Medio. Envolve app e dados. Fazer em branch, com fallback que aceite `data:` e `https:` durante a transicao.

### P3 - Media - `get_team_scheduled_matches`

**Evidencia (`pg_stat_statements`).** 1.375 chamadas, media de 75,2 ms, maximo de 2.003 ms, total de 103 s: a RPC mais cara do app.

**EXPLAIN (ANALYZE, BUFFERS)** do corpo, para o time 18d072e3 (1 compromisso, 18 elegiveis, sem avatares):
```text
Planning Time: 124.962 ms   (Buffers: shared hit=2160)
Execution Time: 42.986 ms   (Buffers: shared hit=232)
```
- O **planejamento custa 3 vezes a execucao**. A funcao e `LANGUAGE sql` + `SECURITY DEFINER`, entao nunca e inlinada, e no PG17 funcoes SQL nao reaproveitam plano entre chamadas.
- Nao ha filtro de periodo: a RPC devolve **todo** o historico nao cancelado, com laterais por compromisso (contato, presenca e partidas vinculadas). O custo cresce com o historico.
- `to_jsonb(sm)` e `to_jsonb(m)` devolvem todas as colunas de `scheduled_matches` e `matches`.
- Join `eligible x team_members` via Nested Loop com `Rows Removed by Join Filter: 1107` (aceitavel hoje).

**Correcao sugerida.**
```sql
-- 1) Converter para plpgsql: o plano fica em cache por sessao do PostgREST.
-- 2) Adicionar janela e limite (com default compativel com o app atual):
create or replace function public.get_team_scheduled_matches(
  p_team_id uuid, p_include_cancelled boolean default false,
  p_from_date date default (current_date - 30), p_limit int default 50)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_team_member(p_team_id) then return '[]'::jsonb; end if;
  return (
    -- mesmo corpo, com: and sm.match_date >= p_from_date ... order by ... limit p_limit
    -- e avatar_media_id no lugar de avatar.public_url (P1)
  );
end $$;
```
**Risco.** Medio. Mudanca de assinatura: criar a nova versao sem dropar a antiga, ajustar `teamScheduleService.ts:138` e depois revogar a antiga. A janela de datas muda o que a Agenda mostra: precisa de decisao de produto.

### `apply_match_operation_command` e RPCs de partida

126 chamadas de RPCs com `p_match_id`, media de 48 ms (provavelmente `get_match_lineup`/`get_match_live_events`, que tambem embutem crests e avatares). `apply_match_operation_command` (5,9 kB, plpgsql, `search_path=public, pg_temp`) aparece com poucas chamadas. Sem gargalo mensuravel ainda. Recomendacao: aplicar P1 antes de ligar a operacao ao vivo real.

### RPCs de join request e claim

- `get_team_join_request_queue(p_team_id, p_status)`: 5.943 chamadas, 8 ms de media. E a RPC mais **frequente** do app, chamada cerca de 2,4 vezes por boot, o que sugere polling. Avaliar cache ou Realtime no app.
- `get_received_person_claim_requests(p_status)`: 4.686 chamadas, 10,2 ms de media. Mesmo padrao.
- `get_my_notifications`: 1.479 chamadas, 12,2 ms de media, inflado pelos payloads base64.

### P7 - Baixa - `bootstrap_current_user` + `get_me`

`bootstrap_current_user` (2.461 chamadas, 33 ms de media) sempre executa `UPDATE public.users SET ... = coalesce(...)`, mesmo quando nada muda. Isso gera tupla morta e WAL a cada boot. Alem disso, devolve `get_me()`, mas o app chama `get_me` de novo (2.445 chamadas, `identityService.ts:14` e `:142`).
```sql
update public.users set ...
where id = auth.uid()
  and (username is null or display_name is null or avatar_url is null or contact_phone is null);
```
No app, reaproveitar o retorno do bootstrap. Risco baixo.

### P2 - Media - Cron do push processor a cada minuto

**Evidencia.** `cron.job` 1 = `* * * * *`, faz `net.http_post` para a Edge Function, que chama `claim_notification_push_outbox` via `service_role`.

| Query | Chamadas | Total |
|---|---|---|
| `net.http_post` (cron) | 195.883 | 1.997 s |
| `claim_notification_push_outbox` (service_role) | 195.678 | 1.300 s |
| limpeza de `net._http_response` | 478.380 | 284 s |
| fila `net.http_request_queue` | 478.380 | 164 s |

Juntos, sao cerca de **73% de todo o tempo de execucao registrado no banco**, contra 439 s de tudo o que o papel `authenticated` (o app) executou. Isso com apenas 29 linhas na outbox.

**Correcao sugerida.** So disparar quando houver trabalho:
```sql
-- no command do cron: envolver o http_post
select net.http_post(...)
where exists (select 1 from public.notification_push_outbox
              where status = 'PENDING' and coalesce(next_attempt_at, now()) <= now());
```
(Os nomes de coluna devem ser confirmados no schema da outbox.) Alternativa: Database Webhook em `INSERT` na outbox mais um cron de retry a cada 5 a 10 minutos.

**Risco.** Baixo e medio. Atraso maximo de entrega igual ao intervalo de retry. Testar a entrega de push de lembrete de presenca.

### Grants e search_path (resumo)

- Nenhuma funcao `SECURITY DEFINER` sem `search_path` fixo.
- Nenhuma RPC pos-login executavel por `anon`. So `check_username_availability` e `resolve_login_identifier`, como esperado.
- Helpers internos (`*_impl`, `*_core_2026*`, triggers, `person_claim_*`, outbox) sem `EXECUTE` para `anon`/`authenticated`. O hardening da Fase 6 esta integro.
- Divida tecnica: 9 funcoes "core" versionadas (`save_team_roster_member_config_core_20260728*`, `*_20260821*`, `create_team_roster_quick_person_core_*`, `approve_team_join_request_core_*`). Elas nao tem grants, mas formam uma cadeia de wrappers. Avaliar consolidacao quando o fluxo estabilizar.
- Helpers expostos sem necessidade para `authenticated`: `is_app_admin(uuid)`, que permite testar se **outro** usuario e admin, e `can_manage_team_history_consolidations(uuid, uuid)`. As policies continuam funcionando sem `EXECUTE` direto? **Nao**: policies executam com o papel do usuario, entao `is_team_member`, `is_team_manager` e `is_app_admin` precisam manter o grant. Para `is_app_admin(uuid)`, a alternativa e ignorar `p_user_id` quando diferente de `auth.uid()` e o chamador nao for admin.

---

## 6. Divergencia de migrations remoto x local

105 registros no remoto e 105 arquivos locais, mas **so 6 com versao identica**. O remoto registra a versao do momento da aplicacao via MCP, nao o timestamp do arquivo. O pareamento foi feito por nome.

### Somente no remoto (10)

| Versao remota | Nome | Leitura |
|---|---|---|
| 20260715153618 | `20260715193000_delete_all_teams_data` | **Limpeza destrutiva** aplicada e nao versionada. Bom que nao esteja no repo, mas precisa ficar documentada |
| 20260719041544 | `create_quick_team_roster_person_rpc_v2` | Correcao aplicada direto. O local tem so a v1 |
| 20260728140545 | `revoke_internal_team_roster_member_config_core` | Hardening citado no Current_Project_Status, sem arquivo |
| 20260728212815 | `sync_staff_management_assignments_to_user_team_roles` | Equivale ao local `20260728173500_sync_staff_assignments_to_user_team_roles` com outro nome |
| 20260731221741 | `notify_join_approval_and_claim_rollback_enum` | Parte do enum separada do arquivo `20260731161000_...` |
| 20260801185825 a 20260801190043 | `create_schedule_match_foundation_{schema,policies,schedule_rpcs,management_rpcs,match_rpcs}` | Equivalem ao local unico `20260801190000_create_schedule_match_foundation` (documentado) |

### Somente no local (10)

| Arquivo | Aplicado no remoto? (verificado por objeto) |
|---|---|
| `20260717190000_add_username_availability_rpc_and_bootstrap_signup_profile` | Sim: `check_username_availability` existe. Sem registro |
| `20260718112000_allow_authenticated_read_team_crest_media` | Sim: a policy de crest existe. Sem registro |
| `20260718123000_allow_player_committee_approval_mode` | Sim: enum `PLAYER_COMMITTEE` existe |
| `20260728173500_sync_staff_assignments_to_user_team_roles` | Sim, com outro nome (ver acima) |
| `20260730180616_fix_person_claim_approval_notification_schema` | Provavel (`approve_person_claim_request` atualizado). Sem registro |
| `20260801190000_create_schedule_match_foundation` | Sim, dividido em 5 |
| **`20260801200000_add_team_geolocation_search`** | **NAO**: `teams.latitude/longitude/region_district` e `search_teams_by_location` nao existem |
| `20260821120000_allow_existing_team_member_as_player` | Sim: `save_team_roster_member_config_core_20260821_existing_member_pl` existe. Sem registro |
| `20260821133000_search_quick_person_candidates` | Sim: a funcao existe. Sem registro |
| `20260821134000_reuse_quick_person_candidate_identity` | Sim: `create_team_roster_quick_person_core_20260821_candidate_identit` existe. Sem registro |

### M1 - Alta - Geolocalizacao nao aplicada

O app chama `supabase.rpc('search_teams_by_location', ...)` em `teamService.ts:678`. No remoto a funcao nao existe (PostgREST devolve `PGRST202`/404). A migration local tambem redefine `create_team` para aceitar latitude e longitude. Aplicar exige cuidado: ela **sobrescreve `create_team`**, que no remoto pode ter evoluido depois de 2026-08-01 (por exemplo `create_team_creator_as_president`). Comparar o corpo remoto atual com o do arquivo antes de aplicar.

### M2 - Media - Plano de reconciliacao (sem `db push` e sem `migration repair` as cegas)

1. Gerar um dump do schema remoto (`supabase db dump --schema public`, so leitura) e versionar como `docs/Operations/remote_schema_snapshot_2026-12-17.sql`, como referencia.
2. Criar os arquivos locais que faltam para as 5 so-remotas reais (v2 do quick roster, revoke core, enum de notificacao), com o SQL extraido de `supabase_migrations.schema_migrations.statements`, para o historico ficar reproduzivel.
3. So depois, com plano escrito, usar `supabase migration repair --status applied <versao>` para alinhar os nomes. Pela regra da Fase 6, isso exige aprovacao explicita.
4. Daqui em diante, ao aplicar via MCP, usar como `name` o nome do arquivo e renomear o arquivo local para a versao que o remoto registrar.

---

## 7. Estatisticas gerais (`pg_stat_statements` 1.11)

**Mais lentas por tempo total** (excluindo o cron, ver P2):

| Query | Papel | Chamadas | Media | Max | Total |
|---|---|---|---|---|---|
| `SELECT name FROM pg_timezone_names` | authenticator | 256 | 672 ms | 7.272 ms | 172 s |
| `get_team_scheduled_matches` | authenticated | 1.375 | 75,2 ms | 2.003 ms | 103 s |
| `bootstrap_current_user` | authenticated | 2.461 | 33,2 ms | 701 ms | 82 s |
| introspeccao de extensoes (dashboard) | postgres | 226 | 274 ms | 785 ms | 62 s |
| `get_received_person_claim_requests` | authenticated | 4.686 | 10,2 ms | 522 ms | 48 s |
| `get_team_join_request_queue` | authenticated | 5.943 | 8,0 ms | 319 ms | 48 s |
| `media_assets ... id = ANY($1)` | authenticated | 1.686 | 24,6 ms | 672 ms | 41 s |
| schema cache do PostgREST | authenticator | 269 + 257 | 103 / 70 ms | 4.497 ms | 46 s |
| `get_my_notifications` | authenticated | 1.479 | 12,2 ms | 792 ms | 18 s |

`pg_timezone_names` e o schema cache sao do PostgREST e rodam a cada reload de schema (cada migration aplicada ou `NOTIFY pgrst`). Nao ha acao direta alem de evitar reloads desnecessarios.

**Mais frequentes (authenticated):** `set_config` do PostgREST (58.901), `get_team_join_request_queue` (5.943), `get_received_person_claim_requests` (4.686), `teams` por id (2.996, 0,3 ms), `media_assets.public_url` por id (2.987, 3 ms), `team_settings` (2.721), `team_modalities` (2.682), `bootstrap_current_user` (2.461) e `get_me` (2.445).

**Saude de tabelas:** varias com mais tuplas mortas que vivas (`team_view_preferences` 32/2, `team_modalities` 22/4, `team_settings` 24/2, `teams` 18/2, `person_claim_merge_items` 42/22). E normal em tabelas minusculas, porque o autovacuum so dispara apos 50 tuplas mortas. Nao requer acao. `users` tem 136 mil `seq_scan` com 8 linhas, efeito das policies e de `is_team_member`, sem custo real hoje.

---

## 8. Ordem de execucao proposta (lotes pequenos)

Segue as regras da Fase 6: um lote por migration pequena e conceitualmente reversivel, advisors de security e performance reexecutados antes e depois, regressao focada apos cada lote, sem `supabase db push` e sem `migration repair` fora do plano da secao 6.

| Lote | Conteudo | Itens | Regressao focada | Reversao |
|---|---|---|---|---|
| **H1 - Seguranca critica** | `revoke update on users` + `grant update (avatar_url)` | S1 | login, bootstrap/get_me, troca de avatar, edicao de perfil | `grant update on users to authenticated` |
| **H2 - Governanca** | Remover policies de escrita de `user_team_roles`, `team_presidency_election_votes`, `team_presidency_elections`, `team_join_requests` (insert/update) e `teams` (insert) | S2 (parte 1) | criacao de time, solicitacao de entrada, aprovacao/rejeicao, eleicao de presidente, configuracao de elenco | recriar as policies (DDL no proprio arquivo de migration, comentado) |
| **H3 - Operacao** | Remover `FOR ALL` de `team_members`, `team_players`, `team_squad_*_assignments`, `team_player_frame_defaults`, `matches`, `scheduled_matches`, `match_*`, `local_opponents`, `team_contacts*` | S2 (parte 2) + P4b | Agenda (criar, responder, cobrar), pre-jogo, escalacao, contatos, consolidacao de historico | idem |
| **H4 - Colunas sensiveis** | Column grants em `persons`, `players` e `team_social_connections`. `social_connection_secrets` explicito. `TO authenticated` nas policies `public`. `revoke truncate` | S3, S5, S6 | busca de pessoas, elenco, perfil, redes sociais do time | `grant select on ... to authenticated` |
| **P-A - Indices FK** | 12 indices prioritarios da secao 4 (`persons.avatar_media_id` e `teams.crest_media_id` primeiro) | P5 | nenhum funcional; reexecutar advisor | `drop index` |
| **P-B - Indices redundantes** | Drop dos 5 duplicados exatos e depois dos prefixo-redundantes | P6 | nenhum funcional | `create index` |
| **P-C - RLS initplan** | `(select auth.uid())` / `(select is_app_admin())` nas 35 policies, por grupo de tabelas (identidade, depois midia/notificacao, depois claim) | P4a | login, notificacoes, tema pessoal, claim, avatar | `alter policy` com a expressao anterior |
| **P-D - Policies sobrepostas restantes** | Split ALL em I/U/D em `team_squads`, `team_squad_players`, `team_modalities`, `team_settings` e `team_social_connections`. Consolidar `media_assets` e `app_admins` | P4b | settings do time, categorias, modalidades, crest/avatares | recriar policies |
| **P-E - Cron de push** | `WHERE EXISTS` no comando do cron (ou webhook mais retry) | P2 | lembrete de presenca, push de aprovacao | `cron.alter_job` com o comando antigo |
| **P-F - RPCs** | `bootstrap_current_user` condicional. Nova `get_team_scheduled_matches` plpgsql com janela e limite (versao paralela) | P7, P3 | boot do app, Agenda, card de proximo jogo | manter a versao antiga ate migrar o app |
| **M - Geolocalizacao** | Diff de `create_team` remoto x arquivo, ajuste e aplicacao de `add_team_geolocation_search` | M1 | criacao de time, busca por raio | colunas `if not exists` + drop da funcao nova |
| **A - Midia (projeto)** | Storage para novas midias, migracao dos 73 base64, RPCs devolvendo `media_id` | P1 | todos os fluxos com avatar/crest | fallback `data:` no app |
| **R - Reconciliacao** | Plano da secao 6 (snapshot, arquivos faltantes e, com aprovacao, `migration repair`) | M2 | `supabase migration list` coerente | n/a |
| **Config** | Leaked password protection no Dashboard | S4 | signup e troca de senha | desligar no Dashboard |

Ordem recomendada: **H1, H2, H3, H4** (seguranca, nesta ordem), **P-A, P-E, P-C, P-D, P-B, P-F**, **M** e por fim **A** e **R** como projetos proprios. H1 e P-E sao os de maior retorno por menor risco.
