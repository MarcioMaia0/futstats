---
title: Handoff Guide
status: Approved
version: 1.10.0
owner: Product Architecture
last_update: 2026-07-21
related_documents:
  - ../Documentation_Index.md
  - ./Current_Project_Status.md
  - ./Source_of_Truth_Map.md
  - ../Architecture/Architecture_Principles.md
  - ../Database/Tables.md
  - ../Database/Relationships.md
  - ../Database/Entity_Relationships.md
---

# Handoff Guide

## Atualizacao de estado em 2026-07-21

Esta task deve ser retomada em uma nova sessao depois de reiniciar o Codex Desktop, porque o MCP do Supabase nao ficou disponivel nesta sessao apesar da configuracao estar correta.

### Estado real do Supabase MCP

- Projeto local: `D:\xampp\htdocs\futstats-app`.
- Projeto Supabase: `futstats-app`, ref `vjivzajsnbhunnbacrgh`.
- URL esperada: `https://mcp.supabase.com/mcp?project_ref=vjivzajsnbhunnbacrgh`.
- Config local validada em `.codex/config.toml`.
- Config global validada em `C:\Users\Marcio\.codex\config.toml`.
- Ambas as configs devem manter:

```toml
[mcp_servers.supabase]
url = "https://mcp.supabase.com/mcp?project_ref=vjivzajsnbhunnbacrgh"
auth = "oauth"
required = false
enabled = true
startup_timeout_sec = 20
tool_timeout_sec = 120
default_tools_approval_mode = "approve"
```

- `service_tier` global foi validado como `fast`.
- Plugin pessoal `supabase-mcp@personal` foi desabilitado para evitar conflito com a entrada MCP manual.
- O endpoint remoto do Supabase respondeu corretamente com metadata OAuth, entao o problema nao parecia ser o servidor Supabase.
- O Codex CLI foi atualizado para `codex-cli 0.145.0`.
- Mesmo assim, nesta sessao, `codex mcp list --json` continuou retornando `auth_status: "unsupported"` para `supabase`.
- `codex mcp login supabase` continuou falhando com `Error: No authorization support detected`, sem abrir o navegador.
- As ferramentas MCP do Supabase voltaram a ficar chamaveis nesta task depois da retomada: `execute_sql`, `apply_migration` e `get_advisors`.
- A consulta nao destrutiva `select current_database() as database_name, current_user as current_user;` retornou `postgres`/`postgres`, confirmando acesso real.

Observacao Windows: depois da instalacao via npm, o PowerShell pode bloquear `codex.ps1` por Execution Policy. Para validar o CLI sem alterar policy, usar:

```powershell
& "$env:APPDATA\npm\codex.cmd" --version
& "$env:APPDATA\npm\codex.cmd" mcp list --json
& "$env:APPDATA\npm\codex.cmd" mcp get supabase --json
& "$env:APPDATA\npm\codex.cmd" mcp login supabase
```

### Proximo inicio de task

1. Fechar completamente o Codex Desktop e abrir novamente.
2. Abrir uma nova task no projeto `D:\xampp\htdocs\futstats-app`.
3. Validar:

```powershell
& "$env:APPDATA\npm\codex.cmd" --version
& "$env:APPDATA\npm\codex.cmd" mcp list --json
& "$env:APPDATA\npm\codex.cmd" mcp get supabase --json
```

4. Se o Supabase aparecer com OAuth, rodar:

```powershell
& "$env:APPDATA\npm\codex.cmd" mcp login supabase
```

5. Depois confirmar se as ferramentas MCP aparecem na task: `execute_sql`, `apply_migration`, `get_advisors`, `list_projects`.
6. Se estiverem disponiveis, fazer apenas uma consulta SQL nao destrutiva antes de qualquer migration:

```sql
select current_database() as database_name, current_user as current_user;
```

7. Nao aplicar migrations nem alterar dados sem confirmacao explicita.

### Ponto em que paramos no desenvolvimento

A mudanca estrutural em andamento e a separacao definitiva entre pessoa, atleta e vinculos por squad/categoria/genero.

Decisao de dominio ja tomada:

- `persons.gender` deve ser o genero da pessoa.
- Atleta nao pode ser vinculado a squad de genero diferente.
- `team_squad_players` deve aceitar apenas squads `MALE` ou `FEMALE` para atletas, e o genero da pessoa precisa bater com o genero da squad.
- `MIXED`, `NOT_APPLICABLE` e `NON_BINARY` nao devem ser aceitos em `team_squad_players`.
- Presidencia, diretoria e comissao podem atuar em squads/categorias/generos sem depender do genero da pessoa.
- Para vinculos de staff por squad, usar uma tabela propria, nao reaproveitar `team_squad_players`.

Arquivos ja preparados para essa etapa:

- `supabase/migrations/20260721143000_add_person_gender_and_squad_staff_assignments.sql`
- `docs/Implementation/Database/Table_Spec_persons.md`
- `docs/Implementation/Database/Table_Spec_team_squad_players.md`
- `docs/Implementation/Database/Table_Spec_team_squad_staff_assignments.md`
- `docs/Implementation/Database/Table_Spec_team_members.md`
- `docs/Implementation/Database/Table_Spec_user_team_roles.md`
- `docs/Implementation/Database/Table_Spec_team_squads.md`
- `docs/API/Teams_API.md`
- `docs/Domain/Teams.md`
- `docs/Domain/Players.md`
- `docs/MANIFEST.md`

Status importante: a migration `20260721143000_add_person_gender_and_squad_staff_assignments.sql` foi aplicada no banco via Supabase MCP em 2026-07-21, com nome remoto `add_person_gender_and_squad_staff_assignments`.

Validacoes realizadas apos aplicar:

1. `list_migrations` confirmou `add_person_gender_and_squad_staff_assignments` no historico remoto.
2. `persons.gender` foi criado com tipo `person_gender`.
3. `team_squad_staff_assignments` foi criada.
4. Triggers `trg_team_squad_players_same_team`, `trg_team_squad_staff_assignments_same_team` e `trg_team_squad_staff_assignments_touch_updated_at` foram encontrados.
5. Advisors pos-DDL rodaram para seguranca e performance.

Hardening aplicado em seguida: a migration `20260721173500_harden_team_squad_trigger_function_grants.sql` removeu `EXECUTE` de `public`, `anon` e `authenticated` nas funcoes trigger-only `public.ensure_team_squad_player_same_team()` e `public.ensure_team_squad_staff_assignment_same_team()`. A validacao confirmou `anon_can_execute = false`, `authenticated_can_execute = false` e `public_can_execute = false` para ambas, sem alterar os triggers.

## AtualizaÃ§Ã£o de estado em 2026-07-20

O estado atual consolidado está em `Current_Project_Status.md` e deve ser a primeira referência para retomar o desenvolvimento.

Resumo operacional:

- app mobile em `apps/mobile`, com React Native + Expo + Supabase remoto;
- projeto Supabase remoto em uso: `vjivzajsnbhunnbacrgh`;
- MCP do Supabase jÃ¡ foi usado para aplicar e verificar migrations recentes;
- autenticaÃ§Ã£o por e-mail/senha, Google OAuth e login por identificador estÃ£o implementados;
- criaÃ§Ã£o de conta normaliza telefone com DDD quando informado;
- avatar do provider social Ã© copiado para o bucket `user-avatars` e exibido no app com fallback;
- Create Team Wizard cria time e pode ser aberto por `?wizardteam=true`;
- Team Settings hidrata e salva dados reais, incluindo modalidades, mÃºltiplas quadras e quantidade padrÃ£o de quadros por modalidade;
- Team Roster lÃª elenco do banco, filtra por modalidades configuradas e agrupa jogadores por quadro;
- notificaÃ§Ãµes de solicitaÃ§Ã£o de entrada permitem aprovar papÃ©is e configurar modalidade/quadro quando o solicitante vira jogador;
- prÃ³xima prioridade: tela de visualizaÃ§Ã£o/configuraÃ§Ã£o de integrantes do time com permissÃµes por papel.

## Estado atual para continuação

Consulte `Current_Project_Status.md` para o estado consolidado do projeto em 2026-07-20. O próximo passo recomendado é construir a tela de visualização/configuração de integrantes do time e depois retornar ao fechamento da fase 6.

## Objetivo

Orientar qualquer pessoa ou IA que esteja entrando no projeto FUTSTATS pela primeira vez, reduzindo interpretaÃ§Ã£o errada sobre fonte de verdade, fluxo de leitura e contrato tÃ©cnico vigente.

## Leitura obrigatÃ³ria

1. `README.md`
2. `Documentation_Index.md`
3. `Release_1_0/Source_of_Truth_Map.md`
4. `Architecture/Architecture_Principles.md`
5. `Product/Product_Overview.md`
6. `Product/Product_Vision.md`
7. `Product/Product_Principles.md`
8. `Domain/README.md`
9. `Database/Tables.md`
10. `Database/Relationships.md`
11. `Database/Entity_Relationships.md`
12. `Implementation/Backlog/Product_Backlog.md`
13. `Release_1_0/FINAL_README.md`

## Leitura contextual complementar

Ler quando o assunto exigir contexto de origem, recorte inicial, ideia futura ou decisÃ£o histÃ³rica:

1. `Product/Launch_Scope_Snapshot.md`
2. `Implementation/Data_Model/Launch_Snapshot_Data_Model.md`
3. `Future_Ideas/*.md`
4. documentos histÃ³ricos de recorte inicial que ainda guardem contratos ou fluxos nÃ£o migrados

## O que entender antes de codar

- O pÃºblico casual Ã© prioridade de adoÃ§Ã£o; o analÃ­tico Ã© prioridade de profundidade e retenÃ§Ã£o.
- Social nÃ£o Ã© extra; Ã© porta de entrada. Scout avanÃ§ado nÃ£o pode bloquear uso simples.
- CÃ³digo, banco, APIs e enums usam inglÃªs; a UI pode usar Technical, VÃ¡rzea ou Resenha.
- Dados canÃ´nicos nÃ£o dependem de texto de interface; a linguagem Ã© resolvida por camada de i18n.
- Nem todo documento histÃ³rico de recorte inicial Ã© descartÃ¡vel. Alguns ainda preservam detalhes Ãºnicos e devem ser tratados como material histÃ³rico Ãºtil atÃ© migraÃ§Ã£o completa.
- Documento com origem em MVP nÃ£o deve ser removido sÃ³ pelo rÃ³tulo. Se ele ainda for a Ãºnica fonte de uma regra, precisa ser preservado atÃ© a migraÃ§Ã£o do conteÃºdo.

## Fonte da verdade

- **GovernanÃ§a documental**: `Documentation_Index.md`.
- **Mapa de fontes por assunto**: `Release_1_0/Source_of_Truth_Map.md`.
- **Arquitetura e princÃ­pios estruturais**: `Architecture/Architecture_Principles.md`.
- **Banco em alto nÃ­vel**: `Database/Tables.md`, `Database/Relationships.md` e `Database/Entity_Relationships.md`.
- **Banco em detalhe**: `Implementation/Database/Table_Spec_*.md`.
- **APIs por domÃ­nio**: `API/*.md`.
- **Detalhamento tÃ©cnico de endpoint**: `Implementation/API/Endpoint_Detail_*.md`.
- **ServiÃ§os de aplicaÃ§Ã£o**: `Implementation/Services/*.md`.
- **Telas e UX**: `Frontend/Screens/*.md`.
- **ReutilizaÃ§Ã£o de componentes e blocos de interface**: `Frontend/Reusable_Building_Blocks.md`.
- **Layout do Stitch para React Native**: `Frontend/Stitch_Conversion_Guide.md`.
- **DecisÃµes arquiteturais**: `ADR/`.
- **Ideias futuras ainda nÃ£o fechadas**: `Future_Ideas/*.md`.

## Regras rÃ¡pidas para nÃ£o errar

- `Database/Tables.md` e arquivos correlatos mostram mapa, nÃ£o substituem `Table_Spec_*`.
- Se houver conflito entre mapa de banco e especificaÃ§Ã£o detalhada, prevalece `Implementation/Database/Table_Spec_*.md`.
- Tela nÃ£o substitui API. API nÃ£o substitui tabela. Cada camada define seu prÃ³prio contrato.
- `Future_Ideas/` nÃ£o define regra vigente; serve para direÃ§Ã£o futura ainda nÃ£o fechada.
- Documento histÃ³rico sÃ³ pode ser removido quando o conteÃºdo Ãºnico jÃ¡ estiver absorvido por fonte canÃ´nica melhor organizada.

## DecisÃµes-chave

- **ADR 010**: entrada casual-first para o primeiro valor percebido.
- **ADR 011**: multi-modalidade (`FUTSAL`, `SOCIETY`, `FIELD`).
- **ADR 012**: identidade no Supabase Auth. `auth.users` Ã© a conta e `public.users` referencia 1:1.
- **Stack**: React Native + Supabase.
- **Primeiro acesso autenticado**: depois do perfil mÃ­nimo, a pessoa escolhe entre criar time, entrar em um time ou explorar primeiro.
- **Pessoas**: `persons` Ã© a identidade canÃ´nica. `users` Ã© a presenÃ§a autenticada no app. `players` Ã© a identidade esportiva opcional.
- **Time**: pertencimento canÃ´nico fica em `team_members`; vÃ­nculo esportivo oficial fica em `team_players`; papÃ©is de gestÃ£o ficam em `user_team_roles`.
- **Agenda x partida**: `scheduled_matches` representa planejamento e confirmaÃ§Ã£o operacional; `matches` representa a execuÃ§Ã£o real por quadro.
- **Interesse implÃ­cito**: buscas e navegaÃ§Ã£o podem gerar sinais leves para sugestÃ£o de times e personalizaÃ§Ã£o futura da Home.

## Como usar a documentaÃ§Ã£o

Para implementar ou revisar um mÃ³dulo:

1. ler o domÃ­nio correspondente;
2. localizar a fonte canÃ´nica do assunto em `Source_of_Truth_Map.md`;
3. ler o mapa de banco em alto nÃ­vel, quando existir impacto estrutural;
4. ler a `Table_Spec_*` correspondente para contrato real de persistÃªncia;
5. ler a especificaÃ§Ã£o de API;
6. ler a especificaÃ§Ã£o de UX e frontend;
7. ler serviÃ§os, endpoints detalhados, testes de aceite e ADRs relacionados;
8. consultar material histÃ³rico apenas quando a fonte canÃ´nica atual nÃ£o cobrir toda a decisÃ£o.

## Atalho prÃ¡tico por tipo de mudanÃ§a

### Se a mudanÃ§a envolver banco

1. `Database/Tables.md`
2. `Database/Relationships.md`
3. `Database/Entity_Relationships.md`
4. `Implementation/Database/Table_Spec_*.md` da tabela afetada

### Se a mudanÃ§a envolver fluxo de tela

1. `Frontend/Screens/*.md`
2. `API/*.md`
3. `Implementation/Database/Table_Spec_*.md`
4. `Frontend/Reusable_Building_Blocks.md`

### Se a mudanÃ§a envolver regra de negÃ³cio

1. `Domain/*.md`
2. `API/*.md`
3. `Implementation/Services/*.md`
4. `ADR/` quando houver decisÃ£o arquitetural associada

## Atualizacao incremental em 2026-07-21

Primeiro passo retomado, um por vez: a criacao rapida de pessoa/jogador no elenco foi atualizada para coletar e persistir `persons.gender`.

Arquivos alterados nesta etapa:

- `apps/mobile/src/config/personGender.ts`
- `apps/mobile/src/components/person/QuickPersonFlow.tsx`
- `apps/mobile/src/features/teams/services/teamRosterService.ts`
- `apps/mobile/src/features/teams/screens/TeamRosterScreen.tsx`
- `supabase/migrations/20260721181500_add_gender_to_quick_roster_person_rpc.sql`
- `supabase/migrations/20260721182500_harden_quick_roster_person_rpc_grants.sql`
- `supabase/migrations/20260721183500_require_gender_for_quick_roster_players.sql`

Status desta etapa:

1. `QuickPersonFlow` agora tem campo de genero da pessoa.
2. `createQuickTeamRosterPerson` envia `gender` no payload da RPC.
3. A RPC `create_team_roster_quick_person` grava `persons.gender`.
4. Quando `add_as_player = true`, o front e a RPC exigem `MALE` ou `FEMALE`; `NULL`, `NON_BINARY` e `NOT_INFORMED` nao criam jogador.
5. Grants da RPC foram endurecidos: `public` e `anon` sem `EXECUTE`, `authenticated` com `EXECUTE`.
6. Validacoes realizadas: `npm run typecheck` passou; consulta no Supabase confirmou regra no corpo da funcao e grants finais.

Proximo passo recomendado neste bloco: aplicar a mesma logica de genero no wizard de aceitar solicitacao de entrada no time, para que o aprovador consiga definir o genero da pessoa quando ela for aprovada como jogador.

Segundo passo concluido: o wizard de aceitar solicitacao de entrada no time tambem coleta genero quando a pessoa for aprovada como jogador.

Arquivos alterados nesta etapa:

- `apps/mobile/src/features/notifications/screens/NotificationsScreen.tsx`
- `apps/mobile/src/features/notifications/services/notificationsService.ts`
- `supabase/migrations/20260721184500_add_payload_to_join_request_approval.sql`
- `supabase/migrations/20260721185500_harden_legacy_join_request_approval.sql`

Status desta etapa:

1. Ao marcar `Jogador`, o modal mostra seletor de genero com apenas `Masculino` e `Feminino`.
2. O botao `Aprovar` fica desabilitado enquanto o genero binario nao for informado.
3. A UI envia `gender` e os `sport_contexts` de modalidade/quadro para `approveJoinRequest`.
4. A nova RPC `approve_team_join_request(uuid, approved_membership_mode, jsonb)` grava `persons.gender`.
5. A nova RPC cria/atualiza `team_player_frame_defaults` com a modalidade/quadro escolhidos no modal.
6. A assinatura antiga da RPC foi mantida por compatibilidade, mas virou wrapper da nova e perdeu `EXECUTE` para `public`/`anon`.
7. Validacoes realizadas: `npm run typecheck` passou; consulta no Supabase confirmou grants finais das duas assinaturas.

Proximo passo recomendado neste bloco: levar a mesma informacao de genero para a tela completa de view/config de integrante, permitindo editar a pessoa e os vinculos esportivos/operacionais conforme permissao do papel.

Terceiro passo concluido: a tela de configuracao do integrante no elenco foi conectada a `persons.gender` e passou a salvar via RPC dedicada.

Arquivos alterados nesta etapa:

- `apps/mobile/src/features/teams/screens/TeamRosterScreen.tsx`
- `apps/mobile/src/features/teams/services/teamRosterService.ts`
- `supabase/migrations/20260721190500_save_team_roster_member_config.sql`

Status desta etapa:

1. O modal `Configurar integrante` mostra o seletor de genero da pessoa.
2. Para integrantes com `teamPlayerId`, o seletor usa apenas `MALE` e `FEMALE`.
3. Ao trocar o genero do atleta, squads incompatíveis sao removidas do rascunho e ficam desabilitadas.
4. O botao de salvar fica desabilitado para atleta sem genero binario.
5. A UI chama `saveTeamRosterMemberConfig`.
6. A RPC `save_team_roster_member_config(uuid, jsonb)` valida gestor, grava `persons.gender`, desativa vinculos removidos e cria os vinculos ativos em `team_squad_players`.
7. A RPC bloqueia `NULL`, `NON_BINARY` e `NOT_INFORMED` para atleta, e bloqueia squad de genero diferente.
8. Validacoes realizadas: `npm run typecheck` passou; consulta no Supabase confirmou grants e validacoes da funcao.

Proximo passo recomendado neste bloco: evoluir o modal/tela de integrante para cargos operacionais por squad usando `team_squad_staff_assignments`, respeitando as permissoes por papel.

Quarto passo concluido: o modal de configuracao do integrante tambem salva escopo operacional por categoria usando `team_squad_staff_assignments`.

Arquivos alterados nesta etapa:

- `apps/mobile/src/features/teams/screens/TeamRosterScreen.tsx`
- `apps/mobile/src/features/teams/services/teamRosterService.ts`
- `supabase/migrations/20260721191500_save_team_roster_member_staff_assignments.sql`

Status desta etapa:

1. `fetchTeamRoster` le `team_squad_staff_assignments` ativos e expõe `staffSquadIdsByRole`.
2. O modal renderiza blocos por papel operacional presente no integrante: `COMMITTEE`, `DIRECTOR` e `PRESIDENT`.
3. Cada bloco permite selecionar categorias do time sem validar genero da pessoa.
4. O payload de salvamento inclui `staff_squad_ids_by_role`.
5. A RPC `save_team_roster_member_config` foi substituida para tambem desativar/remover e criar vinculos ativos em `team_squad_staff_assignments`.
6. A RPC valida que as categorias operacionais existem, estao ativas e pertencem ao mesmo time.
7. Validacoes realizadas: `npm run typecheck` passou; consulta no Supabase confirmou escrita em `team_squad_staff_assignments`, validacao de squads e grants finais.

Proximo passo recomendado neste bloco: revisar a UX do modal de integrante, porque ele ja acumula genero, categorias de atleta e escopos operacionais; pode ser hora de transformar em tela dedicada ou separar por abas.
