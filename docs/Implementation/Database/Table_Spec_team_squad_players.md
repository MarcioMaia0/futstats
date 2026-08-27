---
title: Table Spec team_squad_players
status: Draft
version: 0.3.0
owner: Product Architecture
last_update: 2026-07-28
related_documents:
  - ../../API/Teams_API.md
  - ../../Frontend/Screens/Team_Roster.md
  - Table_Spec_team_squads.md
  - Table_Spec_team_players.md
  - Table_Spec_players.md
  - Table_Spec_persons.md
  - Table_Spec_team_squad_player_frame_assignments.md
---

# Table Spec team_squad_players

## Objetivo

Documentar o vinculo do atleta com categoria operacional do time (`team_squad_players`) em nivel tecnico.

## Finalidade

`team_squad_players` representa que um atleta oficial do time participa de uma categoria especifica.

Exemplo:

- Bruno e um unico `person`;
- Bruno e um unico `player`;
- Bruno tem um vinculo oficial com o time em `team_players`;
- Bruno pode ter vinculos em Futsal Sub-15 Masculino e Futsal Sub-17 Masculino.

## O que e

- vinculo operacional do atleta com uma categoria do time;
- ponte entre `team_players` e `team_squads`;
- camada onde um mesmo jogador pode aparecer em varias categorias;
- base para leitura de elenco por categoria.

## O que nao e

- nao e outro `player`;
- nao e outro `person`;
- nao substitui `team_players`;
- nao representa presenca em jogo;
- nao representa participacao efetiva em partida;
- nao guarda estatistica bruta;
- nao e a fonte atual de posicoes por quadro.

## Regra estrutural principal

Um jogador que atua no Sub-15 e no Sub-17 continua sendo o mesmo `person` e o mesmo `player`.

A multiplicidade fica em `team_squad_players`, nao em `players`.

## Regra de genero para atleta

`team_squad_players` e exclusivo para vinculo esportivo de atleta.

Por isso, a categoria operacional vinculada deve ter genero competitivo explicito:

- `team_squads.gender_category = MALE`; ou
- `team_squads.gender_category = FEMALE`.

Nao sao aceitos para vinculo de atleta:

- `team_squads.gender_category = MIXED`;
- `team_squads.gender_category = NOT_APPLICABLE`;
- `persons.gender = NON_BINARY`;
- `persons.gender = NOT_INFORMED`;
- `persons.gender is null`.

Validacao obrigatoria:

- se `team_squads.gender_category = MALE`, a pessoa do atleta precisa ter `persons.gender = MALE`;
- se `team_squads.gender_category = FEMALE`, a pessoa do atleta precisa ter `persons.gender = FEMALE`.

Essa regra pertence ao vinculo esportivo competitivo. Ela nao deve ser aplicada a comissao, diretoria ou presidencia.

## Estrutura fisica

- schema: `public`
- nome da tabela: `team_squad_players`

## Campos

- `id` (uuid, PK, default `gen_random_uuid()`)
- `team_squad_id` (uuid, obrigatorio, FK -> `team_squads.id`)
- `team_player_id` (uuid, obrigatorio, FK -> `team_players.id`)
- `status` (enum `team_squad_player_status`, obrigatorio, default `ACTIVE`)
- `joined_at` (timestamptz, nullable)
- `left_at` (timestamptz, nullable)
- `default_jersey_number` (smallint, nullable)
- `created_by_user_id` (uuid, FK -> `users.id`, nullable)
- `created_at` (timestamptz, obrigatorio)
- `updated_at` (timestamptz, obrigatorio)

## Enums

### `team_squad_player_status`

- `ACTIVE`
- `INACTIVE`
- `LEFT`
- `REMOVED`

## Constraints e indices

- `pk_team_squad_players`
  - chave primaria em `id`
- FK `team_squad_id -> team_squads.id`
  - `on delete cascade`
- FK `team_player_id -> team_players.id`
  - `on delete cascade`
- FK `created_by_user_id -> users.id`
  - `on delete set null`
- `ck_team_squad_players_left_at_after_joined_at`
  - `left_at >= joined_at` quando ambos existirem
- `ck_team_squad_players_default_jersey_number_positive`
  - camisa padrao positiva quando informada
- `uq_team_squad_players_active_squad_player`
  - unico por `team_squad_id + team_player_id` quando `status = ACTIVE`
- `idx_team_squad_players_team_squad_id`
- `idx_team_squad_players_team_player_id`
- `idx_team_squad_players_status`

## Integridade entre time e categoria

`team_squad_players` deve garantir que:

- a categoria pertence ao mesmo time do `team_player`;
- nao e possivel vincular jogador de um time em categoria de outro time;
- a categoria do atleta e `MALE` ou `FEMALE`;
- o genero canonico da pessoa do atleta coincide com o genero da categoria.

Na migration atual, isso e validado por trigger `ensure_team_squad_player_same_team()`.

## Regras de negocio

1. Um `team_player` pode estar em zero, uma ou mais categorias.
2. Um `player` nao deve ser duplicado para participar de mais de uma categoria.
3. Um vinculo removido ou historico pode coexistir com vinculo ativo futuro.
4. Jogador sem categoria deve aparecer em leitura de elenco como "Sem categoria definida".
5. `default_jersey_number` existe como referencia legada por categoria; para configuracao atual por quadro, usar `team_squad_player_frame_assignments.default_jersey_number`.
6. Posicao, quadro e titularidade podem variar por categoria, mas devem ficar em camadas proprias quando exigirem historico ou regras especificas.

## Uso atual no app

O modal `Configurar integrante` da tela de elenco permite editar categorias do atleta, posicoes por quadro e numero de camisa por quadro.

Persistencia:

- leitura atual: `fetchTeamRoster` busca `team_squad_player_frame_assignments.default_jersey_number`;
- fallback legado: `fetchTeamRoster` ainda pode usar `team_squad_players.default_jersey_number` quando o quadro ainda nao tem camisa propria;
- escrita atual: RPC `save_team_roster_member_config(uuid, jsonb)` aceita `jersey_numbers_by_squad_frame`;
- escrita na criacao rapida: RPC `create_team_roster_quick_person(uuid, jsonb)` aceita `sport_contexts[].default_jersey_number`;
- escrita no aceite de solicitacao: RPC `approve_team_join_request(uuid, approved_membership_mode, jsonb)` aceita `sport_contexts[].default_jersey_number`;
- cada chave de `jersey_numbers_by_squad_frame` representa um `team_squad_id`, e cada subchave representa `FIRST_FRAME` ou `SECOND_FRAME`;
- o valor pode ser numero positivo ou `null` para limpar a camisa daquele quadro.

## Relacoes

- `team_squads.id -> team_squad_players.team_squad_id`
- `team_players.id -> team_squad_players.team_player_id`
- `players.id -> team_players.player_id`
- `persons.id -> players.person_id`
- `team_squad_players` e complementada por `team_squad_player_frame_assignments`

## Fluxos que usam

- Team Roster
- configuracao de integrantes
- criacao rapida de jogador
- aprovacao de solicitacao de entrada
- agenda e jogos em evolucao futura

## Resumo

`team_squad_players` resolve a necessidade de um atleta participar de varias categorias sem duplicar sua identidade esportiva. O historico individual continua consolidado no mesmo `player`; a leitura por categoria usa este vinculo operacional.
