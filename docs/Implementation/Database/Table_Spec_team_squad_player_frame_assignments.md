---
title: Table Spec team_squad_player_frame_assignments
status: Draft
version: 0.2.0
owner: Product Architecture
last_update: 2026-07-29
related_documents:
  - Table_Spec_team_squad_players.md
  - Table_Spec_team_player_frame_defaults.md
---

# Table Spec team_squad_player_frame_assignments

## Objetivo

Documentar a camada granular que define em quais quadros um atleta participa dentro de uma categoria operacional do time.

## Regra

`team_squad_players` diz que o atleta participa de uma categoria operacional, como Futsal Adulto Masculino.

`team_squad_player_frame_assignments` detalha em qual quadro dessa categoria ele atua:

- `FIRST_FRAME`
- `SECOND_FRAME`

`team_squad_player_frame_positions` detalha as posicoes do atleta em cada quadro. Isso permite que a mesma pessoa jogue em uma posicao no 1o quadro e em outra posicao no 2o quadro.

## Tabelas

### team_squad_player_frame_assignments

Campos principais:

- `team_squad_id`
- `team_player_id`
- `frame_type`
- `default_jersey_number`
- `status`
- `joined_at`
- `left_at`
- `created_by_user_id`

Existe apenas um vinculo ativo por `team_squad_id + team_player_id + frame_type`.

`default_jersey_number` guarda a camisa padrao do atleta naquele quadro especifico. Isso permite que um jogador use uma camisa no 1o quadro e outra no 2o quadro da mesma categoria.

Tambem existe unicidade ativa por `team_squad_id + frame_type + default_jersey_number`, ignorando valores nulos. Isso impede dois atletas ativos com a mesma camisa no mesmo recorte de modalidade/categoria/genero/quadro.

### team_squad_player_frame_positions

Campos principais:

- `team_squad_player_frame_assignment_id`
- `modality_position_id`

A posicao precisa pertencer a mesma modalidade da categoria operacional.

## Persistencia

A RPC `save_team_roster_member_config(uuid, jsonb)` aceita:

- `player_frame_assignments`: estado autoritativo para os quadros do atleta; os vinculos ativos anteriores sao inativados e os vinculos enviados sao gravados novamente.
- `jersey_numbers_by_squad_frame`: mapa `{ [team_squad_id]: { [frame_type]: numero | null } }` para atualizar `team_squad_player_frame_assignments.default_jersey_number`.

A RPC `create_team_roster_quick_person(uuid, jsonb)` tambem aceita `sport_contexts[].default_jersey_number`. O valor e gravado no quadro selecionado em `sport_contexts[].default_frame_type`.

A RPC `approve_team_join_request(uuid, approved_membership_mode, jsonb)` tambem aceita `sport_contexts[].default_jersey_number`. O valor e gravado no `team_squad_id` e quadro selecionados durante o aceite da solicitacao.

## Leitura no roster

`fetchTeamRoster` deve expor:

- `playerFrameContextsBySquadId`: posicoes do atleta por `team_squad_id + frame_type`;
- `jerseyNumbersBySquadFrame`: numero de camisa por `team_squad_id + frame_type`.

A tela de elenco deve renderizar o atleta em todos os quadros ativos em que existir assignment, nao apenas no primeiro quadro encontrado.

As badges de posicao devem respeitar o contexto do quadro. Um atleta que joga como fixo no 1o quadro e goleiro no 2o quadro deve mostrar apenas as posicoes daquele quadro em cada lista.

## Compatibilidade

`team_player_frame_defaults` continua existindo como referencia logistica por modalidade. Para configuracao precisa por categoria e quadro, usar `team_squad_player_frame_assignments` e `team_squad_player_frame_positions`.
