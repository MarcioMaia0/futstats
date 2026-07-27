---
title: Table Spec team_squad_players
status: Draft
version: 0.2.0
owner: Product Architecture
last_update: 2026-07-21
related_documents:
  - ../../API/Teams_API.md
  - ../../Frontend/Screens/Team_Roster.md
  - Table_Spec_team_squads.md
  - Table_Spec_team_players.md
  - Table_Spec_players.md
  - Table_Spec_persons.md
---

# Table Spec team_squad_players

## Objetivo

Documentar `vínculo do atleta com categoria operacional do time (team_squad_players)` em nível técnico.

## Finalidade

`team_squad_players` representa que um atleta oficial do time participa de uma categoria específica.

Exemplo:

- Bruno é um único `person`;
- Bruno é um único `player`;
- Bruno tem um vínculo oficial com o time em `team_players`;
- Bruno pode ter vínculos em:
  - Futsal Sub-15 Masculino;
  - Futsal Sub-17 Masculino.

## O que `team_squad_players` é

- vínculo operacional do atleta com uma categoria do time;
- ponte entre `team_players` e `team_squads`;
- camada onde um mesmo jogador pode aparecer em várias categorias;
- base para leitura de elenco por categoria.

## O que `team_squad_players` não é

- não é outro `player`;
- não é outro `person`;
- não substitui `team_players`;
- não representa presença em jogo;
- não representa participação efetiva em partida;
- não guarda estatística bruta.

## Regra estrutural principal

Um jogador que atua no Sub-15 e no Sub-17 continua sendo o mesmo `person` e o mesmo `player`.

A multiplicidade fica em `team_squad_players`, não em `players`.

## Regra de gênero para atleta

`team_squad_players` é exclusivo para vínculo esportivo de atleta.

Por isso, a categoria operacional vinculada deve ter gênero competitivo explícito:

- `team_squads.gender_category = MALE`; ou
- `team_squads.gender_category = FEMALE`.

Não são aceitos para vínculo de atleta:

- `team_squads.gender_category = MIXED`;
- `team_squads.gender_category = NOT_APPLICABLE`;
- `persons.gender = NON_BINARY`;
- `persons.gender = NOT_INFORMED`;
- `persons.gender is null`.

Validação obrigatória:

- se `team_squads.gender_category = MALE`, a pessoa do atleta precisa ter `persons.gender = MALE`;
- se `team_squads.gender_category = FEMALE`, a pessoa do atleta precisa ter `persons.gender = FEMALE`.

Essa regra pertence ao vínculo esportivo competitivo. Ela não deve ser aplicada a comissão, diretoria ou presidência.

## Estrutura física

- schema: `public`
- nome da tabela: `team_squad_players`

## Campos

- `id` (uuid, PK, default `gen_random_uuid()`)
- `team_squad_id` (uuid, obrigatório, FK -> `team_squads.id`)
- `team_player_id` (uuid, obrigatório, FK -> `team_players.id`)
- `status` (enum `team_squad_player_status`, obrigatório, default `ACTIVE`)
- `joined_at` (timestamptz, nullable)
- `left_at` (timestamptz, nullable)
- `default_jersey_number` (smallint, nullable)
- `created_by_user_id` (uuid, FK -> `users.id`, nullable)
- `created_at` (timestamptz, obrigatório)
- `updated_at` (timestamptz, obrigatório)

## Enums

### `team_squad_player_status`

- `ACTIVE`
- `INACTIVE`
- `LEFT`
- `REMOVED`

## Constraints e índices

- `pk_team_squad_players`
  - chave primária em `id`
- FK `team_squad_id -> team_squads.id`
  - `on delete cascade`
- FK `team_player_id -> team_players.id`
  - `on delete cascade`
- FK `created_by_user_id -> users.id`
  - `on delete set null`
- `ck_team_squad_players_left_at_after_joined_at`
  - `left_at >= joined_at` quando ambos existirem
- `ck_team_squad_players_default_jersey_number_positive`
  - camisa padrão positiva quando informada
- `uq_team_squad_players_active_squad_player`
  - único por `team_squad_id + team_player_id` quando `status = ACTIVE`
- `idx_team_squad_players_team_squad_id`
- `idx_team_squad_players_team_player_id`
- `idx_team_squad_players_status`

## Integridade entre time e categoria

`team_squad_players` deve garantir que:

- a categoria pertence ao mesmo time do `team_player`;
- não é possível vincular jogador de um time em categoria de outro time.
- a categoria do atleta é `MALE` ou `FEMALE`;
- o gênero canônico da pessoa do atleta coincide com o gênero da categoria.

Na migration atual, isso é validado por trigger `ensure_team_squad_player_same_team()`.

## Regras de negócio

1. Um `team_player` pode estar em zero, uma ou mais categorias.
2. Um `player` não deve ser duplicado para participar de mais de uma categoria.
3. Um vínculo removido ou histórico pode coexistir com vínculo ativo futuro.
4. Jogador sem categoria deve aparecer em leitura de elenco como "Sem categoria definida".
5. Camisa padrão por categoria é opcional.
6. Posição, quadro e titularidade podem variar por categoria, mas devem ficar em camadas próprias quando exigirem histórico ou regras específicas.

## Relações

- `team_squads.id -> team_squad_players.team_squad_id`
- `team_players.id -> team_squad_players.team_player_id`
- `players.id -> team_players.player_id`
- `persons.id -> players.person_id`

## Fluxos que usam

- Team Roster
- configuração de integrantes
- criação rápida de jogador
- aprovação de solicitação de entrada
- agenda e jogos em evolução futura

## Resumo

`team_squad_players` resolve a necessidade de um atleta participar de várias categorias sem duplicar sua identidade esportiva. O histórico individual continua consolidado no mesmo `player`; a leitura por categoria usa este vínculo operacional.
