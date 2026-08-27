---
title: Table Spec team_squad_staff_assignments
status: Draft
version: 0.2.0
owner: Product Architecture
last_update: 2026-07-28
related_documents:
  - ../../API/Teams_API.md
  - ../../Frontend/Screens/Team_Roster.md
  - Table_Spec_team_squads.md
  - Table_Spec_team_members.md
  - Table_Spec_user_team_roles.md
  - Table_Spec_team_squad_players.md
  - Table_Spec_team_squad_staff_frame_assignments.md
---

# Table Spec team_squad_staff_assignments

## Objetivo

Documentar o vinculo de funcao interna com categoria operacional do time (`team_squad_staff_assignments`) em nivel tecnico.

## Finalidade

`team_squad_staff_assignments` representa que um integrante do time exerce uma funcao interna em uma categoria especifica.

Para `DIRECTOR` e `COMMITTEE`, essa tabela e o escopo operacional real: a pessoa so aparece na modalidade/categoria/genero em que tiver vinculo ativo.

Para `PRESIDENT`, a regra de produto e diferente: presidencia e poder global do time. A tabela deve receber vinculos ativos de `PRESIDENT` para todos os `team_squads` ativos apenas para permitir exibicao correta em todos os filtros da tela de elenco.

Exemplos:

- Maria e comissao do Futsal Sub-15 Feminino;
- Joao e diretor do Campo Adulto Masculino;
- Ana e presidencia institucional do time em `user_team_roles`; para exibicao no elenco, tambem deve aparecer como `PRESIDENT` em todos os `team_squads` ativos.

## Diferenca para `user_team_roles`

`team_squad_staff_assignments` e a fonte operacional para exibicao e configuracao de funcoes por categoria.

Ela nao pergunta se um usuario tem poder global no time. Ela pergunta se um `team_member` exerce uma funcao em um `team_squad`.

Resumo:

- `user_team_roles` fica no eixo `users -> teams`.
- `team_squad_staff_assignments` fica no eixo `team_members -> team_squads`.
- `user_team_roles` exige usuario autenticavel.
- `team_squad_staff_assignments` aceita integrante operacional sem usuario.
- `DIRECTOR` e `COMMITTEE` em `team_squad_staff_assignments` sao recortes reais de exibicao e atuacao por modalidade/categoria/genero.
- `PRESIDENT` continua sendo papel global em `user_team_roles`; nessa tabela ele aparece como materializacao tecnica para todos os squads ativos.
- `team_squad_staff_assignments` deve alimentar os cards filtrados de comissao, diretoria e presidencia na tela de elenco.

## O que e

- vinculo operacional entre `team_members` e `team_squads`;
- camada para comissao e diretoria por modalidade/categoria/genero;
- camada de materializacao da presidencia global em todos os recortes ativos do time;
- complemento de escopo especifico para papeis globais de `user_team_roles`.

## O que nao e

- nao e vinculo esportivo de atleta;
- nao substitui `team_members`;
- nao substitui `user_team_roles`;
- nao substitui `team_squad_players`;
- nao impoe restricao de genero da pessoa;
- nao detalha funcao por quadro.

## Regra estrutural principal

Papeis globais continuam em `user_team_roles`.

Papeis especificos de uma categoria ficam em `team_squad_staff_assignments`.

Excecao de produto: `PRESIDENT` e global. Quando uma pessoa assume a presidencia, o backend deve:

- manter `user_team_roles.role = PRESIDENT` ativo;
- inativar papeis globais incompatíveis, como `DIRECTOR` e `COMMITTEE`;
- inativar vinculos operacionais antigos de `DIRECTOR` da mesma pessoa;
- criar ou manter vinculos `team_squad_staff_assignments.role = PRESIDENT` ativos para todos os `team_squads` ativos do time.

Essa materializacao evita que a tela de elenco mostre presidencia vazia quando o usuario filtra por modalidade, categoria ou genero.

Isso evita misturar:

- quem a pessoa e (`persons`);
- se ela pertence ao time (`team_members`);
- se ela e atleta (`team_players`);
- onde ela joga (`team_squad_players`);
- qual funcao global ela exerce (`user_team_roles`);
- qual funcao por categoria ela exerce (`team_squad_staff_assignments`);
- qual funcao por quadro ela exerce (`team_squad_staff_frame_assignments`).

## Estrutura fisica

- schema: `public`
- nome da tabela: `team_squad_staff_assignments`

## Campos

- `id` (uuid, PK, default `gen_random_uuid()`)
- `team_squad_id` (uuid, obrigatorio, FK -> `team_squads.id`)
- `team_member_id` (uuid, obrigatorio, FK -> `team_members.id`)
- `role` (enum `team_role`, obrigatorio)
- `status` (enum `team_squad_staff_assignment_status`, obrigatorio, default `ACTIVE`)
- `assigned_at` (timestamptz, nullable)
- `ended_at` (timestamptz, nullable)
- `created_by_user_id` (uuid, FK -> `users.id`, nullable)
- `created_at` (timestamptz, obrigatorio)
- `updated_at` (timestamptz, obrigatorio)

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

## Regras de genero

Nao ha validacao de genero da pessoa nessa tabela.

Uma pessoa de qualquer genero pode exercer comissao, diretoria ou presidencia em uma categoria masculina, feminina ou mista.

As regras estritas de genero pertencem apenas ao vinculo esportivo de atleta em `team_squad_players`.

## Constraints e indices

- `pk_team_squad_staff_assignments`
  - chave primaria em `id`
- FK `team_squad_id -> team_squads.id`
  - `on delete cascade`
- FK `team_member_id -> team_members.id`
  - `on delete cascade`
- FK `created_by_user_id -> users.id`
  - `on delete set null`
- `ck_team_squad_staff_assignments_ended_at_after_assigned_at`
  - `ended_at >= assigned_at` quando ambos existirem
- `uq_team_squad_staff_assignments_active_squad_member_role`
  - unico por `team_squad_id + team_member_id + role` quando `status = ACTIVE`
- `idx_team_squad_staff_assignments_team_squad_id`
- `idx_team_squad_staff_assignments_team_member_id`
- `idx_team_squad_staff_assignments_role`
- `idx_team_squad_staff_assignments_status`

## Integridade entre time e categoria

`team_squad_staff_assignments` deve garantir que:

- a categoria pertence ao mesmo time do `team_member`;
- nao e possivel vincular integrante de um time em categoria de outro time.

Na migration atual, isso e validado por trigger `ensure_team_squad_staff_assignment_same_team()`.

## RLS

Leitura:

- integrantes do time podem ler atribuicoes por categoria;
- gestores do time podem ler atribuicoes por categoria.

Escrita:

- apenas gestores do time podem criar, alterar ou remover atribuicoes por categoria.

## Relacoes

- `team_squads.id -> team_squad_staff_assignments.team_squad_id`
- `team_members.id -> team_squad_staff_assignments.team_member_id`
- `users.id -> team_squad_staff_assignments.created_by_user_id`

## Relacao com funcoes por quadro

Quando for necessario indicar que uma pessoa da comissao e tecnico, auxiliar ou outra funcao de um quadro especifico, usar `team_squad_staff_frame_assignments`.

Esta tabela continua sendo o vinculo de escopo por categoria. `team_squad_staff_frame_assignments` detalha quadro e funcao operacional dentro desse escopo.

No estado atual do produto, a funcao de tecnico por quadro usa `team_squad_staff_frame_assignments.staff_function = HEAD_COACH`.

## Nota de produto

O uso dessa tabela deve ser opcional.

Times pequenos podem manter comissao e diretoria globais apenas em `user_team_roles` quando a interface nao precisar de recorte por categoria.

Times maiores devem adicionar escopo de comissao e diretoria por categoria sem duplicar pessoas, usuarios, times ou atletas.

Presidencia nao deve ser configurada caso a caso como diretoria ou comissao. Por ser o papel maximo do time, deve ser refletida em todos os recortes ativos.
