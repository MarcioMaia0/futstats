---
title: Current Project Status
status: Review
version: 0.1.0
owner: Product Architecture
last_update: 2026-07-21
related_documents:
  - ./Handoff_Guide.md
  - ./Launch_Snapshot_Build_Sequence.md
  - ./Open_Issues.md
  - ../API/Auth_API.md
  - ../API/Teams_API.md
  - ../Frontend/Screens/Create_Team_Wizard.md
  - ../Frontend/Screens/Team_Profile.md
  - ../Frontend/Screens/Team_Settings.md
  - ../Frontend/Screens/Team_Roster.md
  - ../Implementation/Database/Table_Spec_team_squads.md
  - ../Implementation/Database/Table_Spec_team_squad_players.md
---

# Current Project Status

## Objetivo

Registrar o estado real do desenvolvimento em 2026-07-20 para retomada do projeto sem depender do histórico da conversa.

## Stack e validação

- App mobile em React Native + Expo, dentro de `apps/mobile`.
- Backend atual em Supabase remoto, projeto `vjivzajsnbhunnbacrgh`.
- O MCP do Supabase foi usado com sucesso para validar e aplicar migrations recentes.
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

- `persons.gender` foi adicionado como genero canonico da pessoa.
- `team_squad_players` agora valida que atletas so entram em squads `MALE` ou `FEMALE` quando o genero da pessoa corresponde ao genero da squad.
- `team_squad_staff_assignments` foi criada para vincular presidencia, diretoria e comissao a squads/categorias/generos sem depender do genero da pessoa.

### Perfil do time

- A tela principal do time lê dados do time criado.
- O menu de ações rápidas usa comportamento sticky; o cabeçalho superior recolhe e o conteúdo rola abaixo do menu.
- A solução atual de rolagem está aceitável, mas a sobreposição de backgrounds translúcidos ainda deve ser considerada em futuras mudanças visuais.
- Cards principais já receberam ícones:
  - próximo jogo;
  - última publicação;
  - elenco em destaque;
  - agenda.
- Alguns cards ainda são parcialmente placeholders até a implementação completa de jogos, publicações e agenda.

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

Ela cria `team_squads`, `team_squad_players`, enums de idade/gênero/status, policies de leitura/gestão e categorias gerais por modalidade já cadastrada.

Status remoto: aplicada via Supabase MCP em 2026-07-20. A validação de leitura confirmou `team_squads` com 2 registros ativos (`Futsal Geral` e `Society Geral`) e `team_squad_players` sem vínculos iniciais.

Status adicional em 2026-07-21: `20260721143000_add_person_gender_and_squad_staff_assignments.sql` foi aplicada via Supabase MCP. A validacao confirmou `persons.gender`, `team_squad_staff_assignments` e os triggers de consistencia criados. Em seguida, `20260721173500_harden_team_squad_trigger_function_grants.sql` removeu `EXECUTE` de `public`, `anon` e `authenticated` nas funcoes trigger-only `ensure_team_squad_player_same_team()` e `ensure_team_squad_staff_assignment_same_team()`.

## Status da fase

A fase atual continua no bloco de time, elenco e onboarding operacional. A fase 6 não deve ser considerada encerrada.

O próximo passo recomendado é terminar a tela de visualização/configuração de integrantes do time, porque ela fecha a governança de elenco antes de voltar para partida rápida e agenda.

## Pendências principais

- Evoluir o modal inicial de integrante para a tela completa de view/config com permissões por papel.
- Construir a tela de view/config dos integrantes do time com as permissões por papel.
- Finalizar persistência/edição completa das configurações esportivas por integrante.
- Implementar fluxo completo de partida rápida.
- Substituir placeholders de próximo jogo, publicação e agenda por dados reais.
- Ampliar testes manuais e automatizados para auth, criação de time, settings, elenco, notificações e avatars.
- Revisar RLS e policies com foco em dados de time, elenco, solicitações e storage.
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
- Cada funcao pode selecionar categorias do time sem restricao de genero da pessoa.
- `saveTeamRosterMemberConfig` envia `staff_squad_ids_by_role`.
- A RPC `save_team_roster_member_config` substitui vinculos ativos em `team_squad_staff_assignments` por papel.
- A RPC valida que as categorias operacionais pertencem ao mesmo time e estao ativas.
- A RPC manteve `public`/`anon` sem `EXECUTE` e `authenticated` com `EXECUTE`.
