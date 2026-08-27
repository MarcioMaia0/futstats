---
title: Supabase Hardening Phase 6
status: Applied
version: 1.1.0
owner: Product Architecture
last_update: 2026-08-01
related_documents:
  - ../Release_1_0/Current_Project_Status.md
  - ../Release_1_0/Open_Issues.md
  - ../QA/Phase_6_Regression_Checklist.md
  - ../../supabase/migrations/20260801103000_harden_public_rpc_grants_phase_6.sql
---

# Supabase Hardening Phase 6

## Escopo

Auditoria de hardening apos fechamento funcional da fase 6, cobrindo advisors do Supabase, RLS/policies, grants de RPCs sensiveis e funcoes `SECURITY DEFINER`.

## Resultado da auditoria

### RLS

As tabelas criticas da fase 6 estao com RLS ativo e pelo menos uma policy:

- `app_admins`
- `media_assets`
- `notifications`
- `person_claim_requests`
- `person_claim_request_notifications`
- `person_claim_merges`
- `person_claim_merge_items`
- `persons`
- `players`
- `team_join_requests`
- `team_members`
- `team_players`
- `team_squads`
- `team_squad_players`
- `team_squad_player_frame_assignments`
- `team_squad_player_frame_positions`
- `team_squad_staff_assignments`
- `team_squad_staff_frame_assignments`
- `users`

Advisor de seguranca ainda aponta `social_connection_secrets` com RLS ativo e sem policies. Isso pode ser aceitavel se a tabela deve ficar inacessivel por API, mas precisa ser uma decisao explicita.

### Grants de RPCs

Foram encontradas RPCs `SECURITY DEFINER` executaveis por `anon` por heranca/default grant. Apenas duas aparecem como intencionalmente pre-login no app:

- `resolve_login_identifier(text)`
- `check_username_availability(text)`

As demais chamadas diretas do app sao pos-login e devem ser executaveis por `authenticated`, nao por `anon` ou `public`.

Funcoes internas/helper nao devem ficar expostas por REST RPC para `anon`, `public` ou `authenticated`.

### Search path

Advisor de seguranca apontou funcoes com `search_path` mutavel:

- `touch_updated_at()`
- `normalize_search_text(text)`
- `make_slug(text)`
- `ensure_team_player_person_consistency()`
- `is_reserved_username(text)`
- `prevent_invalid_active_role_conflicts()`

### Performance

Advisors de performance ainda apontam:

- FKs sem indice em tabelas de apoio e fase 6;
- policies com chamadas a `auth.uid()`/funcoes sem `(select ...)`, gerando initplan por linha;
- multiplas policies permissivas em varias tabelas;
- indices recentes ainda nao usados, principalmente em tabelas de claim.

Esses itens devem ser tratados em lotes separados, depois do hardening de grants.

## Migration aplicada

Foi preparada localmente e aplicada remotamente via Supabase MCP em 2026-08-01 a migration:

```text
supabase/migrations/20260801103000_harden_public_rpc_grants_phase_6.sql
```

Ela faz:

1. remove `anon`/`public` de RPCs pos-login;
2. mantem `authenticated` nas RPCs chamadas pelo app apos login;
3. remove `anon`/`public`/`authenticated` de helpers internos e trigger-only;
4. define `search_path` explicito em funcoes apontadas pelo advisor;
5. preserva `resolve_login_identifier(text)` e `check_username_availability(text)` para uso pre-login.

Registro remoto:

- `version`: `20260801173103`
- `name`: `harden_public_rpc_grants_phase_6`

Validacao executada:

- MCP respondeu `current_database = postgres` e `current_user = postgres`.
- Todas as assinaturas citadas na migration foram validadas contra o catalogo remoto.
- `get_me` e `archive_notification` ficaram sem `anon/public` e com `authenticated`.
- `create_notification`, `touch_updated_at` e helpers internos/trigger-only ficaram sem execucao direta por `anon`, `public` ou `authenticated`.
- `resolve_login_identifier(text)` e `check_username_availability(text)` permaneceram acessiveis para fluxo pre-login.
- `npm.cmd run typecheck` em `apps/mobile` passou apos a aplicacao.

## Proximos lotes recomendados

1. Reexecutar advisors de seguranca/performance antes de cada lote novo.
2. Decidir explicitamente o tratamento de `social_connection_secrets` com RLS ativo e sem policies.
3. Preparar lote separado para indices de FKs faltantes.
4. Preparar lote separado para otimizar RLS initplan e consolidar policies permissivas.
5. Validar o app apos cada lote:
   - login por username/e-mail/telefone;
   - signup com verificacao de username;
   - bootstrap/get_me;
   - criacao de time;
   - solicitacao de entrada;
   - notificacoes;
   - consolidacao de historico;
   - rollback administrativo;
   - tema pessoal.

## Regras de operacao

- Nao rodar `supabase db push` enquanto o historico remoto/local nao for reconciliado.
- Nao rodar `supabase migration repair` sem plano explicito.
- Aplicar hardening em migrations pequenas e reversiveis conceitualmente.
- Depois de cada lote, reexecutar advisors e regressao focada.
