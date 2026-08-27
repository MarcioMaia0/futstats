---
title: Screen: Notifications
status: Review
version: 0.2.0
owner: Product Architecture
last_update: 2026-07-28
related_documents:
  - ../../API/Teams_API.md
  - ../../Implementation/Database/Table_Spec_notifications.md
  - ../../Implementation/Database/Table_Spec_team_join_requests.md
  - ../../Implementation/Database/Table_Spec_team_squad_staff_assignments.md
  - ../../Implementation/Database/Table_Spec_team_squad_staff_frame_assignments.md
  - Team_Roster.md
---

# Screen: Notifications

## Objetivo

Exibir notificacoes operacionais e permitir que a gestao responda solicitacoes de entrada no time.

Componente atual: `NotificationsScreen`.

## Estado implementado

- A tela exibe solicitacoes de entrada no time.
- O card de notificacao usa `PersonAvatarSummary` para avatar, nome e texto auxiliar.
- O modal de solicitacao tem rolagem interna para funcionar em aparelhos na horizontal.
- A aprovacao permite marcar papeis:
  - atleta;
  - comissao;
  - diretoria;
  - presidencia.
- Quando `Atleta` e selecionado, a UI exibe somente modalidades/categorias compativeis com o genero da pessoa solicitante.
- Quando `Comissao` e selecionado, a UI permite escolher categorias e configurar `Tecnico` por quadro.
- Tecnico e persistido como `team_squad_staff_frame_assignments.staff_function = HEAD_COACH`.
- A UI usa a mesma logica visual de modalidade, categoria e quadro usada no roster/configuracao.
- Apos aprovar ou dispensar uma solicitacao, a lista deve atualizar o estado local do card sem exigir recarregamento da tela.

## Regras

- O modal nunca deve ficar maior que a tela sem opcao de rolagem.
- So modalidades e categorias configuradas no time devem aparecer.
- Se a modalidade tiver apenas um quadro configurado, a UI pode simplificar a selecao.
- Aprovar deve persistir papeis e, quando houver atleta, configurar o vinculo esportivo necessario para a tela de elenco.
- Aprovar como comissao sem atleta nao deve exigir selecao esportiva de jogador.
- Dispensar deve encerrar a pendencia sem criar vinculo.
- Quando a solicitacao nao estiver mais pendente, o card nao deve manter indicador visual de pendencia.
- A fonte de verdade para pendencia do card e a fila de solicitacoes pendentes retornada pelo backend, nao apenas o status de leitura da notificacao.

## Estado validado em 2026-07-28

- O modal de aceite de solicitacao coleta numero de camisa quando a pessoa for aprovada como atleta.
- O valor informado e enviado no `sport_contexts[].default_jersey_number`.
- A RPC `approve_team_join_request(uuid, approved_membership_mode, jsonb)` grava o valor em `team_squad_player_frame_assignments.default_jersey_number` no quadro selecionado.
