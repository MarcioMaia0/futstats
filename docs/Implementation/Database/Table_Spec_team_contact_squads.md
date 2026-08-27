---
title: Table Spec team_contact_squads
status: Draft
version: 0.2.0
owner: Product Architecture
last_update: 2026-08-05
related_documents:
  - Table_Spec_team_contacts.md
  - Table_Spec_team_squads.md
  - ../../Frontend/Screens/Team_Settings.md
---

# Table Spec team_contact_squads

## Objetivo

Documentar o vinculo entre contatos operacionais do time e os contextos reais do time.

## Finalidade

`team_contact_squads` define por quais `team_squads` um contato responde.

O uso de `team_squad_id` evita gravar texto livre de modalidade/categoria/genero e garante que o contato sempre aponte para contextos ativos/reais do time.

## O que e

- tabela de relacionamento entre `team_contacts` e `team_squads`;
- fonte para badges inteligentes de contexto no card `Contato do time`;
- base para escolher contato correto em agendamentos e detalhes de jogos.

## O que nao e

- nao e papel de gestao;
- nao representa jogador ou comissao;
- nao substitui `team_squad_staff_assignments`;
- nao guarda dados de telefone/e-mail.

## Estrutura fisica

- schema: `public`
- nome da tabela: `team_contact_squads`
- migration aplicada: `20260803207000_create_team_contacts.sql`

## Campos

- `id` (uuid, PK, default `gen_random_uuid()`)
- `team_contact_id` (uuid, obrigatorio, FK -> `team_contacts.id`)
- `team_squad_id` (uuid, obrigatorio, FK -> `team_squads.id`)
- `created_at` (timestamptz, obrigatorio)

## Constraints e indices

- unico por `team_contact_id + team_squad_id`;
- indice por `team_contact_id`;
- indice por `team_squad_id`;
- trigger `ensure_team_contact_squad_same_team()` para impedir vinculo de contato de um time com squad de outro time.

## Regras

- Um contato pode cobrir um ou varios squads.
- Um squad pode ter mais de um contato se o produto permitir isso.
- A UI atual cria/edita um contato com uma lista de squads selecionados por filtros inteligentes.
- Se o contato cobre todos os squads ativos do time, o badge visual deve ser `Todos os contextos`.
- Se cobre todos os squads de uma modalidade, o badge visual pode ser apenas a modalidade.

## RLS

Leitura:

- integrantes do time podem ler os contextos dos contatos do time;
- gestores do time podem ler os contextos dos contatos do time.

Escrita:

- apenas gestores do time podem criar, editar ou remover vinculos de contexto.

## Estado em 2026-08-05

- O front local ja monta a selecao final como `team_squad_ids`.
- A migration foi aplicada remotamente via Supabase MCP.
- `get_team_contacts` e `save_team_contact` foram habilitadas para cadastro real de contatos.
- O vinculo por `team_squad_id` e usado para selecionar o contato correto do adversario na leitura de agenda.
