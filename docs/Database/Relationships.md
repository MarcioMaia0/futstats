---
title: Database Relationships
status: Draft
version: 0.7.0
owner: Product Architecture
last_update: 2026-07-29
related_documents: []
---

# Database Relationships

## Objetivo

Descrever os relacionamentos principais do banco.

## Identity

```text
auth.users 1 --- 1 public.users
persons 1 --- 0..1 public.users
persons 1 --- 0..1 players
persons 1 --- N person_social_connections
persons 1 --- N person_claim_requests source_person_id
persons 1 --- N person_claim_requests requester_person_id
persons 1 --- N person_claim_merges source_person_id
persons 1 --- N person_claim_merges target_person_id
public.users 1 --- N user_team_roles
teams 1 --- N user_team_roles
teams 1 --- N team_members
persons 1 --- N team_members
public.users 1 --- 1 user_preferences
```

`persons` representa a identidade canonica da pessoa. Ela pode existir sem usuario autenticado. Integrantes operacionais sem `public.users` vinculado podem ter nome, apelido e avatar editados pelo gestor do time via fluxo de configuracao de integrante.

## Teams and Players

```text
teams 1 --- N team_members
team_members 1 --- 0..N team_players
players 1 --- N team_players
team_players 1 --- N team_player_frame_defaults
teams 1 --- N team_squads
team_squads 1 --- N team_squad_players
team_players 1 --- N team_squad_players
team_squads 1 --- N team_squad_player_frame_assignments
team_players 1 --- N team_squad_player_frame_assignments
team_squad_player_frame_assignments 1 --- N team_squad_player_frame_positions
modality_positions 1 --- N team_squad_player_frame_positions
team_squads 1 --- N team_squad_staff_assignments
team_members 1 --- N team_squad_staff_assignments
team_squads 1 --- N team_squad_staff_frame_assignments
team_members 1 --- N team_squad_staff_frame_assignments
teams 1 --- N team_staff_defaults
persons 1 --- N team_staff_defaults
players 1 --- N player_match_statistics
players 1 --- 1 player_profile_summary
players 1 --- 1 player_statistics_summary
players 1 --- N player_statistics_by_modality
players 1 --- N player_statistics_by_team_modality
players 1 --- N player_timeline_items
players 1 --- N player_gallery_items
players 1 --- N player_performance_series
players 1 --- N player_style_inference
```

Um jogador pode atuar por varios times. Um time pode ter varios jogadores.

`team_squad_player_frame_assignments` e a fonte de verdade para presenca do atleta em cada quadro de uma modalidade/categoria/genero. A camisa do atleta tambem e contextual ao quadro.

`team_squad_player_frame_positions` guarda as posicoes por quadro. A UI do elenco deve renderizar as posicoes filtradas pelo quadro ativo, sem misturar posicoes de outros quadros.

`team_squad_staff_frame_assignments` detalha funcoes da comissao por quadro, incluindo `HEAD_COACH`. O tecnico pode ser listado visualmente no final do quadro correspondente, mas a fonte de verdade continua sendo essa tabela.

## Operational Claims

```text
teams 1 --- N person_claim_requests
public.users 1 --- N person_claim_requests requester_user_id
persons 1 --- N person_claim_requests requester_person_id
persons 1 --- N person_claim_requests source_person_id
players 1 --- N person_claim_requests source_player_id
team_members 1 --- N person_claim_requests source_team_member_id
team_players 1 --- N person_claim_requests source_team_player_id
person_claim_requests 1 --- N person_claim_request_notifications
notifications 1 --- 0..1 person_claim_request_notifications
person_claim_requests 1 --- 0..1 person_claim_merges
person_claim_merges 1 --- N person_claim_merge_items
```

`person_claim_requests` nao executa merge por si so. Ela registra a solicitacao, o solicitante, a origem operacional e os snapshots de conferencia.

`person_claim_merges` registra a consolidacao aplicada. `person_claim_merge_items` guarda a trilha de alteracoes para auditoria e rollback administrativo.

`persons`, `players` e `team_members` possuem `merge_status`, `merged_into_*` e `merged_at` para inutilizar origens operacionais sem apagar historico.

## Scheduled Matches

```text
teams 1 --- N scheduled_matches
scheduled_matches 1 --- N match_attendance_responses
team_members 1 --- N match_attendance_responses
```

## Matches

```text
teams 1 --- N matches
scheduled_matches 1 --- 0..N matches
matches 1 --- N match_players
players 1 --- N match_players
matches 1 --- N match_players_positions
match_players 1 --- N match_players_positions
matches 1 --- N match_staff
persons 1 --- N match_staff
matches 1 --- N match_operator_assignments
public.users 1 --- N match_operator_assignments
matches 1 --- N match_events
match_players 1 --- N match_events
match_opponent_players 1 --- N match_events
matches 1 --- N match_substitutions
match_players 1 --- N match_substitutions
match_opponent_players 1 --- N match_substitutions
matches 1 --- N match_goals
match_players 1 --- N match_goals
matches 1 --- N match_ratings
match_players 1 --- N match_ratings
matches 1 --- N match_cards
teams 1 --- N match_cards
players 1 --- N match_cards
```

## Opponents and Venues

```text
teams 1 --- N local_opponents
local_opponents 1 --- N local_opponent_players
local_opponents 1 --- N scheduled_matches
local_opponents 1 --- N matches
matches 1 --- N match_opponent_players
local_opponent_players 1 --- N match_opponent_players
venues 1 --- N scheduled_matches
venues 1 --- N matches
```

Adversarios locais sao privados por time e alimentam tanto agenda quanto operacao da partida.

## Referees

```text
persons 1 --- N referees
public.users 1 --- 0..1 referees
matches 1 --- N match_referees
referees 1 --- N match_referees
persons 1 --- N match_referees
match_referees 1 --- N referee_reviews
referees 1 --- N referee_reviews
public.users 1 --- N referee_reviews
```

## Social

```text
public.users 1 --- N posts
posts 1 --- N comments
posts 1 --- N reactions
public.users 1 --- N follows
media_assets 1 --- N posts
media_assets 1 --- N match_cards
```

## Experience

```text
themes 1 --- N user_preferences
teams 1 --- N team_social_connections
```

## Regra historica

Relacionamentos ligados a partidas nao devem ser apagados fisicamente sem necessidade. A integridade historica e prioritaria.
