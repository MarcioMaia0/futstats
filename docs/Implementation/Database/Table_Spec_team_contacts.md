---
title: Table Spec team_contacts
status: Draft
version: 0.2.0
owner: Product Architecture
last_update: 2026-08-05
related_documents:
  - Table_Spec_teams.md
  - Table_Spec_persons.md
  - Table_Spec_users.md
  - Table_Spec_team_contact_squads.md
  - Table_Spec_team_squads.md
  - ../../Frontend/Screens/Team_Settings.md
---

# Table Spec team_contacts

## Objetivo

Documentar o cadastro de contatos operacionais do time.

## Finalidade

`team_contacts` representa a pessoa responsavel por conversas operacionais de jogo de um time, como combinacao de amistosos e contato com adversarios.

O contato pode ou nao ser usuario do app.

## O que e

- cadastro operacional do time;
- contato usado por agenda, partidas e relacionamento com adversarios;
- pode referenciar `persons` e `users` quando existir pessoa/user correspondente;
- pode ser manual/externo quando o contato nao usa o app.

## O que nao e

- nao substitui `team_members`;
- nao concede permissao de gestao;
- nao define papel de diretoria, comissao ou presidencia;
- nao substitui `team_squad_staff_assignments`;
- nao representa adversario local.

## Estrutura fisica

- schema: `public`
- nome da tabela: `team_contacts`
- migration aplicada: `20260803207000_create_team_contacts.sql`

## Campos

- `id` (uuid, PK, default `gen_random_uuid()`)
- `team_id` (uuid, obrigatorio, FK -> `teams.id`)
- `person_id` (uuid, nullable, FK -> `persons.id`)
- `user_id` (uuid, nullable, FK -> `users.id`)
- `display_name` (text, obrigatorio)
- `contact_phone` (text, obrigatorio)
- `contact_email` (text, nullable)
- `notes` (text, nullable)
- `status` (text, obrigatorio, default `ACTIVE`)
- `created_by_user_id` (uuid, nullable, FK -> `users.id`)
- `created_at` (timestamptz, obrigatorio)
- `updated_at` (timestamptz, obrigatorio)

## Status

- `ACTIVE`
- `ARCHIVED`

## Regras

- `display_name` nao pode ser vazio.
- `contact_phone` e obrigatorio porque e o dado operacional principal.
- `contact_email` e opcional, mas nao pode ser string vazia quando preenchido.
- `person_id` e `user_id` sao opcionais.
- Quando `user_id` existir, ele deve ser usado apenas como referencia de identidade/contato; permissoes continuam em papeis do time.
- A cobertura de contexto nao fica nesta tabela; fica em `team_contact_squads`.

## RLS

Leitura:

- integrantes do time podem ler contatos ativos do time;
- gestores do time podem ler contatos ativos do time.

Escrita:

- apenas gestores do time podem criar, editar ou arquivar contatos.

## RPCs

Migration aplicada cria:

- `get_team_contacts(p_team_id uuid)`
- `save_team_contact(p_team_id uuid, p_contact_id uuid, p_payload jsonb)`
- `archive_team_contact(p_team_id uuid, p_contact_id uuid)`
- `search_team_contact_candidates(p_team_id uuid, p_query text)`

## Estado em 2026-08-05

- O front e o service local foram implementados.
- A migration foi aplicada remotamente via Supabase MCP.
- `get_team_contacts`, `save_team_contact`, `archive_team_contact` e `search_team_contact_candidates` estao disponiveis para uso pelo app.
- `get_team_scheduled_matches` pode usar esses dados para retornar o contato do adversario quando o adversario e um time do app e possui contato ativo compativel com o contexto do jogo.
- Nao usar `supabase db push` para reaplicar ou reconciliar este pacote.
