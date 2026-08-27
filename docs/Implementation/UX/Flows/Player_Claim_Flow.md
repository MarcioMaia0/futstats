---
title: Operational Person and Player Claim Flow
status: Draft
version: 2.0.0
owner: Product Architecture
last_update: 2026-07-30
related_documents:
  - ../../../API/Players_API.md
  - ../../../API/Teams_API.md
  - ../../../Domain/Players.md
  - ../../Database/Table_Spec_persons.md
  - ../../Database/Table_Spec_players.md
  - ../../Database/Table_Spec_team_members.md
  - ../../Database/Table_Spec_team_players.md
  - ../../Database/Table_Spec_team_squad_players.md
  - ../../Database/Table_Spec_team_squad_player_frame_assignments.md
  - ../../Database/Table_Spec_team_squad_staff_assignments.md
  - ../../Database/Table_Spec_team_squad_staff_frame_assignments.md
---

# Operational Person and Player Claim Flow

## Objetivo

Definir o fluxo de reivindicacao e consolidacao quando uma pessoa real entra no app depois de o time ja ter criado uma pessoa operacional para ela.

Historicamente este documento tratava apenas de `player claim`. A regra atual e mais ampla:

- o claim principal e de `person` operacional para `person` real;
- o merge de `player` acontece como subetapa quando a origem operacional tambem possui identidade esportiva.

## Contexto

Um time pode cadastrar pessoas antes de elas criarem conta no FUTSTATS.

Essas pessoas podem existir como:

- integrante operacional sem usuario;
- comissao;
- tecnico por quadro;
- diretoria;
- atleta;
- combinacao desses papeis.

Exemplo:

- Ricardo operacional foi criado por um presidente;
- Ricardo atua como diretor, comissao e tecnico por quadro;
- Ricardo tambem pode ser atleta, com `player` e historico esportivo;
- depois, o Ricardo real cria conta no app, criando sua propria `person` e, opcionalmente, seu proprio `player`.

Nesse caso, o sistema nao deve substituir a `person` real pela operacional. O correto e reapontar os vinculos e fatos da origem operacional para a identidade real.

## Conceitos

- `source_person_id`: `persons.id` da pessoa operacional criada pelo time.
- `target_person_id`: `persons.id` da pessoa real vinculada ao usuario autenticado.
- `source_player_id`: `players.id` operacional, quando existir.
- `target_player_id`: `players.id` canonico da pessoa real, criado ou reaproveitado quando necessario.
- `source_team_member_id`: `team_members.id` operacional no time.
- `target_team_member_id`: `team_members.id` canonico da pessoa real no mesmo time.

## Regra central

1. A `person` real do usuario autenticado e o destino canonico.
2. A `person` operacional e origem temporaria.
3. Se existir `source_player_id`, o `target_player_id` da pessoa real e o destino canonico esportivo.
4. Se a pessoa real ainda nao tiver `player`, o backend deve criar `target_player_id` antes de reapontar dados esportivos.
5. O sistema deve reatribuir vinculos e fatos operacionais da origem para o destino.
6. O sistema nao deve copiar nem somar manualmente estatisticas derivadas.
7. O sistema deve preservar o historico ja existente no destino.
8. A origem operacional deve ser desativada/inutilizada depois da consolidacao, nunca deletada sem trilha auditavel suficiente.
9. A operacao deve ser auditavel e planejada para rollback.

## Modos conceituais

- `CLAIM_PERSON_ONLY`
  - vincula uma `person` operacional a uma `person` real sem merge esportivo;
  - usado para comissao, diretoria, tecnico ou integrante sem `player`.

- `MERGE_OPERATIONAL_PLAYER`
  - alem do claim de `person`, consolida o `source_player_id` operacional no `target_player_id` canonico.

## Caminhos de entrada

### Reivindicacao iniciada pelo usuario

1. Pessoa real entra no app.
2. Ela acessa Perfil > Configurar > Consolidar historico.
3. Ela busca e seleciona um time.
4. Ela busca uma pessoa dentro daquele time.
5. Ela escolhe a pessoa que acredita representar seu historico.
6. O sistema abre confirmacao: `Criar solicitacao para consolidacao de historico com "<nome>"?`.
7. Ao confirmar, o sistema abre uma solicitacao de reivindicacao para os aprovadores corretos do time.
8. A gestao aprova ou rejeita.
9. Se aprovado, o backend executa a consolidacao auditavel.

Regra de produto atual:

- A busca global da barra inferior nao deve iniciar esse fluxo. Ela e busca global do app para times, campeonatos, eventos, perfis etc.
- A solicitacao de historico nasce dentro das configuracoes do usuario, porque e uma acao de identidade/conta.
- A busca dentro do time deve incluir pessoas com e sem usuario vinculado, pois tambem pode existir consolidacao entre duas contas reais do app.

Estado implementado/parcial no front em 2026-07-30:

- `UserSettingsScreen` ja possui a entrada `Consolidar historico` / `Solicitar consolidacao`.
- `UserRequestsScreen` permite listar e cancelar solicitacoes do usuario.
- A busca de time + pessoa dentro do time ainda precisa ser finalizada ou conectada ao componente existente.
- A acao final deve chamar `create_person_claim_request`.
- `NotificationsScreen` reconhece notificacoes `TEAM_PERSON_CLAIM_REQUEST_CREATED`, `TEAM_PERSON_CLAIM_REQUEST_APPROVED` e `TEAM_PERSON_CLAIM_REQUEST_REJECTED`.
- Notificacoes de claim pendentes entram como itens de atencao mesmo quando ja foram lidas.
- O modal de notificacao de claim pendente oferece `Recusar` e `Aprovar`.
- `Recusar` chama `reject_person_claim_request`.
- `Aprovar` chama `approve_person_claim_request`.
- A lista de notificacoes recarrega apos resolver uma solicitacao.

### Estado implementado da solicitacao

A fase 2 implementou criacao, leitura, cancelamento e rejeicao da solicitacao.

RPCs disponiveis:

- `create_person_claim_request`
- `cancel_person_claim_request`
- `reject_person_claim_request`
- `get_my_person_claim_requests`
- `get_received_person_claim_requests`
- `get_person_claim_request_detail`

Regras de roteamento:

- quando a pessoa operacional solicitada e diretoria, a solicitacao vai para a presidencia;
- quando a pessoa operacional solicitada e jogador, comissao ou integrante operacional comum, a solicitacao vai para diretoria e presidencia;
- a notificacao e individual para cada aprovador;
- os dados sensiveis do solicitante ficam no detalhe/snapshot da solicitacao, visiveis apenas para quem pode resolver.

Cancelamento e rejeicao:

- o solicitante pode cancelar enquanto `PENDING`;
- um destinatario aprovador pode rejeitar enquanto `PENDING`;
- rejeicao registra usuario, data/hora e motivo opcional;
- solicitacoes resolvidas continuam auditaveis e devem ser exibidas como resolvidas na UI.

### Estado implementado da aprovacao

A fase 3 implementa `approve_person_claim_request`.

Ela aprova uma solicitacao pendente e executa o merge auditavel da origem operacional para a pessoa real.

Escopo implementado:

- `persons`
- `players`, quando existir `source_player_id`
- `team_members`
- `team_players`
- `team_squad_players`
- `team_squad_player_frame_assignments`
- `team_squad_player_frame_positions`
- `player_modalities`
- `player_positions`
- `team_squad_staff_assignments`
- `team_squad_staff_frame_assignments`
- `match_attendance_responses`, quando a tabela existir e não houver conflito contextual no destino
- `match_staff`, quando a tabela existir e não houver conflito contextual no destino
- notificacoes vinculadas a solicitacao
- auditoria em `person_claim_merges` e `person_claim_merge_items`

Regras importantes:

- apenas destinatarios da notificacao podem aprovar;
- aprovacao de atleta exige `persons.gender` do destino como `MALE` ou `FEMALE`;
- squads ativos da origem precisam ter genero compativel com a pessoa real;
- quando o destino ja possui vinculo equivalente, a origem e desativada e os dados faltantes sao consolidados;
- quando o destino nao possui vinculo equivalente, o registro da origem e reapontado para o destino;
- numero de camisa por quadro e preservado quando nao houver conflito no destino;
- em conflito de camisa no mesmo `team_squad_id + frame_type`, a camisa da origem e limpa para respeitar a unicidade.
- fatos historicos de partida sao tratados por trigger em `person_claim_merges`, de forma tolerante a tabelas ainda nao criadas no schema atual.

Limite atual:

- as tabelas de partida ainda nao existem no banco remoto atual; a camada de merge historico ja esta preparada para agir quando elas forem criadas conforme contrato documentado;
- conflitos em `match_attendance_responses` e `match_staff` equivalentes no destino sao preservados sem update automatico nesta fase, para evitar perda de resposta/papel historico;
- o rollback administrativo possui RPC de banco, mas ainda nao possui tela propria no front.

Estado adicional do front:

- o solicitante possui a tela `Minhas solicitacoes` (`UserRequestsScreen`) para listar solicitacoes e cancelar pendencias;
- o modal de aprovacao de claim exibe comparativo entre solicitante real e cadastro/historico solicitado, com dados vindos dos snapshots controlados da solicitacao.

### Vinculo feito pela gestao no aceite de solicitacao

1. Pessoa real solicita entrada no time.
2. A gestao abre o modal de aprovacao.
3. Ao aprovar, se houver uma pessoa operacional compativel no time, a gestao pode escolher vincular a solicitacao a ela.
4. O backend garante `target_person_id`, `target_team_member_id` e, se houver atleta, `target_player_id`.
5. O backend consolida a origem operacional no destino canonico.

## Dados de `person` a consolidar

Tudo que representa pertencimento ou funcao operacional da pessoa no time deve ser considerado no eixo `person/team_member`.

Tabelas atuais relevantes:

- `team_members`
- `team_squad_staff_assignments`
- `team_squad_staff_frame_assignments`
- `match_attendance_responses`, quando dependente de `team_member_id`
- `match_staff`, quando existir e apontar para `person_id` ou contexto equivalente
- notificacoes, auditorias e historicos contextuais que apontem para `person_id` ou `team_member_id`

Funcoes de diretoria, comissao e tecnico nao pertencem a `players`.

Regras:

- `team_squad_staff_assignments.team_member_id` deve ser reapontado ou consolidado para `target_team_member_id`;
- `team_squad_staff_frame_assignments.team_member_id` deve ser reapontado ou consolidado para `target_team_member_id`;
- conflitos por unicidade devem ser resolvidos antes do commit;
- a origem operacional nao deve continuar ativa como duplicidade no mesmo time.

## Dados de `player` a consolidar

Quando existir `source_player_id`, o merge esportivo deve considerar o modelo atual por categoria e quadro.

Tabelas atuais relevantes:

- `players`
- `team_players`
- `team_squad_players`
- `team_squad_player_frame_assignments`
- `team_squad_player_frame_positions`
- `team_player_frame_defaults` como legado/fallback logistico por modalidade
- `player_modalities`
- `player_positions`
- `match_players`
- `match_players_positions`
- `match_goals.player_id`
- `match_goals.assist_player_id`
- `match_ratings.target_player_id`
- `match_ratings.target_match_player_id`
- `match_events`, quando depender de `match_player_id`
- `match_substitutions`, quando depender de `match_player_id`

Regras:

- `team_players` deve passar a representar o atleta canonico no `target_team_member_id`;
- `team_squad_players` deve manter as categorias operacionais do atleta;
- `team_squad_player_frame_assignments` deve manter quadro e camisa por categoria;
- `team_squad_player_frame_positions` deve manter posicoes por quadro;
- quando houver conflito em `match_players`, consolidar primeiro a linha contextual da partida e so depois inutilizar a origem;
- dependencias por `match_player_id` devem ser reapontadas antes de remover/inativar a origem.
- a migration `20260729170000_apply_person_claim_match_history_merge.sql` cria `apply_person_claim_match_history_merge` e o trigger `trg_person_claim_merges_apply_match_history`;
- quando `match_players` tiver conflito de `match_id + team_id + target_player_id`, dependencias de `match_player_id` sao reapontadas para a linha destino e a linha origem e removida logicamente quando existir `removed_at`;
- `match_players_positions` duplicadas por `match_player_id + modality_position_id` sao apagadas com auditoria antes do reapontamento;
- referencias diretas em `match_goals.player_id`, `match_goals.assist_player_id` e `match_ratings.target_player_id` sao reapontadas para o `target_player_id`.

## O que nao deve ser sobrescrito automaticamente

Dados cadastrais da pessoa real nao devem ser sobrescritos automaticamente pela origem operacional.

Exemplos:

- nome;
- apelido;
- avatar;
- telefone;
- dados de usuario.

Esses dados podem ser usados como referencia auditavel ou sugestao de revisao, mas o destino canonico continua sendo a pessoa real.

## Historico auditavel e rollback

A operacao deve registrar uma trilha suficiente para auditoria e reversao.

Modelo conceitual recomendado:

- `person_claim_merges`
  - `id`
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
  - `created_at`
  - `applied_at`
  - `reverted_at`

- `person_claim_merge_items`
  - `merge_id`
  - `table_name`
  - `record_id`
  - `column_name`
  - `old_value`
  - `new_value`
  - `applied_at`
  - `reverted_at`

Essas tabelas ja existem como base da auditoria de claim. A fase 3 grava itens de merge para os vinculos operacionais e esportivos do elenco.

Estado implementado em 2026-07-29:

- a migration `20260729173000_revert_person_claim_merge.sql` criou a RPC `revert_person_claim_merge(p_merge_id uuid, p_reason text)`;
- apenas a presidencia do time pode executar o rollback;
- excecao administrativa: usuarios com `is_app_admin()` tambem podem executar o rollback;
- o motivo do rollback e obrigatorio;
- a RPC aceita apenas merges com `status = APPLIED`;
- a reversao percorre `person_claim_merge_items` em ordem inversa;
- `UPDATE` e `DEACTIVATE` restauram valores antigos;
- `INSERT` remove registros criados pelo merge;
- `DELETE` reinsere registros auditados quando houver snapshot suficiente;
- ao final, `person_claim_merges.status` passa para `REVERTED` e grava `reverted_at`, `reverted_by_user_id` e `rollback_reason`;
- a solicitacao original continua historicamente `APPROVED`; o estado reversivel fica no merge.

O rollback e transacional. Se alguma constraint ou alteracao posterior impedir a restauracao consistente, a operacao deve falhar inteira em vez de desfazer parcialmente o historico.

## Conflitos esperados

- `team_members`
  - a pessoa real ja pode possuir integrante ativo no mesmo time.

- `team_players`
  - o destino ja pode possuir vinculo esportivo ativo no mesmo time.

- `team_squad_players`
  - origem e destino podem estar na mesma categoria operacional.

- `team_squad_player_frame_assignments`
  - origem e destino podem estar no mesmo quadro da mesma categoria.

- `team_squad_staff_assignments`
  - origem e destino podem ter a mesma funcao no mesmo squad.

- `team_squad_staff_frame_assignments`
  - origem e destino podem estar configurados como tecnico no mesmo quadro.

- `match_players`
  - origem e destino podem coexistir na mesma partida/time.

- `match_attendance_responses`
  - presenca pode estar ligada ao integrante operacional.

## Pos-merge

- A `person` destino vira a referencia canonica.
- O `player` destino vira a referencia canonica esportiva quando houver merge de atleta.
- A origem operacional deve ser marcada como consolidada/inativa ou inutilizada de forma auditavel.
- Projecoes do atleta devem ser reconstruidas a partir dos fatos operacionais.
- O historico previo do destino deve permanecer.
- O historico criado pelo time na origem deve aparecer no destino.

## Criterios de aceite

- O fluxo diferencia claim de `person` e merge de `player`.
- O destino canonico de `person` e `player` esta explicito.
- As tabelas atuais de elenco por categoria/quadro e staff por categoria/quadro estao contempladas.
- Conflitos de unicidade estao previstos.
- A operacao deixa trilha auditavel.
- Ha rollback administrativo por RPC para consolidacoes ja aplicadas.

## Validacao tecnica atual

Em 2026-07-29, as fases 1, 2 e 3 foram aplicadas no Supabase remoto.

Validacoes executadas:

- duplicidade de solicitacao pendente bloqueada;
- duplicidade de camisa por quadro bloqueada;
- criacao, listagem, cancelamento e rejeicao testadas com `rollback`;
- aprovacao com merge auditavel testada com `rollback`;
- validacao de genero entre `persons.gender` e `team_squads.gender_category` corrigida com cast explicito entre enums distintos;
- rollback administrativo aplicado remotamente como `revert_person_claim_merge`;
- grants validados: `authenticated` pode executar `revert_person_claim_merge`, `anon` e `public` nao podem.

Atualizacao administrativa em 2026-07-29:

- a migration `20260729177000_allow_app_admin_sensitive_rpcs.sql` foi aplicada remotamente como `allow_app_admin_sensitive_rpcs`;
- admin global (`is_app_admin()`) pode ler claims recebidas, abrir detalhe de claim, aprovar/rejeitar claims e executar rollback de merge;
- as regras normais continuam iguais para usuarios comuns;
- `approve_person_claim_request` e `reject_person_claim_request` agora sao wrappers publicos que delegam para implementacoes internas sem execucao direta;
- a proxima etapa de UI deve consumir essa capacidade para que o admin global veja e opere claims/consolidacoes sem depender de vinculo com time.
