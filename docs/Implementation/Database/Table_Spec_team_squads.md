---
title: Table Spec team_squads
status: Draft
version: 0.1.0
owner: Product Architecture
last_update: 2026-07-20
related_documents:
  - ../../API/Teams_API.md
  - ../../Frontend/Screens/Team_Roster.md
  - Table_Spec_teams.md
  - Table_Spec_team_modalities.md
  - Table_Spec_team_squad_players.md
  - Table_Spec_team_squad_staff_assignments.md
  - Table_Spec_team_players.md
  - Table_Spec_scheduled_matches.md
---

# Table Spec team_squads

## Objetivo

Documentar `categorias operacionais do time (team_squads)` em nível técnico.

## Finalidade

`team_squads` representa uma subdivisão operacional dentro de um time.

Ela permite que um time organize elencos e leituras por combinação de:

- modalidade;
- categoria etária;
- gênero.

Exemplos:

- Futsal Sub-15 Masculino;
- Futsal Sub-17 Masculino;
- Society Adulto Feminino;
- Campo Sub-12 Misto.

## O que `team_squads` é

- categoria operacional dentro de um time;
- recorte de elenco, agenda, jogos, publicações e estatísticas;
- fonte para filtros de contexto na experiência do time;
- estrutura para times maiores sem criar vários registros em `teams`.

## O que `team_squads` não é

- não é outro time;
- não é modalidade isolada;
- não é quadro;
- não é papel de gestão;
- não substitui `team_members`;
- não substitui `team_players`.

## Regra estrutural principal

`teams` continua sendo a organização principal.

`team_squads` divide o time em categorias operacionais. Isso evita duplicar time, escudo, tema, diretoria, redes sociais e histórico institucional.

## Estrutura física

- schema: `public`
- nome da tabela: `team_squads`

## Campos

- `id` (uuid, PK, default `gen_random_uuid()`)
- `team_id` (uuid, obrigatório, FK -> `teams.id`)
- `name` (text, obrigatório)
- `modality` (enum `sport_modality`, obrigatório)
- `age_category` (enum `team_squad_age_category`, obrigatório, default `OPEN`)
- `gender_category` (enum `team_squad_gender_category`, obrigatório, default `NOT_APPLICABLE`)
- `status` (enum `team_squad_status`, obrigatório, default `ACTIVE`)
- `display_order` (integer, obrigatório, default `0`)
- `created_by_user_id` (uuid, FK -> `users.id`, nullable)
- `created_at` (timestamptz, obrigatório)
- `updated_at` (timestamptz, obrigatório)

## Enums

### `team_squad_age_category`

- `SUB_07`
- `SUB_09`
- `SUB_10`
- `SUB_11`
- `SUB_12`
- `SUB_13`
- `SUB_15`
- `SUB_17`
- `SUB_20`
- `ADULT`
- `OPEN`

### `team_squad_gender_category`

- `MALE`
- `FEMALE`
- `MIXED`
- `NOT_APPLICABLE`

### `team_squad_status`

- `ACTIVE`
- `INACTIVE`
- `ARCHIVED`

## Constraints e índices

- `pk_team_squads`
  - chave primária em `id`
- FK `team_id -> teams.id`
  - `on delete cascade`
- FK `created_by_user_id -> users.id`
  - `on delete set null`
- `ck_team_squads_name_not_blank`
  - `btrim(name) <> ''`
- `ck_team_squads_display_order_non_negative`
  - `display_order >= 0`
- `uq_team_squads_active_context`
  - único por `team_id + modality + age_category + gender_category` quando `status = ACTIVE`
- `idx_team_squads_team_id`
- `idx_team_squads_team_id_modality`
- `idx_team_squads_status`

## Regras de negócio

1. Um time pode ter zero, uma ou mais categorias.
2. Times pequenos podem operar sem expor categorias na UI.
3. Times com uma única categoria não precisam mostrar filtro visual de categoria.
4. Uma categoria sempre pertence a um único time.
5. Uma categoria sempre possui uma modalidade.
6. Categoria etária e gênero fazem parte do contexto operacional da categoria.
7. `OPEN` representa categoria aberta/geral por idade.
8. `NOT_APPLICABLE` representa que gênero não foi usado como separador operacional.
9. `team_squads` não duplica identidade institucional do time.

## Compatibilidade inicial

Para times que já possuem `team_modalities`, a migration pode criar categorias gerais por modalidade:

- Futsal Geral;
- Society Geral;
- Campo Geral.

Essa criação não deve mover jogadores automaticamente para categoria, porque isso pode classificar atletas em contexto errado.

## Relações

- `teams.id -> team_squads.team_id`
- `team_squads.id -> team_squad_players.team_squad_id`
- `team_squads.id -> team_squad_staff_assignments.team_squad_id`
- `team_squads.id -> scheduled_matches.team_squad_id` em evolução futura
- `team_squads.id -> matches.team_squad_id` em evolução futura
- `team_squads.id -> posts.team_squad_id` em evolução futura

## Fluxos que usam

- Team Settings
- Team Roster
- configuração de integrantes
- criação rápida de jogador
- aprovação de solicitação de entrada
- agenda e jogos em evolução futura
- publicações e estatísticas em evolução futura

## Resumo

`team_squads` é a camada que permite o FUTSTATS atender times simples e clubes mais organizados sem transformar cada Sub-15, Sub-17 ou feminino em outro time.
