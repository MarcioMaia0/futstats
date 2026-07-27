---
title: Table Spec team_squad_staff_assignments
status: Draft
version: 0.1.0
owner: Product Architecture
last_update: 2026-07-21
related_documents:
  - ../../API/Teams_API.md
  - ../../Frontend/Screens/Team_Roster.md
  - Table_Spec_team_squads.md
  - Table_Spec_team_members.md
  - Table_Spec_user_team_roles.md
  - Table_Spec_team_squad_players.md
---

# Table Spec team_squad_staff_assignments

## Objetivo

Documentar `vínculo de função interna com categoria operacional do time (team_squad_staff_assignments)` em nível técnico.

## Finalidade

`team_squad_staff_assignments` representa que um integrante do time exerce uma função interna em uma categoria específica.

Exemplos:

- Maria é comissão do Futsal Sub-15 Feminino;
- João é diretor do Campo Adulto Masculino;
- Ana é presidência institucional do time em `user_team_roles`, mas também pode ser vinculada operacionalmente a uma categoria específica se necessário.

## O que `team_squad_staff_assignments` é

- vínculo operacional entre `team_members` e `team_squads`;
- camada para comissão, diretoria ou presidência por modalidade/categoria/gênero;
- complemento de escopo específico para papéis globais de `user_team_roles`.

## O que `team_squad_staff_assignments` não é

- não é vínculo esportivo de atleta;
- não substitui `team_members`;
- não substitui `user_team_roles`;
- não substitui `team_squad_players`;
- não impõe restrição de gênero da pessoa.

## Regra estrutural principal

Papéis globais continuam em `user_team_roles`.

Papéis específicos de uma categoria ficam em `team_squad_staff_assignments`.

Isso evita misturar:

- quem a pessoa é (`persons`);
- se ela pertence ao time (`team_members`);
- se ela é atleta (`team_players`);
- onde ela joga (`team_squad_players`);
- qual função global ela exerce (`user_team_roles`);
- qual função por categoria ela exerce (`team_squad_staff_assignments`).

## Estrutura física

- schema: `public`
- nome da tabela: `team_squad_staff_assignments`

## Campos

- `id` (uuid, PK, default `gen_random_uuid()`)
- `team_squad_id` (uuid, obrigatório, FK -> `team_squads.id`)
- `team_member_id` (uuid, obrigatório, FK -> `team_members.id`)
- `role` (enum `team_role`, obrigatório)
- `status` (enum `team_squad_staff_assignment_status`, obrigatório, default `ACTIVE`)
- `assigned_at` (timestamptz, nullable)
- `ended_at` (timestamptz, nullable)
- `created_by_user_id` (uuid, FK -> `users.id`, nullable)
- `created_at` (timestamptz, obrigatório)
- `updated_at` (timestamptz, obrigatório)

## Enums

### `team_squad_staff_assignment_status`

- `ACTIVE`
- `INACTIVE`
- `LEFT`
- `REMOVED`

### `team_role`

Reutiliza o enum global:

- `DIRECTOR`
- `PRESIDENT`
- `COMMITTEE`

## Regras de gênero

Não há validação de gênero da pessoa nessa tabela.

Uma pessoa de qualquer gênero pode exercer comissão, diretoria ou presidência em uma categoria masculina, feminina ou mista.

As regras estritas de gênero pertencem apenas ao vínculo esportivo de atleta em `team_squad_players`.

## Constraints e índices

- `pk_team_squad_staff_assignments`
  - chave primária em `id`
- FK `team_squad_id -> team_squads.id`
  - `on delete cascade`
- FK `team_member_id -> team_members.id`
  - `on delete cascade`
- FK `created_by_user_id -> users.id`
  - `on delete set null`
- `ck_team_squad_staff_assignments_ended_at_after_assigned_at`
  - `ended_at >= assigned_at` quando ambos existirem
- `uq_team_squad_staff_assignments_active_squad_member_role`
  - único por `team_squad_id + team_member_id + role` quando `status = ACTIVE`
- `idx_team_squad_staff_assignments_team_squad_id`
- `idx_team_squad_staff_assignments_team_member_id`
- `idx_team_squad_staff_assignments_role`
- `idx_team_squad_staff_assignments_status`

## Integridade entre time e categoria

`team_squad_staff_assignments` deve garantir que:

- a categoria pertence ao mesmo time do `team_member`;
- não é possível vincular integrante de um time em categoria de outro time.

Na migration atual, isso é validado por trigger `ensure_team_squad_staff_assignment_same_team()`.

## RLS

Leitura:

- integrantes do time podem ler atribuições por categoria;
- gestores do time podem ler atribuições por categoria.

Escrita:

- apenas gestores do time podem criar, alterar ou remover atribuições por categoria.

## Relações

- `team_squads.id -> team_squad_staff_assignments.team_squad_id`
- `team_members.id -> team_squad_staff_assignments.team_member_id`
- `users.id -> team_squad_staff_assignments.created_by_user_id`

## Nota de produto

O uso dessa tabela deve ser opcional.

Times pequenos podem manter comissão, diretoria e presidência globais apenas em `user_team_roles`.

Times maiores podem adicionar escopo por categoria sem duplicar pessoas, usuários, times ou atletas.
