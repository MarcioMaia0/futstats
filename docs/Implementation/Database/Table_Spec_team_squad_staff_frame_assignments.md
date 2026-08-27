---
title: Table Spec team_squad_staff_frame_assignments
status: Draft
version: 0.2.0
owner: Product Architecture
last_update: 2026-07-27
related_documents:
  - ../../API/Teams_API.md
  - ../../Frontend/Screens/Team_Roster.md
  - Table_Spec_team_squads.md
  - Table_Spec_team_members.md
  - Table_Spec_team_squad_staff_assignments.md
  - Table_Spec_team_player_frame_defaults.md
---

# Table Spec team_squad_staff_frame_assignments

## Objetivo

Documentar `team_squad_staff_frame_assignments`, a camada granular para funcoes da comissao por categoria operacional e quadro.

## Finalidade

`team_squad_staff_frame_assignments` representa que um integrante da comissao exerce uma funcao especifica em um quadro de uma categoria.

Exemplos:

- Joao e tecnico do 1o quadro do Futsal Adulto Masculino;
- Maria e auxiliar tecnica do 2o quadro do Society Sub-20 Feminino;
- Carlos e preparador fisico do 1o quadro do Campo Adulto Masculino.

## O que esta tabela e

- vinculo granular entre `team_members`, `team_squads`, quadro e funcao da comissao;
- camada especifica para funcoes como tecnico, auxiliar, preparador, analista ou area medica;
- complemento de `team_squad_staff_assignments`.

## O que esta tabela nao e

- nao substitui `team_squad_staff_assignments`;
- nao substitui `team_members`;
- nao substitui `user_team_roles`;
- nao cria novo time, nova categoria ou novo atleta;
- nao representa escalacao factual de uma partida.

## Regra estrutural principal

`team_squad_staff_assignments` responde se a pessoa atua como comissao em uma categoria.

`team_squad_staff_frame_assignments` responde em qual quadro e com qual funcao ela atua dentro dessa categoria.

Essa separacao evita misturar:

- pertencimento ao time (`team_members`);
- escopo operacional por categoria (`team_squad_staff_assignments`);
- funcao operacional por quadro (`team_squad_staff_frame_assignments`);
- staff factual de uma partida (`match_staff`).

## Estrutura fisica

- schema: `public`
- nome da tabela: `team_squad_staff_frame_assignments`

## Campos

- `id` (uuid, PK, default `gen_random_uuid()`)
- `team_squad_id` (uuid, obrigatorio, FK -> `team_squads.id`)
- `team_member_id` (uuid, obrigatorio, FK -> `team_members.id`)
- `role` (enum `team_role`, obrigatorio, default `COMMITTEE`)
- `staff_function` (enum `team_squad_staff_function`, obrigatorio)
- `frame_type` (enum `default_frame_type`, obrigatorio)
- `status` (enum `team_squad_staff_assignment_status`, obrigatorio, default `ACTIVE`)
- `assigned_at` (timestamptz, nullable)
- `ended_at` (timestamptz, nullable)
- `created_by_user_id` (uuid, FK -> `users.id`, nullable)
- `created_at` (timestamptz, obrigatorio)
- `updated_at` (timestamptz, obrigatorio)

## Enums

### `team_squad_staff_function`

- `HEAD_COACH`
- `ASSISTANT_COACH`
- `PHYSICAL_TRAINER`
- `GOALKEEPER_COACH`
- `ANALYST`
- `MEDICAL`
- `OTHER`

### `default_frame_type`

Reutiliza o enum existente:

- `FIRST_FRAME`
- `SECOND_FRAME`

`UNASSIGNED` nao e aceito nessa tabela, porque a funcao por quadro precisa apontar para um quadro real.

### `team_squad_staff_assignment_status`

Reutiliza o enum existente:

- `ACTIVE`
- `INACTIVE`
- `LEFT`
- `REMOVED`

## Regras de papel

Nesta primeira versao, `role` fica restrito a `COMMITTEE`.

Diretoria e presidencia continuam podendo ser vinculadas por categoria em `team_squad_staff_assignments`, mas nao recebem funcao por quadro como tecnico.

## Regras de genero

Nao ha validacao de genero da pessoa nessa tabela.

Uma pessoa de qualquer genero pode exercer funcao de comissao em uma categoria masculina, feminina ou mista.

As regras estritas de genero pertencem apenas ao vinculo esportivo de atleta em `team_squad_players`.

## Constraints e indices

- chave primaria em `id`
- FK `team_squad_id -> team_squads.id`
  - `on delete cascade`
- FK `team_member_id -> team_members.id`
  - `on delete cascade`
- FK `created_by_user_id -> users.id`
  - `on delete set null`
- `ck_team_squad_staff_frame_assignments_committee_role`
  - garante `role = COMMITTEE`
- `ck_team_squad_staff_frame_assignments_frame_type`
  - aceita apenas `FIRST_FRAME` ou `SECOND_FRAME`
- `ck_team_squad_staff_frame_assignments_ended_at_after_assigned_at`
  - `ended_at >= assigned_at` quando ambos existirem
- `uq_team_squad_staff_frame_assignments_active_context`
  - unico por `team_squad_id + team_member_id + role + staff_function + frame_type` quando `status = ACTIVE`
- indices por `team_squad_id`, `team_member_id`, `staff_function`, `frame_type` e `status`

## Integridade entre time e categoria

A tabela garante que:

- a categoria pertence ao mesmo time do `team_member`;
- nao e possivel vincular integrante de um time em quadro de categoria de outro time.

Na migration atual, isso e validado por trigger `ensure_team_squad_staff_frame_assignment_same_team()`.

## RLS

Leitura:

- integrantes do time podem ler funcoes de comissao por quadro;
- gestores do time podem ler funcoes de comissao por quadro.

Escrita:

- apenas gestores do time podem criar, alterar ou remover funcoes de comissao por quadro.

## Relacoes

- `team_squads.id -> team_squad_staff_frame_assignments.team_squad_id`
- `team_members.id -> team_squad_staff_frame_assignments.team_member_id`
- `users.id -> team_squad_staff_frame_assignments.created_by_user_id`

## Nota de produto

Essa tabela habilita o fluxo em que a gestao marca um integrante da comissao como tecnico do 1o ou 2o quadro de uma modalidade/categoria.

No fluxo de aprovacao de solicitacao, a RPC `approve_team_join_request` recebe `staff_frame_assignments` e cria os vinculos ativos nessa tabela com `staff_function = HEAD_COACH`.

No fluxo de configuracao de integrante do elenco, a RPC `save_team_roster_member_config` tambem recebe `staff_frame_assignments`. O payload e tratado como estado autoritativo para `HEAD_COACH` daquele integrante: vinculos antigos de tecnico por quadro sao inativados e os vinculos enviados sao recriados como ativos.

Na leitura do elenco, tecnicos por quadro podem ser renderizados dentro da lista do quadro correspondente, normalmente ao final do grupo de atletas. Esse comportamento e visual; a fonte de verdade continua sendo esta tabela.

Times pequenos podem ignorar essa camada e manter apenas o vinculo de comissao por categoria em `team_squad_staff_assignments`.
