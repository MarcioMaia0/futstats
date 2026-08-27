---
title: Table Spec person_claim_requests
status: Draft
version: 0.1.0
owner: Product Architecture
last_update: 2026-07-29
related_documents:
  - Table_Spec_persons.md
  - Table_Spec_players.md
  - Table_Spec_team_members.md
  - Table_Spec_team_players.md
  - Table_Spec_notifications.md
---

# Table Spec person_claim_requests

## Objetivo

Documentar a base estrutural da reivindicacao manual de historico operacional.

O claim principal e sempre de `person` operacional para `person` real. O merge de `player` e apenas subcaso esportivo quando a origem tambem possui identidade de atleta.

## Tipos

### operational_merge_status

Usado em `persons`, `players` e `team_members`.

- `ACTIVE`
- `MERGED`
- `DISABLED`

### person_claim_request_status

- `PENDING`
- `APPROVED`
- `REJECTED`
- `CANCELLED`

### person_claim_mode

- `CLAIM_PERSON_ONLY`
- `MERGE_OPERATIONAL_PLAYER`

### person_claim_merge_status

- `APPLIED`
- `REVERTED`

### person_claim_merge_item_operation

- `UPDATE`
- `INSERT`
- `DEACTIVATE`
- `DELETE`

## Tabelas

### person_claim_requests

Registra a solicitacao pendente/resolvida.

Campos principais:

- `team_id`
- `requester_user_id`
- `requester_person_id`
- `source_person_id`
- `source_player_id`
- `source_team_member_id`
- `source_team_player_id`
- `claim_mode`
- `status`
- `requested_at`
- `cancelled_at`
- `cancelled_by_user_id`
- `resolved_at`
- `resolved_by_user_id`
- `rejection_reason`
- `requester_snapshot`
- `source_snapshot`

Regras:

- `requester_person_id` nao pode ser igual a `source_person_id`.
- solicitacoes duplicadas pendentes sao bloqueadas por `team_id + requester_user_id + source_person_id + source_player_id`.
- `CANCELLED` exige `cancelled_at` e `cancelled_by_user_id`.
- `APPROVED` e `REJECTED` exigem `resolved_at` e `resolved_by_user_id`.
- `PENDING` nao pode ter `cancelled_at` nem `resolved_at`.

### person_claim_request_notifications

Relaciona a solicitacao com notificacoes individuais.

Campos principais:

- `claim_request_id`
- `notification_id`
- `recipient_user_id`
- `recipient_role`

Existe apenas uma linha por `claim_request_id + recipient_user_id`.

### person_claim_merges

Registra uma consolidacao aplicada.

Campos principais:

- `claim_request_id`
- `team_id`
- `source_person_id`
- `target_person_id`
- `source_player_id`
- `target_player_id`
- `source_team_member_id`
- `target_team_member_id`
- `requested_by_user_id`
- `approved_by_user_id`
- `status`
- `applied_at`
- `reverted_at`
- `reverted_by_user_id`
- `rollback_reason`

Regras:

- `source_person_id` nao pode ser igual a `target_person_id`.
- `source_team_member_id` nao pode ser igual a `target_team_member_id`.
- `REVERTED` exige `reverted_at` e `reverted_by_user_id`.

### person_claim_merge_items

Guarda a trilha auditavel das alteracoes feitas pelo merge.

Campos principais:

- `merge_id`
- `operation`
- `table_name`
- `record_id`
- `record_pk`
- `column_name`
- `old_value`
- `new_value`
- `applied_at`
- `reverted_at`

`record_id` deve ser usado quando a tabela alterada tiver chave uuid simples. `record_pk` existe como fallback para chaves compostas ou futuras excecoes.

## RLS

As tabelas novas estao com RLS ativo.

Nesta fase, somente leitura foi exposta:

- solicitante pode ler a propria solicitacao;
- destinatarios da notificacao podem ler solicitacao e vinculo de notificacao;
- participantes de um merge podem ler merge e itens de auditoria.

Escrita direta nao deve ser liberada. Criacao, cancelamento, rejeicao e aprovacao devem acontecer por RPCs dedicadas.

## RPCs da fase 2

Migration local/remota:

- `20260729123000_create_person_claim_request_rpcs.sql`
- nome remoto aplicado: `create_person_claim_request_rpcs`

### `create_person_claim_request(p_source_team_member_id uuid, p_source_team_player_id uuid default null)`

Cria uma solicitacao pendente de reivindicacao de historico.

Regras:

- exige usuario autenticado;
- usa `auth.uid()` como solicitante;
- exige `public.users.person_id`;
- bloqueia reivindicar a propria `person`;
- exige origem ativa em `team_members.merge_status = ACTIVE`;
- exige `persons.merge_status = ACTIVE` para a origem;
- se `p_source_team_player_id` for informado, valida que ele pertence ao `source_team_member_id`;
- se `p_source_team_player_id` nao for informado, usa o primeiro `team_players` ativo da origem, quando existir;
- define `claim_mode = MERGE_OPERATIONAL_PLAYER` quando existe `source_player_id`;
- define `claim_mode = CLAIM_PERSON_ONLY` quando a origem nao possui atleta ativo;
- grava `requester_snapshot` e `source_snapshot`;
- cria notificacoes individuais em `person_claim_request_notifications`.

Roteamento:

- se a origem for diretoria, a notificacao vai para presidencia;
- se a origem for jogador, comissao ou integrante operacional comum, a notificacao vai para diretoria e presidencia;
- o solicitante nunca recebe a propria notificacao de aprovacao.

### `cancel_person_claim_request(p_claim_request_id uuid)`

Cancela uma solicitacao pendente pelo proprio solicitante.

Regras:

- exige usuario autenticado;
- somente `requester_user_id` pode cancelar;
- se a solicitacao ja estiver resolvida, retorna estado `read_only`;
- marca notificacoes relacionadas como lidas.

### `reject_person_claim_request(p_claim_request_id uuid, p_reason text default null)`

Rejeita uma solicitacao pendente por um destinatario da notificacao.

Regras:

- exige usuario autenticado;
- somente usuarios presentes em `person_claim_request_notifications` podem rejeitar;
- excecao administrativa: usuarios com `is_app_admin()` podem rejeitar qualquer claim;
- aceita motivo opcional;
- grava `resolved_at`, `resolved_by_user_id` e `rejection_reason`;
- marca notificacoes relacionadas como lidas;
- envia notificacao de rejeicao para o solicitante.

### RPCs de leitura

- `get_my_person_claim_requests(p_include_resolved boolean default true)`
  - lista solicitacoes abertas pelo usuario autenticado.
- `get_received_person_claim_requests(p_status person_claim_request_status default null)`
  - lista solicitacoes recebidas pelo usuario autenticado como aprovador.
  - para admin global, lista tambem claims mesmo quando o admin nao era destinatario original.
- `get_person_claim_request_detail(p_claim_request_id uuid)`
  - retorna detalhe completo quando o usuario e solicitante, destinatario da notificacao ou admin global.

### Helpers internos

- `build_person_claim_person_snapshot(p_person_id uuid, p_user_id uuid default null)`
- `get_person_claim_source_summary(p_team_member_id uuid)`

Ambos sao `security definer`, mas sem `EXECUTE` para `public`, `anon` e `authenticated`. Devem ser consumidos pelas RPCs publicas da feature, nao diretamente pelo app.

## RPCs da fase 3

Migrations locais/remotas:

- `20260729150000_approve_person_claim_requests.sql`
- nome remoto aplicado: `approve_person_claim_requests`
- `20260729152000_harden_approve_person_claim_gender_validation.sql`
- nome remoto aplicado: `harden_approve_person_claim_gender_validation`
- `20260729153000_fix_approve_person_claim_gender_enum_cast.sql`
- nome remoto aplicado: `fix_approve_person_claim_gender_enum_cast`

### `approve_person_claim_request(p_claim_request_id uuid)`

Aprova uma solicitacao pendente e executa a consolidacao auditavel da origem operacional para a pessoa real.

Regras:

- exige usuario autenticado;
- somente usuarios presentes em `person_claim_request_notifications` podem aprovar;
- excecao administrativa: usuarios com `is_app_admin()` podem aprovar qualquer claim;
- se a solicitacao ja estiver resolvida, retorna estado `read_only`;
- bloqueia origem indisponivel em `persons`, `team_members`, `players` ou `team_players`;
- cria `target_team_member_id` quando a pessoa real ainda nao possui integrante ativo no time;
- quando existe `source_player_id`, cria `target_player_id` se a pessoa real ainda nao tiver `player`;
- quando existe atleta, exige `target_person.gender` igual a `MALE` ou `FEMALE`;
- quando existe atleta, valida que todos os squads ativos da origem possuem `team_squads.gender_category` compativel com `target_person.gender`;
- usa cast explicito `gender_category::text` e `gender::text` porque `team_squad_gender_category` e `person_gender` sao enums distintos;
- move ou consolida `team_squad_players`;
- move ou consolida `team_squad_player_frame_assignments`;
- copia posicoes de quadro para o destino quando houver conflito de assignment;
- move ou consolida `team_squad_staff_assignments`;
- move ou consolida `team_squad_staff_frame_assignments`;
- marca `team_players`, `players`, `team_members` e `persons` de origem como inativos/merged quando aplicavel;
- marca a solicitacao como `APPROVED`;
- marca notificacoes vinculadas como lidas;
- envia notificacao de aprovacao para o solicitante;
- registra itens de auditoria em `person_claim_merge_items`.

Escopo atual:

- cobre identidade, vinculo com o time, atleta no elenco, quadros, posicoes por quadro, camisa por quadro, staff por categoria e tecnico por quadro;
- fatos de partida e estatisticas historicas ainda devem ser adicionados em uma fase posterior antes de considerar o merge completo para historico de jogo.

### Helper interno

- `record_person_claim_merge_item(...)`

O helper registra cada insercao, atualizacao ou desativacao relevante em `person_claim_merge_items`.

Ele e `security definer`, mas sem `EXECUTE` para `public`, `anon` e `authenticated`. Deve ser usado apenas pelas RPCs internas de merge/rollback.

## Excecao de admin global nas RPCs sensiveis

Migration local/remota:

- `20260729177000_allow_app_admin_sensitive_rpcs.sql`
- nome remoto aplicado: `allow_app_admin_sensitive_rpcs`

Comportamento:

- `approve_person_claim_request` e `reject_person_claim_request` passaram a ser wrappers publicos.
- As implementacoes originais foram renomeadas para `approve_person_claim_request_impl` e `reject_person_claim_request_impl`.
- `ensure_app_admin_person_claim_recipient` cria, apenas para admin global, o vinculo tecnico necessario em `person_claim_request_notifications` antes de delegar para a implementacao original.
- `get_received_person_claim_requests` e `get_person_claim_request_detail` reconhecem `is_app_admin()`.
- `revert_person_claim_merge` reconhece `is_app_admin()` como bypass da exigencia de presidencia do time.
- As implementacoes internas e o helper administrativo nao possuem `EXECUTE` direto para `authenticated`, `anon` ou `public`.

## Validacoes internas da fase 1

- Migration `20260729120000_create_person_claim_schema.sql` aplicada via Supabase MCP.
- Migration `20260729121000_add_person_claim_fk_indexes.sql` aplicada via Supabase MCP.
- Teste temporario confirmou bloqueio de solicitacao duplicada pendente.
- Teste temporario confirmou bloqueio de camisa duplicada no mesmo `team_squad_id + frame_type`.

## Validacoes internas da fase 2

- Migration `20260729123000_create_person_claim_request_rpcs.sql` aplicada via Supabase MCP.
- Validacao confirmou as oito funcoes criadas em `public`.
- Teste transacional confirmou criacao de solicitacao e leitura por `get_my_person_claim_requests`.
- Teste transacional confirmou cancelamento por `cancel_person_claim_request`.
- Teste transacional confirmou rejeicao por `reject_person_claim_request`.
- Todos os testes transacionais foram finalizados com `rollback`; nenhum registro de teste ficou persistido.

## Validacoes internas da fase 3

- Migration `20260729150000_approve_person_claim_requests.sql` aplicada via Supabase MCP.
- Migration `20260729152000_harden_approve_person_claim_gender_validation.sql` aplicada via Supabase MCP.
- Migration `20260729153000_fix_approve_person_claim_gender_enum_cast.sql` aplicada via Supabase MCP.
- Teste transacional confirmou aprovacao completa por `approve_person_claim_request`.
- O teste criou solicitacao, simulou aprovador via `request.jwt.claim.sub`, executou merge e retornou `APPROVED`.
- O teste confirmou criacao de `person_claim_merges`, reapontamento/desativacao de vinculos e resumo operacional retornado pela RPC.
- O teste foi finalizado com `rollback`; consulta posterior confirmou que nenhum registro de teste ficou persistido.
