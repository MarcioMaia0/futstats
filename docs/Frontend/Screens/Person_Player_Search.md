---
title: Person and Player Search Screen
status: Draft
version: 0.1.0
owner: Product Architecture
last_update: 2026-07-29
related_documents:
  - Team_Roster.md
  - ../../Implementation/UX/Flows/Player_Claim_Flow.md
  - ../../Implementation/Database/Table_Spec_persons.md
  - ../../Implementation/Database/Table_Spec_players.md
---

# Person and Player Search Screen

## Objetivo

Permitir busca local e global de pessoas e atletas, incluindo a entrada para solicitacao manual de reivindicacao de historico dentro de um time.

## Entrada

A tela e aberta pelo item `Buscar` da barra inferior nas telas de time.

No estado implementado em 2026-07-29:

- `TeamProfileScreen` abre `PersonPlayerSearchScreen`;
- `TeamRosterScreen` tambem abre `PersonPlayerSearchScreen`;
- a antiga ligacao temporaria para `IconPreviewScreen` deixa de ser o destino principal do botao `Buscar`.

## Comportamento

- A busca so executa quando existe texto digitado.
- O minimo inicial e 2 caracteres.
- O termo e normalizado para busca por `persons.search_name`.
- Resultados sao separados em:
  - `Neste time`: pessoas que ja possuem `team_members` ativo no time atual;
  - `Outras pessoas`: pessoas globais encontradas fora do time atual.

## Dados exibidos

Cada resultado mostra:

- avatar da pessoa, com fallback visual;
- nome principal;
- nome completo, quando diferente do nome principal;
- se e atleta ou apenas pessoa;
- se possui usuario vinculado ou se e operacional;
- se ja faz parte do time atual.

## Reivindicacao de historico

Estado implementado em 2026-07-29:

- resultados em `Neste time` que representam pessoas operacionais sem usuario vinculado exibem o botao `Solicitar historico`;
- o botao chama `create_person_claim_request`;
- quando a origem tambem possui atleta ativo no time, o front envia `teamPlayerId` como `p_source_team_player_id`;
- a UI mostra feedback de envio para diretoria ou presidencia conforme o retorno de roteamento da RPC;
- duplicidade de solicitacao pendente, tentativa de claim do proprio perfil e ausencia de aprovador recebem mensagens especificas.

## Implementacao atual

Arquivos:

- `apps/mobile/src/features/people/screens/PersonPlayerSearchScreen.tsx`
- `apps/mobile/src/features/people/services/personPlayerSearchService.ts`
- `apps/mobile/src/features/notifications/screens/NotificationsScreen.tsx`
- `apps/mobile/src/features/notifications/services/notificationsService.ts`
- `apps/mobile/src/features/notifications/components/NotificationCard.tsx`

Leituras usadas:

- `persons`
- `players`
- `users`
- `media_assets`
- `team_members`
- `team_players`

## Limites atuais

- A busca global usa leituras autenticadas existentes. Se a exposicao global precisar ser mais restrita, evoluir para RPC dedicada com criterios de privacidade.
- A busca global ainda nao e usada para solicitar historico; o fluxo atual exige escolher uma pessoa operacional dentro do time.
- A UI de claim ainda nao possui uma area "Minhas solicitacoes" para cancelamento pelo solicitante.
