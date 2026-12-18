---
title: Supabase Hardening Phase 6
status: Applied
version: 1.2.0
owner: Product Architecture
last_update: 2026-12-17
related_documents:
  - ./Supabase_Diagnostico_2026-12-17.md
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

## Regras de desenvolvimento do banco

Adicionadas em 2026-12-17 a partir de [Supabase_Diagnostico_2026-12-17.md](./Supabase_Diagnostico_2026-12-17.md). Elas atacam as causas raiz dos achados daquele diagnostico. Valem para toda migration nova, nao so para hardening.

### 1. Escrita somente por RPC, com lista branca explicita

- Regra padrao: o app escreve no banco **apenas via RPC** (`SECURITY DEFINER`, validando `auth.uid()` e o papel dentro da funcao). Tabelas recebem policies de `SELECT` e nada mais.
- Escrita direta via REST so e permitida nas tabelas da lista branca abaixo. Incluir ou remover uma tabela exige atualizar esta lista na mesma migration.
- Nas tabelas da lista branca:
  - nunca usar policy `FOR ALL`: criar policies separadas para `INSERT`, `UPDATE` e `DELETE`, e uma unica policy de `SELECT` por papel;
  - liberar `UPDATE` so nas colunas necessarias (`grant update (col1, col2) on ... to authenticated`), nunca na tabela inteira. Colunas de identidade ou vinculo (`person_id`, `user_id`, `team_id`, `role`, `status` de aprovacao, `deleted_at`) nunca sao atualizaveis diretamente.
- `anon` nao escreve em nenhuma tabela. RPCs pre-login sao a unica superficie anonima (`resolve_login_identifier`, `check_username_availability`).
- Colunas sensiveis (data de nascimento, dados fisicos, telefone, referencias de token) so sao expostas por `GRANT` de coluna ou por RPC, nunca por policy `using (true)` sobre a tabela inteira.
- Policies sempre `TO authenticated` (ou `anon` quando intencional), nunca `TO public`.
- Em policies, chamar funcoes que nao dependem da linha via subselect: `(select auth.uid())`, `(select public.is_app_admin())`.

Lista branca de escrita direta (estado do app em 2026-12-17; colunas a restringir nos lotes H1/H4):

| Tabela | Operacoes usadas pelo app |
|---|---|
| `users` | `UPDATE (avatar_url)` |
| `media_assets` | `INSERT`, `UPDATE` (proprias) |
| `teams` | `UPDATE` (gestor) |
| `team_settings` | `UPSERT` (gestor) |
| `team_modalities` | `INSERT`, `UPDATE`, `DELETE` (gestor) |
| `team_squads` | `INSERT`, `UPDATE` (gestor) |
| `team_squad_players` | `INSERT`, `UPDATE` (gestor) |
| `team_social_connections` | `UPSERT` (gestor, sem colunas de token) |
| `venues` | `INSERT`, `UPDATE`, `DELETE` |
| `team_view_preferences` | `UPSERT` (proprias) |

Todas as demais tabelas, incluindo `user_team_roles`, `team_members`, `team_players`, eleicoes, agenda, partidas, solicitacoes e claim, sao escritas apenas por RPC.

### 2. Fluxo de migrations: arquivo primeiro, staging antes de producao

- Toda mudanca de schema, policy, grant ou funcao nasce como arquivo em `supabase/migrations/`, antes de ser aplicada em qualquer ambiente.
- A migration e aplicada e validada primeiro em um ambiente nao produtivo: stack local (`supabase start`) ou branch de desenvolvimento do Supabase. So depois vai para o projeto `vjivzajsnbhunnbacrgh`.
- O Supabase MCP fica configurado como `read_only=true` e e usado para diagnostico, advisors e validacao pos-deploy. Aplicacao em producao via MCP e excecao e precisa ser registrada neste documento.
- Quando uma migration for aplicada em producao, o nome registrado no remoto deve ser igual ao nome do arquivo. Se o remoto gerar outra versao (timestamp), renomear o arquivo local para essa versao no mesmo commit.
- Nada de SQL avulso em producao (SQL editor, script de limpeza, correcao rapida). Se precisou rodar, vira arquivo de migration com o mesmo conteudo.
- Correcao de uma funcao e feita com `create or replace` da propria funcao. Nao criar wrappers versionados (`*_core_AAAAMMDD_*`). Os existentes devem ser consolidados quando o fluxo estabilizar.
- Depois de cada migration: reexecutar advisors de security e performance e conferir `list_migrations` contra a pasta local.

### 3. Testes de autorizacao (RLS e RPC) automatizados

- Manter uma suite pgTAP em `supabase/tests/`, rodada contra a stack local ou o branch antes de qualquer deploy.
- Os testes simulam usuarios reais (`set local role authenticated` + `request.jwt.claims`) e cobrem, no minimo, os perfis: usuario sem time, membro, atleta, comissao, diretor, presidente, admin global e `anon`.
- Para cada tabela e cada RPC nova, a migration vem acompanhada de testes que respondem "logado como X, consigo fazer Y?", incluindo os casos que **devem falhar**. Exemplos obrigatorios a partir do diagnostico:
  - usuario comum nao consegue alterar `users.person_id`, `deleted_at` ou `username` diretamente;
  - diretor nao consegue inserir ou alterar `user_team_roles`, nem gravar votos em nome de outro membro;
  - usuario de fora do time nao le agenda, contatos, presenca nem elenco do time;
  - nenhum usuario le `birth_date`, `height_cm`, `weight_kg` ou colunas de token de outra pessoa.
- Advisors nao substituem esses testes: eles checam configuracao (grants, `search_path`, indices), nao regra de autorizacao.

### 4. Midia fora do banco

- Imagens e arquivos ficam no Supabase Storage. O banco guarda apenas a referencia (`storage_path` e/ou URL publica) e metadados.
- Proibido gravar conteudo binario ou base64 (`data:...`) em colunas de texto ou JSON, incluindo `media_assets.public_url` e `notifications.payload`.
- RPCs de listagem (agenda, elenco, escalacao, notificacoes) devolvem o identificador da midia ou a URL, nunca o conteudo. O app faz cache das imagens.
- Os 73 registros base64 existentes devem ser migrados para o Storage (lote A do diagnostico).

### Checklist por migration

- [ ] Arquivo criado em `supabase/migrations/` antes de aplicar.
- [ ] Aplicada e validada em local ou branch antes de producao.
- [ ] Nenhuma policy `FOR ALL` ou `TO public`; `auth.uid()` em subselect.
- [ ] Escrita direta so em tabela da lista branca, com `GRANT` por coluna.
- [ ] Funcoes `SECURITY DEFINER` com `set search_path = public, pg_temp` e grants revisados (`revoke` de `public`/`anon` quando pos-login).
- [ ] FKs novas com indice.
- [ ] Testes pgTAP de autorizacao novos ou atualizados, incluindo os casos negativos.
- [ ] Nenhum dado binario/base64 em coluna.
- [ ] Advisors reexecutados e `list_migrations` conferido apos o deploy.
- [ ] Regressao focada do fluxo afetado.
