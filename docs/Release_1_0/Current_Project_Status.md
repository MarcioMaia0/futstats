---
title: Current Project Status
status: Review
version: 0.9.0
owner: Product Architecture
last_update: 2026-12-18
related_documents:
  - ./Handoff_Guide.md
  - ./Launch_Snapshot_Build_Sequence.md
  - ./Open_Issues.md
  - ../QA/Phase_6_Regression_Checklist.md
  - ../API/Auth_API.md
  - ../API/Teams_API.md
  - ../Frontend/Screens/Create_Team_Wizard.md
  - ../Frontend/Screens/Team_Profile.md
  - ../Frontend/Screens/Team_Settings.md
  - ../Frontend/Screens/Team_Roster.md
  - ../Frontend/Screens/Team_Schedule.md
  - ../Implementation/Database/Table_Spec_team_squads.md
  - ../Implementation/Database/Table_Spec_team_squad_players.md
---

# Current Project Status

## Atualizacao incremental em 2026-12-18

Frente de banco/performance a partir de [Supabase_Diagnostico_2026-12-17.md](../Operations/Supabase_Diagnostico_2026-12-17.md). Detalhes, md5, rollback e medicoes em [Supabase_Hardening_Lotes_2026-12-17.md](../Operations/Supabase_Hardening_Lotes_2026-12-17.md). Commits em `main` (nao enviados): `140f6a7` e `cb36bee`.

Aplicado em producao em 2026-12-18:

- **Hardening e performance**: lotes H1-H4 (escrita so por RPC, colunas sensiveis via grant de coluna), P-A a P-F (indices prioritarios, drop de indices redundantes, RLS sem reavaliar `auth.uid()` por linha, split de policies sobrepostas, cron de push so com outbox pendente, boot e agenda com plano em cache). Advisors `auth_rls_initplan` e `multiple_permissive_policies` zerados.
- **M - Geolocalizacao**: criada `search_teams_by_location` (a busca por raio estava quebrada no remoto) e colunas de geo em `teams`; `create_team` atualizado mantendo a definicao vigente.
- **S7**: `pg_temp` no fim do `search_path` das 82 funcoes `SECURITY DEFINER`.
- **H5**: revogado INSERT/UPDATE/DELETE direto de `authenticated` em 10 tabelas sem policy de escrita (a RLS ja negava; passou a depender de duas camadas).
- **Limpeza**: removida a sobrecarga de 2 parametros de `approve_team_join_request` (ambigua com a de 3).
- **A - Midias no Storage**: `media_assets` deixou de guardar imagem em base64; bucket publico `media-assets`, Edge Function `media-storage-migrate` e segredo de Vault `project_base_url`. As 73 imagens existentes foram migradas e conferidas byte a byte; payloads de notificacao cairam de ~1,2 MB para 29 kB.

App (requer build novo pelo `expo-image`): upload direto ao Storage, componente `RemoteImage` com cache e miniatura no tamanho exibido, perfil via `get_my_person_profile`, correcao do handle do Instagram em configuracoes e checagem de gestor na Edge Function `team-social-instagram`.

Pendente: H4b apos a publicacao do app; protecao contra senhas vazadas no Dashboard; `migration repair` (nomes remoto x local desalinhados, sem efeito pratico); limpeza de arquivos orfaos no Storage; decisoes de produto (janela da Agenda, botao Explorar). Reconciliacao do historico (lote R): snapshot `remote_schema_snapshot_2026-12-18.sql` e tres migrations so-remotas recuperadas para o repositorio.

## Objetivo

Registrar o estado real do desenvolvimento em 2026-09-08 para retomada do projeto sem depender do historico da conversa.

## Stack e validação

- App mobile em React Native + Expo, dentro de `apps/mobile`.
- Backend atual em Supabase remoto, projeto `vjivzajsnbhunnbacrgh`.
- O MCP do Supabase foi validado novamente em 2026-08-05 e retornou `current_database = postgres`, `current_user = postgres`.
- O MCP foi usado para aplicar as migrations de presenca por quadro, contatos do time e contato do adversario na agenda.
- Em 2026-08-25, o usuario confirmou via `codex mcp list` que o Supabase MCP esta configurado como `enabled OAuth`, mas a task atual nao carregou `mcp__supabase.*`; a validacao real deve ser refeita em nova task.
- `npm run typecheck` em `apps/mobile` passou após as últimas alterações de código.
- A documentação ativa fica em `docs`. Pastas `docs/backup-*` são snapshots históricos e não representam necessariamente o estado atual.

## Estado funcional

### Autenticação e identidade

- Login por e-mail/senha e Google OAuth estão conectados ao app.
- A tela de login aceita identificador único:
  - se tiver `@`, tenta autenticar como e-mail e, se não resolver, busca `username`;
  - se não tiver `@`, busca primeiro `username` e depois `contact_phone`;
  - telefone é apenas identificador de busca em `public.users.contact_phone`, não fator de autenticação.
- A criação de conta exige telefone com DDD quando o telefone é informado e persiste o valor normalizado em formato brasileiro E.164 (`+55...`).
- O bootstrap de usuário sincroniza avatar do provider social para o bucket público `user-avatars` e grava a URL em `public.users.avatar_url`.
- O menu inferior usa a imagem do usuário no item Perfil, com fallback para ícone.
- A tela de configuracoes do usuario tem card de cores de tema usando o componente global `AppThemeEditorModal`.
- O tema pessoal usa `preferred_theme_id` como tema-base e persiste overrides em `user_preferences.ui_*`.
- O usuario pode buscar um time e copiar o tema dele como ponto de partida; a origem fica em `user_preferences.theme_source_team_id`.

### Criação e configuração de time

- O Create Team Wizard pode ser aberto diretamente por URL com `?wizardteam=true` para testes sem passar pelo fluxo completo.
- O wizard cria time com nome mínimo e permite complementar:
  - escudo;
  - data de fundação;
  - cores;
  - modalidades;
  - quantidade padrão de quadros por modalidade;
  - quadra principal;
  - localidade;
  - redes sociais.
- A configuração de time hidrata dados do banco e persiste alterações no botão de salvar.
- O modelo de quadras foi ajustado para permitir múltiplas quadras por time.
- `team_modalities.default_match_frame_count` guarda a quantidade padrão de quadros por modalidade (`1` ou `2`).
- A tela de configuração do time carrega e gerencia categorias operacionais em `team_squads`.
- A gestão pode criar, editar e inativar categorias por modalidade, idade e gênero.
- A tela de configuracao do time possui card `Contato do time`, modal de cadastro/edicao, autocomplete por pessoa/user do time, telefone no mesmo padrao da criacao de login e selecao de contexto baseada diretamente em `team_squads`.
- O modelo de contatos usa `team_contacts` e `team_contact_squads`; a migration `20260803207000_create_team_contacts.sql` foi aplicada remotamente em 2026-08-05.

- `persons.gender` foi adicionado como genero canonico da pessoa.
- `team_squad_players` agora valida que atletas so entram em squads `MALE` ou `FEMALE` quando o genero da pessoa corresponde ao genero da squad.
- `team_squad_staff_assignments` foi criada para vincular presidencia, diretoria e comissao a squads/categorias/generos sem depender do genero da pessoa.
- `team_squad_staff_frame_assignments` foi criada para funcoes da comissao por quadro, como tecnico do 1o ou 2o quadro de uma categoria.

### Perfil do time

- A tela principal do time lê dados do time criado.
- O menu de ações rápidas usa comportamento sticky; o cabeçalho superior recolhe e o conteúdo rola abaixo do menu.
- A solução atual de rolagem está aceitável, mas a sobreposição de backgrounds translúcidos ainda deve ser considerada em futuras mudanças visuais.
- Cards principais já receberam ícones:
  - próximo jogo;
  - última publicação;
  - elenco em destaque;
  - agenda.
- O card `Proximo jogo` usa dados reais de `get_team_scheduled_matches` e reutiliza `ScheduledMatchSummary`.
- Quando nao ha jogo agendado, o fallback correto do card e `Nenhum jogo agendado`.
- Publicacao, elenco em destaque e agenda ainda podem conter placeholders enquanto suas leituras finais nao forem implementadas.

### Agenda do time

- A tela Agenda foi criada como superficie do fluxo de agenda do time e passou a consumir dados reais de `get_team_scheduled_matches`.
- O acesso parte do perfil do time e usa o mesmo contexto visual do app.
- A tela usa header de contexto, filtros por modalidade/categoria/genero e rolagem em dois estagios no padrao da tela do time.
- O menu rapido fixo de gestores foi removido da Agenda; a criacao/agendamento fica no header para gestores.
- O card de proximo jogo mostra confronto com nomes e escudos em losango, dados do compromisso, resumo de presenca e botoes em grid.
- Botoes do card:
  - `Cobrar presenca`, apenas para gestores;
  - `Detalhes`;
  - `Pre-jogo`, conforme regra de permissao e data;
  - `Responder`;
  - `Confirmar`.
- `Confirmar` altera o estado do botao para `Confirmado`.
- `Responder` abre opcoes como `Talvez`, `Nao vou`, `Lesionado` e `Vou, mas nao vou jogar`; a opcao escolhida muda texto, icone e cor do botao.
- `Detalhes` abre uma superficie de detalhes com o mesmo layout visual do card, contato do adversario para gestores, lista de respostas por quadro em abas e acoes de editar/cancelar para gestores.
- O contato do adversario e hidratado por `opponent_summary.contact` quando o adversario e time do app com contato ativo configurado para o mesmo contexto.
- `Confirmar` e `Responder` persistem via `respond_scheduled_match_attendance` e reidratam a agenda.
- `Cobrar presenca` usa `send_scheduled_match_attendance_reminders`; o cooldown correto e de 5 minutos em producao, nao limite de quantidade de notificacoes.
- O modal de cobranca de presenca em notificacoes usa o mesmo resumo visual do jogo e o botao principal leva para a Agenda.
- `Pre-jogo` ja possui telas de preparacao em desenvolvimento, mas a persistencia final da partida operacional ainda nao esta fechada.
- A migration `20260803206000_include_attendance_member_frames_in_schedule_cards.sql` foi aplicada em 2026-08-05 e a RPC passou a retornar `frame_types` por membro de `attendance_groups`.

### Operacao de partida

- A fase ativa passou para o bloco operacional de partida: pre-selecao, escalacao de titulares e prototipo da tela ao vivo.
- `TeamPreMatchSelectionScreen` representa a etapa de pre-selecao do quadro.
- `TeamPreMatchLineupScreen` representa a etapa de titulares e reservas.
- As telas de pre-jogo usam componentes globais de quadra e atleta:
  - `PerspectiveCourt`;
  - `CourtPlayerToken`;
  - `useResponsiveCourtLayout`;
  - `PreMatchPlayerFrameCard`.
- A quadra trabalha com orientacao horizontal/vertical e posicao canonica normalizada, para preservar a leitura visual do atleta ao trocar o desenho da quadra.
- O card do banco fica invisivel, mas preserva espaco, quando o jogador esta em quadra.
- O token em quadra pode ser reposicionado sem duplicar o item durante o arrasto.
- O botao `Continuar` da tela de escalacao deve ficar ativo apenas quando a quantidade minima de titulares da modalidade for atendida.
- A definicao de goleiro e obrigatoria para continuar; o modal automatico so aparece para atleta que tenha posicao de goleiro configurada no contexto da partida.
- O fluxo de cadastro rapido nas telas de pre-selecao/escalacao foi ajustado para o contexto da partida:
  - default como jogador avulso;
  - sem campo de genero, usando o genero do jogo;
  - sem card `Usar na partida atual`;
  - sem selecao manual de modalidade/categoria/quadro;
  - busca por identidade para evitar duplicidade de pessoas/users;
  - validacao de camisa contra jogadores ja usados na partida.
- O modal de perfil do integrante permite ativar vinculo de jogador para pessoa ja vinculada ao time, resolvendo o caso de presidente/diretor/comissao que tambem precisa atuar como atleta.

### Tela ao vivo

- `TeamMatchLiveScreen` esta em evolucao como tela visual da operacao ao vivo.
- A tela e acessivel temporariamente por URL:

```text
http://localhost:8081/?screen=matchLive
```

- Para desenvolvimento com dados persistidos, tambem aceita:

```text
http://localhost:8081/?screen=matchLive&matchId=<MATCH_ID>
```

- O atalho de dados temporario fica em `apps/mobile/src/config/devMatchLiveShortcut.ts`.
- Quando `matchId` existe, a tela busca lineup e eventos persistidos no banco.
- Em `__DEV__`, quando a partida ainda nao possui eventos, a tela pode semear eventos fakes persistidos para testar o grafico.
- A tela ao vivo ja reutiliza `PerspectiveCourt` e `CourtPlayerToken`.
- O topo/placar foi simplificado para ajuste manual com `View + skewX`, preservando o angulo padrao do app em `9deg`; celular landscape possui header proprio.
- O placar, faltas, periodo e relogio sao derivados de `match_events` quando existem eventos para a partida.
- A area contextual da tela possui abas:
  - `Ritmo do jogo`, com icone de grafico;
  - `Banco`, com icone de grupo.
- O titulo `Ritmo do jogo` fica na aba, nao dentro do grafico, para liberar a linha superior para os filtros.
- O grafico usa filtros por tipo de evento e janelas `5m`, `10m` e `15m` como zoom com rolagem horizontal da area de dados.
- A posse de bola e uma camada visual separada e deve ser derivada apenas de eventos `POSSESSION_CHANGE`.
- Eventos discretos como chute, gol, falta, defesa e drible nao devem alterar a posse.
- O antigo botao `Reservas` e a gaveta absoluta foram removidos.
- O banco de reservas fica dentro da aba `Banco` e usa os mesmos cards da pre-selecao/escalacao.
- O banco mede o espaco real disponivel e alterna entre `wrappedRows`, `horizontalScroll` e `verticalScroll`.
- Em celular landscape, o banco prioriza `verticalScroll` para aproveitar melhor o painel lateral estreito.
- A tela ao vivo ja suporta drag local de atletas entre quadra e banco:
  - banco para quadra posiciona o atleta na superficie;
  - quadra para banco remove o atleta da superficie;
  - a persistencia de substituicao ainda nao foi conectada e deve exigir confirmacao.
- O clique no cronometro abre modal de controle com acoes por fase.
- Durante o 1o tempo, as acoes sao `Pausa tecnica`, `Pausar` e `Fim do 1o tempo`.
- Quando o jogo esta pausado, o modal mostra retorno ao jogo e fim do periodo, sem expor `Terminar partida` no 1o tempo.
- Ao finalizar o 1o tempo, a tela entra em estado de intervalo e renderiza `TeamMatchHalftimeSummaryScreen`.
- A tela de intervalo mostra placar, gols por jogador/time, resumo estatistico e grafico do 1o tempo.
- O botao `Continuar` no intervalo abre o modal de inicio do 2o tempo, com botao `Cancelar` discreto para voltar ao intervalo.
- O inicio do 2o tempo esta simulado localmente para preservar os dados reais do banco enquanto o registro final de eventos nao esta fechado.
- O grafico `Ritmo do jogo` passa a exibir filtro `1o`/`2o` somente quando existe contexto de segundo tempo.
- A legenda do grafico foi compactada para badges com nome dos times e cor correspondente.
- O toque no atleta em quadra abre menu radial controlado pela tela.
- O menu radial possui nivel raiz `Ataque`, `Defesa` e `Substituicao`; o nivel de ataque possui `Chute`, `Drible`, `Falta` e `Passe`.
- O proximo passo operacional e ligar esses botoes aos microfluxos reais de evento.
- O microfluxo de chute deve usar a imagem `apps/mobile/src/assets/match-live/goal-front-shot-target.png` como visao frontal do gol.
- A quadra agora aceita cores configuraveis por papel visual via `courtColors`, com default central em `components/court/courtArtworkColors.ts`.
- As cores esperadas para quadra cadastrada sao `surface`, `area`, `centerCircle`, `line` e `outerSurface`; quando nao houver registro/configuracao, o app usa o default.

### Elenco

- A tela de elenco lê dados reais do banco por `fetchTeamRoster`.
- Os filtros de modalidade respeitam apenas as modalidades configuradas no time.
- Quando existe apenas uma modalidade configurada, o filtro visual pode ser omitido.
- Jogadores são agrupados por modalidade e por quadro usando `team_player_frame_defaults`.
- Existe container separado para atletas sem quadro definido, escondido quando não há itens.
- A criação rápida de pessoa/jogador persiste no banco por RPC e atualiza a tela após salvar.
- A interface já usa labels e abreviações de posição globais para exibição compacta.
- Avatares de diretoria/comissão/jogadores usam `public.users.avatar_url` quando disponível, com fallback para ícone.
- A tela de elenco já possui modal inicial de configuração de integrante.
- Para jogadores, o modal permite vincular categorias operacionais e persiste em `team_squad_players`.
- A documentacao da fase 6 agora define reivindicacao de historico como claim operacional de `person`.
- O merge de `player` fica restrito ao subcaso esportivo, quando a pessoa operacional tambem possui identidade de atleta.
- Funcoes de diretoria, comissao, presidencia e tecnico por quadro devem ser consolidadas por `team_members`, `team_squad_staff_assignments` e `team_squad_staff_frame_assignments`, nao por `players`.

### Solicitações e notificações

- A tela de notificações exibe solicitações de entrada no time.
- O modal de aprovação tem rolagem para funcionar em celular na horizontal.
- Ao aprovar uma solicitação, a gestão pode escolher papéis e, se a pessoa for jogador, configurar modalidade e quadro conforme as modalidades do time.
- O desenho de permissões para a futura tela de configuração de integrante está definido:
  - jogador e comissão editam apenas as próprias configurações e visualizam as dos outros;
  - diretoria edita jogadores, comissão e a própria configuração;
  - presidência edita todos.

### Sistema visual e ícones

- Foi criada uma tela `Icon Preview` como referência de ícones usados no app.
- A tela está ligada temporariamente ao botão Buscar do menu inferior do time.
- Ícones já foram adicionados em login, criação de conta, wizard de time, perfil do time e elenco.
- Ainda falta padronizar mais telas para reduzir excesso de texto e aumentar reconhecimento visual.

## Banco e migrations recentes

Além da migration inicial de identidade e times, o desenvolvimento recente adicionou:

- leitura de perfis de usuário para elenco;
- RPC de criação rápida de pessoa/jogador no time;
- quantidade padrão de quadros por modalidade em `team_modalities`;
- tabela `team_player_frame_defaults`;
- resolução de login por identificador (`resolve_login_identifier`);
- hardening da RPC de resolução de login;
- bucket público `user-avatars` com políticas de acesso para avatar do usuário.

Migration aplicada para a próxima camada estrutural:

- `supabase/migrations/20260720223000_add_team_squads.sql`
- `supabase/migrations/20260721143000_add_person_gender_and_squad_staff_assignments.sql`
- `supabase/migrations/20260721173500_harden_team_squad_trigger_function_grants.sql`
- `supabase/migrations/20260727183000_create_team_squad_staff_frame_assignments.sql`

Ela cria `team_squads`, `team_squad_players`, enums de idade/gênero/status, policies de leitura/gestão e categorias gerais por modalidade já cadastrada.

Status remoto: aplicada via Supabase MCP em 2026-07-20. A validação de leitura confirmou `team_squads` com 2 registros ativos (`Futsal Geral` e `Society Geral`) e `team_squad_players` sem vínculos iniciais.

Status adicional em 2026-07-21: `20260721143000_add_person_gender_and_squad_staff_assignments.sql` foi aplicada via Supabase MCP. A validacao confirmou `persons.gender`, `team_squad_staff_assignments` e os triggers de consistencia criados. Em seguida, `20260721173500_harden_team_squad_trigger_function_grants.sql` removeu `EXECUTE` de `public`, `anon` e `authenticated` nas funcoes trigger-only `ensure_team_squad_player_same_team()` e `ensure_team_squad_staff_assignment_same_team()`.

Status adicional em 2026-07-27: `20260727183000_create_team_squad_staff_frame_assignments.sql` foi aplicada via Supabase MCP. A validacao confirmou a tabela `team_squad_staff_frame_assignments`, o enum `team_squad_staff_function`, os triggers de consistencia/touch e as policies de leitura/gestao. A tabela representa funcoes da comissao por quadro e categoria, inicialmente com `role = COMMITTEE` e funcoes como `HEAD_COACH`.

Status adicional em 2026-07-27: `20260727190000_link_join_request_head_coach_frame_assignments.sql` foi aplicada via Supabase MCP. O modal de aprovacao de solicitacao agora permite marcar `Tecnico` por quadro dentro do bloco de comissao, enviando `staff_frame_assignments` com `staff_function = HEAD_COACH` para a RPC `approve_team_join_request`.

Status adicional em 2026-07-27: `20260727193000_save_team_roster_member_head_coach_frames.sql` foi aplicada via Supabase MCP. O modal de configuracao de integrante da tela de elenco agora permite configurar categorias de comissao, diretoria e presidencia para qualquer integrante, e configurar `Tecnico` por quadro dentro das categorias de comissao. A RPC `save_team_roster_member_config` passou a receber `staff_frame_assignments` e gravar `HEAD_COACH` em `team_squad_staff_frame_assignments`.

Status adicional em 2026-07-28: `20260728020000_save_team_roster_player_frame_positions.sql` foi aplicada via Supabase MCP. Foram criadas `team_squad_player_frame_assignments` e `team_squad_player_frame_positions` para gravar quadros e posicoes do atleta por categoria operacional. A RPC `save_team_roster_member_config` passou a aceitar `player_frame_assignments`.

Status adicional em 2026-07-28: `20260728033000_save_team_roster_member_jersey_numbers.sql` foi aplicada via Supabase MCP. A RPC `save_team_roster_member_config` passou a aceitar `jersey_numbers_by_squad_id` e gravar `team_squad_players.default_jersey_number`.

Status adicional em 2026-07-28: `20260728043000_save_team_roster_member_frame_jersey_numbers.sql` foi aplicada via Supabase MCP. A camisa do atleta passou a ser persistida por categoria e quadro em `team_squad_player_frame_assignments.default_jersey_number`, via payload `jersey_numbers_by_squad_frame`.

Status adicional em 2026-07-28: `20260728050000_add_player_committee_approval_mode_enum.sql` foi aplicada via Supabase MCP. O enum `approved_membership_mode` recebeu `PLAYER_COMMITTEE`, permitindo aprovar solicitacoes em que a pessoa entra simultaneamente como atleta e comissao.

Status adicional em 2026-07-28: `20260728062000_save_team_roster_member_operational_identity.sql` foi aplicada via Supabase MCP. A RPC `save_team_roster_member_config` passou a aceitar `full_name`, `nickname` e `avatar_upload_token` para integrantes operacionais sem `public.users` vinculado. A RPC bloqueia alteracao de identidade quando existe usuario vinculado.

Status adicional em 2026-07-28: `revoke_internal_team_roster_member_config_core` foi aplicada via Supabase MCP para remover `EXECUTE` da funcao interna `save_team_roster_member_config_core_20260728_frame_jersey` para `public`, `anon` e `authenticated`. A validacao confirmou que apenas `save_team_roster_member_config` permanece chamavel por `authenticated`.

## Atualizacao incremental em 2026-07-28

O bloco de elenco/configuracao de integrante foi ampliado.

Estado validado:

- `TeamRosterScreen` usa o componente global `PersonAvatarSummary` em listas, cards e modais.
- O card de notificacao de solicitacao tambem usa `PersonAvatarSummary`.
- O modal de aprovacao de solicitacao atualiza visualmente o card resolvido sem exigir reload.
- Aprovar solicitacao como comissao/tecnico sem atleta nao exige configuracao esportiva de jogador.
- A leitura do elenco exibe atletas em todos os quadros ativos configurados em `team_squad_player_frame_assignments`.
- Posicoes exibidas no elenco respeitam o quadro correspondente.
- Jogadores sao ordenados por setor tatico: goleiro, defesa, meio/ala e ataque/pivo.
- A borda do avatar do atleta usa cor derivada das posicoes; multiplos setores geram cor mesclada proporcional.
- Tecnicos por quadro podem ser exibidos ao final da lista do quadro, com visual diferenciado.
- O modal `Configurar integrante` tem modo `view` e `edit`.
- Em modo `edit`, integrantes operacionais sem usuario vinculado podem editar avatar, nome completo e apelido.
- A troca de genero de atleta com vinculos incompatíveis abre confirmacao antes de limpar o rascunho.
- `npm.cmd run typecheck` em `apps/mobile` passou apos as alteracoes.

Pendencias atualizadas:

- Concluido em 2026-07-28: a criacao rapida e o aceite de solicitacao agora persistem numero de camisa por quadro em `team_squad_player_frame_assignments.default_jersey_number`.
- Migration aplicada: `20260728225348_persist_quick_and_join_request_frame_jersey.sql`.
- A tela completa de configuracao de integrante ainda deve evoluir a partir do modal atual.

## Status da fase

A fase 6 foi considerada fechada em 2026-08-01. Em 2026-08-25, o desenvolvimento esta no bloco de Fase 8 do roadmap, com a ponte de Fase 7 ja existente na Agenda e a superficie de pre-jogo/escalacao em implementacao. A tela ao vivo de Fase 9/11 ja foi iniciada como prototipo visual para orientar layout e componentes, sem assumir ainda persistencia final de eventos.

Status adicional em 2026-08-01: a fundacao de banco para agenda + partida operacional foi aplicada remotamente via Supabase MCP. O arquivo local de referencia e `supabase/migrations/20260801190000_create_schedule_match_foundation.sql`, mas o remoto registra cinco migrations MCP: `create_schedule_match_foundation_schema`, `create_schedule_match_foundation_policies`, `create_schedule_match_foundation_schedule_rpcs`, `create_schedule_match_foundation_management_rpcs` e `create_schedule_match_foundation_match_rpcs`. A validacao confirmou tabelas, enums, RLS/policies, grants das RPCs e `search_path = public, pg_temp`. `npm.cmd run typecheck` em `apps/mobile` passou. Nao foi usado `supabase db push` nem `supabase migration repair`.

Status adicional em 2026-08-03: a tela Agenda avancou no front e passou a seguir o padrao de padding/rolagem da tela do time.

Status adicional em 2026-08-04: a Agenda foi ligada a dados reais de agenda/presenca e o fluxo de notificacoes/cobranca foi enriquecido. Tambem foi preparado o pacote local de `Contato do time` para configuracoes.

Status adicional em 2026-08-05: o Supabase MCP voltou a funcionar nesta task. Foram aplicadas as migrations `20260803206000_include_attendance_member_frames_in_schedule_cards.sql`, `20260803207000_create_team_contacts.sql` e `20260805103000_include_opponent_contact_in_schedule_cards.sql`. O card de contato do adversario no modal de detalhes da Agenda passou a consumir `opponent_summary.contact`. O card `Proximo jogo` da tela do time passou a usar dados reais e o mesmo `ScheduledMatchSummary` da Agenda. O ponto de entrada `Pre-jogo` foi adicionado no card da Agenda, no modal de detalhes e no card do time, com regra centralizada de visibilidade.

## Pendências principais

- Evoluir o modal `Perfil do integrante` para tela dedicada caso a complexidade continue crescendo.
- Persistir as acoes restantes da Agenda: editar e cancelar.
- Implementar o fluxo real de `Pre-jogo`, incluindo formalizacao por quadro, escalacao final e abertura controlada de `matches`.
- Substituir placeholders de publicação, elenco em destaque e agenda por dados reais.
- Ampliar testes manuais e automatizados para auth, criação de time, settings, elenco, notificações e avatars.
- Preparar lotes separados para indices de FKs faltantes, RLS initplan e consolidacao de policies permissivas.
- Reconciliar o historico remoto/local de migrations sem `supabase db push` cego e sem `migration repair` sem plano explicito.

Status adicional em 2026-07-29: a busca local/global de pessoas e jogadores foi iniciada em `PersonPlayerSearchScreen`. Decisao posterior em 2026-07-30: a busca global da barra inferior nao deve abrir solicitacao de historico. O fluxo correto de consolidacao deve nascer em Perfil > Configurar > Consolidar historico, selecionar um time e depois buscar a pessoa dentro daquele time.

Status adicional em 2026-07-29: Fase 1 da reivindicacao de historico iniciada e aplicada no banco via Supabase MCP. Foram criadas as migrations `20260729120000_create_person_claim_schema.sql` e `20260729121000_add_person_claim_fk_indexes.sql`.

Estado estrutural da Fase 1:

- `persons`, `players` e `team_members` receberam `merge_status`, `merged_into_*` e `merged_at`.
- Foram criadas `person_claim_requests`, `person_claim_request_notifications`, `person_claim_merges` e `person_claim_merge_items`.
- `notification_type` recebeu eventos de solicitacao de reivindicacao de historico.
- `team_squad_player_frame_assignments` recebeu unicidade ativa de camisa por `team_squad_id + frame_type + default_jersey_number`.
- RLS das tabelas de claim esta ativo, com leitura limitada a solicitante e destinatarios.
- Escrita direta ainda nao foi liberada; proximas fases devem usar RPCs dedicadas.

Validacoes executadas:

- solicitacao duplicada pendente foi bloqueada pelo indice unico e a linha de teste foi removida;
- camisa duplicada no mesmo `team_squad_id + frame_type` foi bloqueada pelo indice unico;
- advisor de performance apontou FKs novas sem indice e a migration curta de indices corrigiu os FKs das tabelas de claim.

Status adicional em 2026-07-29: Fase 2 da reivindicacao de historico aplicada no banco via Supabase MCP. Foi criada a migration `20260729123000_create_person_claim_request_rpcs.sql`, aplicada remotamente como `create_person_claim_request_rpcs`.

Estado funcional da Fase 2:

- `create_person_claim_request` cria solicitacao pendente, snapshots do solicitante/origem e notificacoes individuais para aprovadores.
- `cancel_person_claim_request` permite ao solicitante cancelar uma solicitacao pendente.
- `reject_person_claim_request` permite ao aprovador rejeitar com motivo opcional.
- `get_my_person_claim_requests`, `get_received_person_claim_requests` e `get_person_claim_request_detail` expõem leitura controlada por usuario autenticado.
- Origem de diretoria roteia para presidencia; origem de jogador/comissao/integrante comum roteia para diretoria e presidencia.
- Testes transacionais com rollback validaram criacao, listagem, cancelamento e rejeicao sem persistir dados de teste.

Status adicional em 2026-07-29: Fase 3 da reivindicacao de historico aplicada no banco via Supabase MCP.

Migrations aplicadas:

- `20260729150000_approve_person_claim_requests.sql`, aplicada remotamente como `approve_person_claim_requests`.
- `20260729152000_harden_approve_person_claim_gender_validation.sql`, aplicada remotamente como `harden_approve_person_claim_gender_validation`.
- `20260729153000_fix_approve_person_claim_gender_enum_cast.sql`, aplicada remotamente como `fix_approve_person_claim_gender_enum_cast`.

Estado funcional da Fase 3:

- `approve_person_claim_request` aprova uma solicitacao pendente e executa merge auditavel.
- A RPC consolida `person`, `player` quando existir, `team_member`, `team_player`, categorias de atleta, quadros, posicoes por quadro, camisa por quadro, staff por categoria e tecnico por quadro.
- A RPC valida que o aprovador esta na lista de notificacoes da solicitacao.
- A RPC exige genero binario para merge esportivo e valida compatibilidade entre `persons.gender` e `team_squads.gender_category`.
- A comparacao entre `persons.gender` e `team_squads.gender_category` usa cast explicito porque sao enums distintos.
- A RPC registra auditoria em `person_claim_merges` e `person_claim_merge_items`.
- A RPC marca notificacoes vinculadas como lidas e envia notificacao de aprovacao para o solicitante.

Validacoes executadas:

- teste transacional com Ivan Nilton como solicitante e origem masculina compativel criou solicitacao, simulou aprovador, executou aprovacao e retornou `APPROVED`;
- o mesmo teste retornou resumo de merge e foi encerrado com `rollback`;
- consulta posterior confirmou que nenhum registro de teste ficou persistido.

Status adicional em 2026-07-29: integracao inicial do front com as RPCs de claim concluida.

Estado funcional:

- `PersonPlayerSearchScreen` iniciou a base de busca de pessoas/jogadores. Decisao posterior: a acao de consolidacao deve ser reaproveitada ou evoluida dentro de Perfil > Configurar > Consolidar historico, nao pela busca global.
- A tela `UserProfileScreen` foi criada como area da pessoa logada e ligada ao botao `team-experience-bottom-bar-button-profile`.
- A area `Minhas solicitacoes` lista `get_my_person_claim_requests(true)` e permite cancelar solicitacoes pendentes via `cancel_person_claim_request`.
- O logout saiu do clique direto no icone de perfil da barra inferior e passou a ficar no item explicito `Sair do app`.
- Atualizacao posterior: `UserProfileScreen` foi refatorada para funcionar como hub. `Perfil` e `Configuracoes` abrem subtela/painel, e `Minhas solicitacoes` foi separada em `UserRequestsScreen`.
- Atualizacao posterior: o botao Perfil da barra inferior passou a abrir um menu rapido com `Perfil` e `Sair do app`. A tela `UserProfileScreen` virou uma tela completa do usuario, usando o mesmo padrao de header, menu superior e rolagem em dois estagios da tela do time.
- O envio chama `create_person_claim_request` e mostra feedback de roteamento para diretoria ou presidencia.
- `NotificationsScreen` reconhece notificacoes `TEAM_PERSON_CLAIM_REQUEST_CREATED`, `TEAM_PERSON_CLAIM_REQUEST_APPROVED` e `TEAM_PERSON_CLAIM_REQUEST_REJECTED`.
- Notificacoes pendentes de claim entram no estado de atencao/contador.
- O modal de notificacao de claim pendente permite `Recusar` e `Aprovar`.
- `Recusar` chama `reject_person_claim_request`.
- `Aprovar` chama `approve_person_claim_request`.
- `NotificationCard` passou a renderizar cards de claim com `PersonAvatarSummary`.
- O modal de notificacao de claim pendente passou a mostrar uma comparacao entre solicitante real e cadastro/historico solicitado, com foto, nome, apelido e dados de contato do solicitante quando presentes no snapshot controlado.
- Migration `20260729170000_apply_person_claim_match_history_merge.sql` aplicada no banco remoto como `apply_person_claim_match_history_merge`.
- A aprovacao de claim agora dispara um trigger em `person_claim_merges` para reapontar fatos historicos de partida quando as tabelas de partida existirem no schema.
- O banco remoto atual ainda nao possui `match_players`, `match_goals`, `match_ratings`, `match_events`, `match_substitutions`, `match_attendance_responses` ou `match_staff`; por isso a validacao atual do trigger e no-op.
- Migration `20260729173000_revert_person_claim_merge.sql` aplicada no banco remoto como `revert_person_claim_merge`.
- A RPC `revert_person_claim_merge(p_merge_id uuid, p_reason text)` permite rollback administrativo transacional de uma consolidacao de claim ja aplicada.
- O rollback e restrito a presidencia do time, exige motivo, restaura itens auditados em ordem inversa e marca o merge como `REVERTED`.
- Validacao local: `npm.cmd run typecheck` em `apps/mobile` passou.
- Validacao remota: funcoes e trigger criados; dry-run de `apply_person_claim_match_history_merge` retornou contadores zerados sem erro.
- Validacao remota adicional: funcoes de rollback existem como `SECURITY DEFINER`; `revert_person_claim_merge` pode ser executada por `authenticated`, mas nao por `anon` nem por `public`.

Proximo passo da fase 6: finalizar a UI de solicitacao de consolidacao dentro das configuracoes do usuario e criar a area administrativa de consolidacoes/rollback para gestores/admin.

Status adicional em 2026-07-29: migration `20260729176000_create_app_admin_access.sql` aplicada no banco remoto como `create_app_admin_access`, introduzindo administradores globais do app.

Objetivo da migration:

- criar `app_admins`;
- criar `is_app_admin`;
- marcar Marcio como administrador global inicial quando encontrado por username/e-mail/nome;
- fazer `is_team_manager` e `is_team_member` retornarem verdadeiro para admin global;
- liberar leitura/gestao via RLS para usuarios, preferencias, midias, notificacoes e tabelas de claim quando `is_app_admin()` for verdadeiro.

Status remoto: aplicada via Supabase MCP. Validacao confirmou Marcio Maia (`mcodesigner@gmail.com`) como admin global ativo, funcoes `is_app_admin`, `is_team_manager` e `is_team_member` como `SECURITY DEFINER`, e `is_app_admin(uuid)` executavel por `authenticated`, mas nao por `anon` nem por `public`.

Status adicional em 2026-07-29: migration `20260729177000_allow_app_admin_sensitive_rpcs.sql` aplicada no banco remoto como `allow_app_admin_sensitive_rpcs`.

Objetivo da migration:

- permitir que admin global leia claims recebidas mesmo sem ser destinatario original;
- permitir que admin global aprove ou rejeite claim usando as RPCs publicas existentes `approve_person_claim_request` e `reject_person_claim_request`;
- manter as implementacoes originais como funcoes internas sem `EXECUTE` direto para `authenticated`, `anon` ou `public`;
- permitir que admin global execute `revert_person_claim_merge` sem precisar ser presidencia do time;
- manter as regras normais para usuarios comuns inalteradas.

Status remoto: aplicada via Supabase MCP. Validacao confirmou wrappers e funcoes de leitura/rollback como `SECURITY DEFINER`; funcoes publicas seguem executaveis por `authenticated`, mas nao por `anon` nem por `public`; implementacoes internas `approve_person_claim_request_impl` e `reject_person_claim_request_impl` ficaram sem execucao direta por `authenticated`, `anon` ou `public`.

Status adicional no front em 2026-07-29: o app mobile passou a carregar `is_app_admin()` no login e propagar `isCurrentUserAppAdmin` para fluxos sensiveis.

Impacto:

- admin global sem membership ativo pode carregar o primeiro time disponivel como contexto inicial;
- `TeamRosterScreen` permite que admin global edite qualquer integrante sem depender de `currentUserRosterMember`;
- `NotificationsScreen` recebe o flag de admin;
- `fetchNotificationsFeed` inclui itens sinteticos para solicitacoes pendentes de entrada no time e claims visiveis ao admin mesmo quando ele nao recebeu a notificacao individual original.

Validacao local: `npm.cmd run typecheck` em `apps/mobile` passou.

## Atualizacao incremental em 2026-07-30

### Perfil e configuracoes do usuario

O botao Perfil da barra inferior agora abre um menu rapido de conta com `Perfil` e `Sair do app`. A tela `UserProfileScreen` e uma tela completa do usuario, seguindo o mesmo padrao visual da tela do time:

- header com botao voltar;
- menu superior de acoes rapidas;
- acesso para `Minhas solicitacoes`, `Publicar` e `Configurar`;
- rolagem em dois estagios via `TeamProfileCollapsibleLayout`.

A tela `UserSettingsScreen` foi reorganizada para seguir o padrao visual de `TeamSettingsScreen`.

Cards atuais:

- `Identidade`: avatar via `ImagePreviewCard`, nome completo, apelido, usuario, genero e data de nascimento;
- `Contato`: e-mail bloqueado e telefone editavel;
- `Publicacoes`: abas Futstats, Instagram, TikTok e YouTube, usando o mesmo conceito visual do wizard de criacao de time;
- `Cores de tema`: usa `AppThemeEditorModal` e permite copiar o tema de um time como ponto de partida;
- `Consolidacoes de historico`: acesso para solicitar consolidacao e consultar minhas solicitacoes;
- `Seguidores e seguindo`: area reservada para a futura camada social.

Formatacoes aplicadas:

- `user-settings-input-birth-date`: mascara `00/00/0000`;
- `user-settings-input-phone`: mascara `(00)00000-0000`.

Persistencia aplicada:

- migration `20260730103000_save_current_user_profile_settings.sql`, aplicada remotamente;
- migration `20260730104500_drop_unused_persons_birth_date_index.sql`, aplicada remotamente para remover o indice nao utilizado de `persons.birth_date`;
- RPC `save_current_user_profile_settings(jsonb)` salva dados do usuario autenticado em `persons`, `users` e avatar temporario em `media_assets`;
- `persons.birth_date` passa a ser o campo canonico de data de nascimento da pessoa.

Validacao local:

- `npm.cmd run typecheck` em `apps/mobile` passou apos as alteracoes.

Validacao remota:

- `persons.birth_date` existe;
- `save_current_user_profile_settings(jsonb)` existe;
- o indice `idx_persons_birth_date` foi removido.

### Tema pessoal

O tema pessoal do usuario foi separado do tema do time.

Estado atual:

- migration `20260729190000_add_user_theme_overrides.sql` aplicada remotamente;
- `user_preferences` guarda `theme_source_team_id` e overrides pessoais `ui_*`;
- `AppRoot` carrega, salva e reidrata overrides pessoais;
- dentro da experiencia de time, o tema do time continua prevalecendo sobre o tema pessoal.

### Consolidacao de historico

O fluxo conceitual foi fechado como `Consolidar historico` / `Solicitar consolidacao`, iniciado pela configuracao do usuario, nao pela busca global da barra inferior.

Fluxo definido:

- usuario entra em Perfil > Configurar > Consolidar historico;
- busca um time;
- seleciona o time;
- busca uma pessoa dentro daquele time, incluindo pessoas com ou sem usuario vinculado;
- confirma a solicitacao de consolidacao;
- a notificacao vai para presidencia quando a origem for diretoria, ou para diretoria/presidencia quando a origem for jogador, comissao, tecnico ou integrante comum.

Status atual:

- schema, RPCs, aprovacao, auditoria, merge e rollback administrativo ja existem no banco;
- `UserRequestsScreen` lista solicitacoes do usuario e permite cancelar pendencias;
- notificacoes de claim ja usam modal com comparativo entre solicitante e origem solicitada;
- validado em 2026-07-31: notificacoes, fluxo de `Consolidar historico`, area administrativa de consolidacoes/rollback e permissoes de admin global estao funcionando.
- concluido em 2026-07-31: o fallback temporario de reversao via `TEAM_PERSON_CLAIM_REQUEST_CANCELLED` foi removido do front; a notificacao canonica agora e `TEAM_PERSON_CLAIM_MERGE_REVERTED`.

### Presidencia, diretoria e admin global

Estado consolidado:

- quem cria um time deve ser configurado como presidente;
- presidencia e o poder maximo do time e tem acesso a todas as modalidades, categorias, generos e quadros;
- diretoria e comissao continuam configuradas por squad/categoria quando aplicavel;
- `user_team_roles` e legado/apoio de compatibilidade; a leitura operacional atual deve preferir `team_squad_staff_assignments` e `team_squad_staff_frame_assignments`;
- Marcio foi configurado como admin global do app via `app_admins` e `is_app_admin()`.

Fluxo de eleicao de presidencia:

- existe suporte de banco/notificacao para eleicao de presidencia entre diretores;
- diretor nao vota em si mesmo;
- o voto de quem abre a votacao conta automaticamente;
- o indicado nao vota na propria indicacao;
- nao deve existir mais de uma votacao aberta por time;
- expiracao planejada: 3 dias;
- maioria simples decide.

### Elenco e perfil de integrante

O modal de integrante foi renomeado conceitualmente para `Perfil do integrante`.

Estado atual:

- modo `view` mostra apenas dados configurados;
- modo `edit` mostra controles editaveis conforme permissao;
- integrantes operacionais sem usuario podem editar avatar, nome e apelido;
- jogadores possuem posicoes e camisa por quadro;
- perna preferida aparece no modal;
- tecnicos por quadro aparecem como item visual diferenciado ao final do quadro;
- jogadores sao ordenados por setor tatico e, dentro de setores mistos, jogadores mais especificos aparecem antes dos multi-setor;
- cores de posicao ficam em configuracao global e a cor visual de atletas multi-setor e calculada por media ponderada dos setores.

Componentes/padroes relevantes:

- `PersonAvatarSummary` e o componente compartilhado para avatar, nome, posicoes, camisa e texto auxiliar;
- `AppPrimitives` (`AppView`/`AppText`) iniciou o sistema responsivo de colunas;
- `useDashboardShell` padroniza largura de telas estilo dashboard;
- `AppThemeEditorModal` centraliza edicao de tema;
- `ImagePreviewCard` centraliza upload/camera de foto/escudo.

## Atualizacao incremental em 2026-07-21

Primeiro item da evolucao por pessoa/atleta concluido: a criacao rapida no elenco agora coleta e persiste `persons.gender`.

Arquivos e migrations relacionados:

- `apps/mobile/src/config/personGender.ts`
- `apps/mobile/src/components/person/QuickPersonFlow.tsx`
- `apps/mobile/src/features/teams/services/teamRosterService.ts`
- `apps/mobile/src/features/teams/screens/TeamRosterScreen.tsx`
- `supabase/migrations/20260721181500_add_gender_to_quick_roster_person_rpc.sql`
- `supabase/migrations/20260721182500_harden_quick_roster_person_rpc_grants.sql`
- `supabase/migrations/20260721183500_require_gender_for_quick_roster_players.sql`

Estado validado:

- `QuickPersonFlow` tem campo de genero da pessoa.
- `createQuickTeamRosterPerson` envia `gender` para `create_team_roster_quick_person`.
- A RPC grava `persons.gender`.
- Quando a pessoa tambem for jogador, front e RPC exigem `MALE` ou `FEMALE`; `NULL`, `NON_BINARY` e `NOT_INFORMED` nao criam jogador.
- A RPC esta sem `EXECUTE` para `public`/`anon` e com `EXECUTE` para `authenticated`.
- `npm run typecheck` em `apps/mobile` passou.

Segundo item concluido: o wizard de aceitar solicitacao de entrada no time agora aplica a mesma regra para aprovacao como jogador.

Arquivos e migrations relacionados:

- `apps/mobile/src/features/notifications/screens/NotificationsScreen.tsx`
- `apps/mobile/src/features/notifications/services/notificationsService.ts`
- `supabase/migrations/20260721184500_add_payload_to_join_request_approval.sql`
- `supabase/migrations/20260721185500_harden_legacy_join_request_approval.sql`

Estado validado:

- Ao marcar `Jogador`, o modal exige genero binario da pessoa.
- O botao `Aprovar` fica bloqueado enquanto o genero do jogador nao for `MALE` ou `FEMALE`.
- A chamada `approveJoinRequest` envia `gender` e `sport_contexts` para a RPC.
- A nova assinatura da RPC grava `persons.gender` e persiste `team_player_frame_defaults`.
- A assinatura antiga virou wrapper da nova e tambem perdeu `EXECUTE` para `public`/`anon`.
- `npm run typecheck` em `apps/mobile` passou.

Terceiro item concluido: a tela de configuracao do integrante no elenco agora permite editar o genero da pessoa e salvar categorias de atleta por uma RPC dedicada.

Arquivos e migrations relacionados:

- `apps/mobile/src/features/teams/screens/TeamRosterScreen.tsx`
- `apps/mobile/src/features/teams/services/teamRosterService.ts`
- `supabase/migrations/20260721190500_save_team_roster_member_config.sql`

Estado validado:

- O modal `Configurar integrante` mostra o seletor de genero da pessoa.
- Para atletas, o seletor fica restrito a `MALE` e `FEMALE`.
- Categorias incompatíveis com o genero selecionado ficam desabilitadas no front.
- O salvamento usa `save_team_roster_member_config(team_member_id, payload)`.
- A RPC valida gestor do time, atualiza `persons.gender` e substitui os vinculos ativos em `team_squad_players`.
- A RPC bloqueia atleta sem genero binario e bloqueia squad incompatível com o genero do atleta.
- A RPC esta sem `EXECUTE` para `public`/`anon` e com `EXECUTE` para `authenticated`.
- `npm run typecheck` em `apps/mobile` passou.

Quarto item concluido: o mesmo modal de configuracao do integrante agora edita escopo operacional por categoria para comissao, diretoria e presidencia.

Arquivos e migrations relacionados:

- `apps/mobile/src/features/teams/screens/TeamRosterScreen.tsx`
- `apps/mobile/src/features/teams/services/teamRosterService.ts`
- `supabase/migrations/20260721191500_save_team_roster_member_staff_assignments.sql`

Estado validado:

- `fetchTeamRoster` le vinculos ativos de `team_squad_staff_assignments`.
- O modal mostra blocos por funcao operacional existente no integrante: `COMMITTEE`, `DIRECTOR` e `PRESIDENT`.
- Regra atual de produto: `PRESIDENT` e autoridade global do time e deve aparecer em todos os filtros de modalidade/categoria/genero/quadro; `DIRECTOR` e `COMMITTEE` devem ser configurados caso a caso por contexto operacional.
- Para que a tela de elenco consiga filtrar corretamente, a presidencia global deve ser materializada como `team_squad_staff_assignments.role = PRESIDENT` em todos os `team_squads` ativos.
- Comissao e diretoria podem selecionar categorias do time sem restricao de genero da pessoa.
- `saveTeamRosterMemberConfig` envia `staff_squad_ids_by_role`.
- A RPC `save_team_roster_member_config` substitui vinculos ativos em `team_squad_staff_assignments` por papel.
- A RPC valida que as categorias operacionais pertencem ao mesmo time e estao ativas.
- A RPC manteve `public`/`anon` sem `EXECUTE` e `authenticated` com `EXECUTE`.

Quinto item local preparado: o cadastro rapido do elenco passou a permitir comissao e diretoria operacionais sem usuario vinculado.

Arquivos e migrations relacionados:

- `apps/mobile/src/components/person/QuickPersonFlow.tsx`
- `apps/mobile/src/features/teams/screens/TeamRosterScreen.tsx`
- `apps/mobile/src/features/teams/services/teamRosterService.ts`
- `supabase/migrations/20260727153000_allow_quick_roster_operational_staff.sql`

Estado local:

- O botao de salvar do cadastro rapido aguarda `onSubmit` assincrono e mostra estado `Salvando...`.
- Validacoes/falhas do cadastro rapido aparecem dentro do modal.
- `createQuickTeamRosterPerson` envia `add_as_committee` e `add_as_director`.
- A RPC local cria `team_members` operacionais e vincula comissao/diretoria nas categorias ativas via `team_squad_staff_assignments`.
- `fetchTeamRoster` considera `team_squad_staff_assignments` para exibir comissao/diretoria mesmo quando nao existe `user`.
- Presidencia permanece bloqueada no cadastro rapido operacional.
- Validacao local: `npm run typecheck` em `apps/mobile` passou.
- Status remoto: migration ainda nao aplicada porque o Supabase MCP segue como `Auth Unsupported` no Codex CLI 0.145.0 nesta task.
