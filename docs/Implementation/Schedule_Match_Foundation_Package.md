---
title: Schedule + Match Foundation Package
status: Applied
version: 1.1.0
owner: Product Architecture
last_update: 2026-08-01
related_documents:
  - ../Product/Product_Roadmap.md
  - ../API/Scheduled_Matches_API.md
  - ../API/Matches_API.md
  - ./Database/Table_Spec_scheduled_matches.md
  - ./Database/Table_Spec_match_attendance_responses.md
  - ./Database/Table_Spec_matches.md
  - ./Services/Scheduled_Match_Service.md
  - ./Services/Match_Service.md
  - ../../supabase/migrations/20260801190000_create_schedule_match_foundation.sql
---

# Schedule + Match Foundation Package

## Objetivo

Preparar o primeiro pacote tecnico do bloco agenda + partida operacional, com modelo completo de vinculo entre `scheduled_matches` e `matches`.

Este pacote substitui a ideia de iniciar por uma partida rapida isolada. A arquitetura passa a tratar:

- `scheduled_matches` como agenda oficial do time;
- `match_attendance_responses` como presenca declarada;
- `matches` como partida operacional;
- `matches.scheduled_match_id` como ponte explicita entre agenda e operacao;
- `local_opponents` como memoria privada de adversarios por time.

## Migration local de referencia

```text
supabase/migrations/20260801190000_create_schedule_match_foundation.sql
```

Status: aplicada remotamente via Supabase MCP em 2026-08-01.

Observacao importante: o arquivo local permanece como pacote unico de referencia, mas a aplicacao remota foi dividida em cinco migrations MCP menores para evitar truncamento/limite de payload. Nao usar `supabase db push` sem reconciliar antes o historico remoto/local.

Migrations remotas registradas:

- `20260801185825` - `create_schedule_match_foundation_schema`
- `20260801185840` - `create_schedule_match_foundation_policies`
- `20260801185916` - `create_schedule_match_foundation_schedule_rpcs`
- `20260801190006` - `create_schedule_match_foundation_management_rpcs`
- `20260801190043` - `create_schedule_match_foundation_match_rpcs`

## Escopo de banco

### Enums novos

- `scheduled_match_origin_type`
- `scheduled_match_opponent_type`
- `scheduled_match_type`
- `scheduled_match_age_category`
- `scheduled_match_status`
- `attendance_response_status`
- `match_status`
- `match_operation_phase`
- `match_analysis_status`
- `match_opponent_type`
- `match_frame_type`

### Tabelas novas

- `local_opponents`
- `scheduled_matches`
- `match_attendance_responses`
- `matches`

### Vínculos principais

- `scheduled_matches.team_id -> teams.id`
- `scheduled_matches.local_opponent_id -> local_opponents.id`
- `scheduled_matches.opponent_team_id -> teams.id`
- `scheduled_matches.venue_id -> venues.id`
- `match_attendance_responses.scheduled_match_id -> scheduled_matches.id`
- `match_attendance_responses.team_member_id -> team_members.id`
- `matches.scheduled_match_id -> scheduled_matches.id`
- `matches.local_opponent_id -> local_opponents.id`
- `matches.opponent_team_id -> teams.id`
- `matches.venue_id -> venues.id`

## RPCs aplicadas

### Agenda

- `create_scheduled_match(uuid, jsonb)`
- `get_team_scheduled_matches(uuid, boolean)`
- `update_scheduled_match(uuid, jsonb)`
- `cancel_scheduled_match(uuid, text)`
- `release_scheduled_match(uuid, jsonb)`

### Presenca

- `respond_scheduled_match_attendance(uuid, jsonb)`
- `respond_scheduled_match_attendance_on_behalf(uuid, uuid, jsonb)`

### Ponte agenda -> partida

- `create_match_from_scheduled_match(uuid, jsonb)`

### Partida direta / fluxo inverso

- `create_direct_match(uuid, jsonb)`
- `cancel_match(uuid, text)`
- `finish_match(uuid)`

### Helpers

- `get_default_starters_count(sport_modality)`
- `normalize_match_frame_type(text, integer)`
- `resolve_schedule_opponent(uuid, jsonb)`

`resolve_schedule_opponent` fica sem `EXECUTE` para roles da app; e helper interno chamado por RPCs `SECURITY DEFINER`.

## Regras implementadas no pacote

- Apenas usuarios autenticados podem chamar as RPCs publicas.
- Acoes de gestao exigem `is_team_manager(team_id)`.
- Leitura de agenda, adversarios locais, partidas e presenca exige `is_team_member(team_id)`.
- Admin global continua coberto por `is_team_manager`/`is_team_member`.
- Agendamento normal nasce com `origin_type = PLANNED`.
- Partida direta pode derivar agenda com `origin_type = DERIVED_FROM_MATCH`.
- `scheduled_matches.match_frame_count` aceita `1` ou `2`.
- `matches.frame_type` aceita:
  - `UNIQUE_FRAME`
  - `SECOND_FRAME`
  - `FIRST_FRAME`
- Compromisso de um quadro aceita apenas `UNIQUE_FRAME`.
- Compromisso de dois quadros aceita `SECOND_FRAME` ou `FIRST_FRAME`.
- `starters_count` nasce da modalidade quando nao informado:
  - `FUTSAL = 5`
  - `SOCIETY = 6`
  - `FIELD = 11`
- Ajuste de `scheduled_matches.starters_count` propaga para `matches` vinculadas ainda em `DRAFT`.
- `match_attendance_responses` e unica por `scheduled_match_id + team_member_id`.
- Auto-resposta nao aceita `PENDING` nem `CONFIRMED_NO_SHOW`.
- Resposta em nome de outro integrante exige gestor.
- Cancelamento preserva historico.
- Finalizacao simples da partida muda `matches.status` para `COMPLETED` e deixa `analysis_status = NOT_STARTED`.

## Fora deste pacote

Este pacote nao implementa ainda:

- `match_players`;
- `match_players_positions`;
- `match_staff`;
- `match_goals`;
- `match_events`;
- `match_substitutions`;
- `match_operator_assignments`;
- operacao ao vivo;
- gol rapido;
- scout parcial;
- card compartilhavel.

Esses itens devem entrar em pacotes seguintes sobre a base agenda + partida ja vinculada.

## Validacao executada

- Supabase MCP respondeu `current_database = postgres` e `current_user = postgres`.
- Consulta remota confirmou as tabelas `local_opponents`, `scheduled_matches`, `match_attendance_responses` e `matches`.
- Consulta remota confirmou os 11 enums novos do pacote.
- Consulta remota confirmou RLS ativo e policies criadas:
  - `local_opponents`: 2 policies;
  - `scheduled_matches`: 2 policies;
  - `match_attendance_responses`: 3 policies;
  - `matches`: 2 policies.
- Consulta remota confirmou grants das RPCs publicas: `authenticated` com `EXECUTE`, `anon` e `public` sem `EXECUTE`.
- Consulta remota confirmou `resolve_schedule_opponent` sem `EXECUTE` para `authenticated`, `anon` e `public`.
- Consulta remota confirmou `search_path = public, pg_temp` nas RPCs aplicadas.
- `npm.cmd run typecheck` em `apps/mobile` passou apos a aplicacao.
- `supabase db lint --local` nao executou porque nao ha banco local ativo em `127.0.0.1:54322`.

## Aplicacao remota

Aplicado via Supabase MCP `apply_migration`, em cinco partes controladas:

1. schema;
2. policies;
3. RPCs de agenda;
4. RPCs de gestao/presenca;
5. RPCs de criacao/cancelamento/finalizacao de partida.

Nao houve uso de `supabase db push`.
Nao houve uso de `supabase migration repair`.

Nao rodar `supabase db push`.
Nao rodar `supabase migration repair` sem plano explicito.
