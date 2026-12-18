---
title: Handoff Guide
status: Approved
version: 1.19.0
owner: Product Architecture
last_update: 2026-12-18
related_documents:
  - ../Documentation_Index.md
  - ./Current_Project_Status.md
  - ./Source_of_Truth_Map.md
  - ../QA/Phase_6_Regression_Checklist.md
  - ../Architecture/Architecture_Principles.md
  - ../Database/Tables.md
  - ../Database/Relationships.md
  - ../Database/Entity_Relationships.md
---

# Handoff Guide

## Atualizacao de handoff em 2026-12-18

### Estado atual resumido

Sessao dedicada a banco/performance, a partir do diagnostico [Supabase_Diagnostico_2026-12-17.md](../Operations/Supabase_Diagnostico_2026-12-17.md). O runbook completo, com md5, rollback e resultados, esta em [Supabase_Hardening_Lotes_2026-12-17.md](../Operations/Supabase_Hardening_Lotes_2026-12-17.md). Dois commits em `main` (nao enviados ao remoto): `140f6a7` (lotes de hardening/performance) e `cb36bee` (lote A, midias no Storage).

### Lotes aplicados em producao em 2026-12-18

- **Seguranca e performance**: H1-H4 (escrita so por RPC, colunas sensiveis), P-A a P-F (indices, RLS initplan, policies sobrepostas, cron de push, RPCs). Advisors de `auth_rls_initplan` e `multiple_permissive_policies` foram a zero.
- **M - Geolocalizacao**: `search_teams_by_location` passou a existir no remoto (a busca de times por raio estava quebrada); `create_team` ganhou latitude/longitude mantendo a definicao atual. Substitui o arquivo `20260801200000`, que nunca foi aplicado.
- **S7**: `pg_temp` no `search_path` de todas as 82 funcoes `SECURITY DEFINER`.
- **H5**: revogado INSERT/UPDATE/DELETE direto de `authenticated` em 10 tabelas sem policy de escrita (ex.: `persons`, `players`).
- **Limpeza**: removida a sobrecarga ambigua de 2 parametros de `approve_team_join_request`.
- **A - Midias no Storage**: `media_assets.public_url` deixou de guardar base64; as 73 imagens foram movidas para o bucket publico `media-assets` e conferidas byte a byte. A Agenda mais pesada caiu de ~2,7 MB para 12 kB por compromisso. Inclui Edge Function `media-storage-migrate` e segredo de Vault `project_base_url`.

### Alteracoes no app (precisam de build novo por causa do `expo-image`)

- Upload de imagem envia o arquivo direto ao Storage (`temporaryUploadService`); novo `RemoteImage` (cache em memoria/disco, sem fade, miniatura no tamanho exibido via transformacao do Storage) em avatares e escudos.
- Perfil le a propria pessoa por `get_my_person_profile` (preparando o H4b).
- Configuracoes do time mantem o handle do Instagram ja carregado ao reconstruir o rascunho.
- Edge Function `team-social-instagram`: checa gestor antes de conectar e grava os token refs com service role.

### Pendencias desta frente

- **H4b** (`20261217140000`): aplicar apos publicar a versao do app que le o perfil por `get_my_person_profile`.
- **Protecao contra senhas vazadas**: ligar em Dashboard > Authentication (acao do dono da conta).
- **`migration repair`**: nao executado; nomes de migration remoto x local seguem desalinhados, sem efeito pratico enquanto `db push` continua proibido.
- **Storage**: nao ha limpeza automatica de arquivos orfaos quando uma midia e apagada.
- **Decisoes de produto em aberto**: janela de datas da Agenda e botao "Explorar".

### Contas de teste

Senha das contas de teste redefinida direto no banco em 2026-12-18 (sem e-mail). Credenciais em `apps/mobile/.env.test.local` (ignorado pelo git). `marcio` (Google) fica de fora.

## Atualizacao de handoff em 2026-09-08

### Estado atual resumido

- A operacao ao vivo avancou para o fluxo de 1o tempo, intervalo e inicio local do 2o tempo.
- O clique no cronometro abre o modal de controle do relogio.
- O modal do cronometro foi padronizado com `rounded-xl`, titulo `text-4xl`, cronometro central grande e botoes principais no padrao visual do app.
- No 1o tempo, o modal mostra `Pausa tecnica`, `Pausar` e `Fim do 1o tempo`.
- Ao pausar, o modal nao fecha; ele troca para a acao de retorno ao jogo e mantem a acao de finalizar o periodo.
- O botao `Terminar partida` nao aparece mais durante o 1o tempo; a acao final do periodo e `Fim do 1o tempo`.
- A confirmacao de fim do periodo usa apenas um modal por vez: o modal do cronometro sai, a confirmacao entra; ao cancelar, a confirmacao fecha e o cronometro volta.
- Quando o 1o tempo termina, a tela entra em `HALFTIME` e mostra `TeamMatchHalftimeSummaryScreen`.
- A tela de intervalo mostra placar, escudos, gols agrupados por jogador/time, resumo estatistico e o grafico `Ritmo do jogo`.
- O resumo omite metricas sem dado util, em vez de exibir mensagens de dado ausente.
- A tela de intervalo usa `AppView`/grid responsivo e ajusta a altura do grafico: tablet usa altura maior, phone usa altura menor.
- O botao `Continuar` abre o modal de inicio do 2o tempo; o modal tem tambem o botao `Cancelar` no padrao discreto para voltar ao intervalo.
- `START_SECOND_HALF` esta implementado localmente para nao poluir os dados reais enquanto o registro completo de eventos do 2o tempo ainda nao esta fechado.
- O grafico ganhou filtro de periodo `1o`/`2o` quando existe contexto de segundo tempo; no 1o tempo esse filtro nao aparece.
- O rodape do grafico trocou a legenda com linha por badges com o nome dos times e a cor usada no grafico.
- Jogadores da quadra e do banco da tela ao vivo podem ser arrastados.
- Arrastar da quadra para o banco remove o jogador da quadra; arrastar do banco para a quadra posiciona o jogador na quadra.
- Substituicao real ainda nao foi persistida; a decisao de produto continua sendo exigir confirmacao para os dois sentidos de troca.
- `CourtPlayerToken` virou o componente visual comum para atleta em quadra e preview de arrasto, reduzindo diferencas de tamanho entre estado parado e estado arrastado.
- O tamanho do badge e do texto do numero da camisa agora podem ser controlados separadamente por `badgeSize` e `badgeFontSize`.
- A tela ao vivo passou a abrir menu radial de jogador por toque no atleta em quadra.
- O primeiro nivel do menu radial contem `Ataque`, `Defesa` e `Substituicao`.
- O submenu de `Ataque` contem `Chute`, `Drible`, `Falta` e `Passe`.
- O menu radial e controlado pela tela como overlay sobre a quadra; ele calcula direcao horizontal/vertical com base na posicao do atleta para evitar sair da area visivel.
- Acoes do menu ainda sao superficiais; o proximo passo e conectar cada escolha aos microfluxos de evento.
- Foram substituidos/limpos os icones de eventos a partir de `deletar/layout/icones.svg`.
- O sistema de icones agora usa paths em `matchEventIconPaths.ts`, com `MatchEventIcon` manipulando cor dinamica e excecoes de cartao amarelo/vermelho.
- Icones atuais incluem `attack`, `defense`, `substitution`, `pass`, `shot`, `goal`, `foul`, `save`, `dribble`, `possession`, `card-yellow`, `card-red` e `all`.
- Foi adicionado o asset `apps/mobile/src/assets/match-live/goal-front-shot-target.png` para o futuro microfluxo de chute, quando a tela mudar para a visao frontal do gol.
- Os SVGs da quadra foram preparados para cores configuraveis por papel visual.
- `PerspectiveCourt` aceita `courtColors` com `surface`, `area`, `centerCircle`, `line` e `outerSurface`.
- O default atual fica centralizado em `apps/mobile/src/components/court/courtArtworkColors.ts` para cobrir partidas sem quadra cadastrada ou quadra sem configuracao de cores.
- `scripts/inline-court-svg-styles.js` agora gera `data-court-role` nos SVGs inline e tambem exporta `goal3dSvg` a partir de `gol-3D-limp.svg`.
- Validacao local recente:

```cmd
cd D:\xampp\htdocs\futstats-app\apps\mobile
npm run typecheck
```

Resultado: passou apos a inclusao do default de cores da quadra.

### Pontos de retomada recomendados

1. Conectar o menu radial aos microfluxos reais de evento.
2. Comecar por `Chute`, usando `goal-front-shot-target.png` para registrar alvo ou bola fora.
3. Depois conectar `Passe`, incluindo o atalho futuro de duplo toque no atleta.
4. Manter o 2o tempo local ate o contrato de persistencia de eventos novos estar fechado.
5. Quando a tabela/configuracao de quadras estiver pronta, substituir `resolveCourtArtworkColors()` puro por merge entre dados do banco e `DEFAULT_COURT_ARTWORK_COLORS`.
6. Antes de persistir substituicoes, adicionar modal de confirmacao para os dois fluxos: quadra para banco e banco para quadra.

## Atualizacao de handoff em 2026-08-27

### Estado atual resumido

- A tela de jogo ao vivo avancou da combinacao `quadra + grafico + botao Reservas` para uma area contextual com abas.
- A area contextual fica abaixo da quadra em portrait e na coluna lateral em landscape/tablet landscape.
- As abas atuais sao:
  - `Ritmo do jogo`, com icone `analytics-outline`;
  - `Banco`, com icone `people-outline`.
- O titulo interno do grafico foi removido; o nome `Ritmo do jogo` agora vive na propria aba, abrindo mais espaco para os filtros do grafico.
- O antigo botao solto `Reservas` e a gaveta absoluta de reservas foram removidos da tela ao vivo.
- O banco de reservas agora e conteudo da aba `Banco`.
- O painel de banco continua em um unico componente, mas calcula a distribuicao dos cards a partir do tamanho real disponivel.
- A versao celular landscape passou a usar rolagem vertical no banco, porque o painel lateral estreito favorece leitura em lista/grade vertical.
- Validacao local recente:

```cmd
cd D:\xampp\htdocs\futstats-app\apps\mobile
npm.cmd run typecheck
```

Resultado: passou apos os ajustes do painel de abas e do banco responsivo.

### Tela ao vivo: painel contextual com abas

Arquivo principal:

```text
apps/mobile/src/features/teams/screens/TeamMatchLiveScreen.tsx
```

Componentes/trechos relevantes:

- `MatchLiveContextPanel`;
- `MatchLiveBenchPanel`;
- `resolveBenchPanelLayout`;
- `MatchMomentumTimelinePreview`;
- `PhonePortraitMatchLiveLayout`;
- `PhoneLandscapeMatchLiveLayout`;
- `TabletPortraitMatchLiveLayout`;
- `TabletLandscapeMatchLiveLayout`.

Comportamento atual:

- `MatchLiveContextPanel` recebe o conteudo contextual da tela e alterna entre `Ritmo do jogo` e `Banco`.
- A aba ativa tem aparencia de aba conectada ao painel abaixo, nao de botao comum.
- O grafico continua com filtros de evento no topo e filtros de tempo no rodape.
- O banco usa os mesmos cards visuais da pre-selecao/escalacao (`PreMatchPlayerFrameCard`), preservando a linguagem visual para substituicoes futuras.
- O banco mede a area disponivel dos cards via `onLayout` e chama `resolveBenchPanelLayout`.
- `resolveBenchPanelLayout` retorna:
  - `wrappedRows`, quando os cards cabem em multiplas linhas sem scroll;
  - `horizontalScroll`, quando o painel e largo/baixo e a linha horizontal e melhor;
  - `verticalScroll`, quando o painel e estreito/alto, atualmente preferido na versao `phoneLandscape`.
- Em `wrappedRows` e `verticalScroll`, os cards ficam alinhados no topo do container, evitando o vazio visual gerado por centralizacao vertical.
- A troca para `verticalScroll` em celular landscape foi feita por preferencia explicita do layout, para nao afetar tablet landscape sem validacao visual.

### Hidratação da tela ao vivo e placar

Estado atual do fluxo:

- `AppRoot.tsx` aceita `matchId`, `match_id` ou `matchid` na URL de desenvolvimento para `screen=matchLive`.
- Quando existe `matchId`, a tela ao vivo busca `get_match_lineup(matchId)` se `initialLineup` nao foi recebido.
- Quando existe `matchId`, a tela ao vivo busca eventos reais por `fetchMatchLiveEvents(matchId)`.
- Em `__DEV__`, se o match nao tiver eventos, a tela pode semear `DEV_MATCH_LIVE_EVENTS` via `seedMatchLiveEvents`.
- O placar, faltas, periodo e relogio da tela ao vivo sao derivados de `match_events` quando ha eventos no banco.
- Regras atuais de derivacao:
  - gol conta a partir de `event_type = GOAL` ou `event_type = SHOT` com `shot_outcome = GOAL`;
  - falta com `metadata.foul_context = SUFFERED` conta contra o lado oposto;
  - demais faltas contam contra `participant_side`;
  - relogio usa o maior `clock_second` encontrado;
  - periodo usa o `period_phase` do evento mais recente.
- Se nao houver eventos, o placar volta para os valores persistidos em `matches`.

### Ajuste de escudo do adversario

Migration local criada:

```text
supabase/migrations/20260827133000_include_match_lineup_opponent_crest.sql
```

Migration aplicada remotamente via Supabase MCP:

```text
20260827012219_include_match_lineup_opponent_crest
```

Efeito:

- `get_match_lineup(p_match_id uuid)` passou a devolver `opponent_summary.crest_url`.
- Para adversario que tambem e time do app, o escudo vem de `teams.crest_media_id -> media_assets.public_url`.
- Para adversario local, o escudo vem de `local_opponents.crest_media_id -> media_assets.public_url`.

### Observacoes para proximas etapas

- As abas abriram uma area extensivel para conteudos futuros, como chat, transmissao ou outras leituras ao vivo.
- Substituicoes ainda nao foram implementadas.
- Decisao de produto ja alinhada:
  - sera possivel substituir arrastando um jogador da quadra para o banco;
  - tambem sera possivel arrastar um jogador do banco para a quadra;
  - ambos os casos devem exigir confirmacao.
- O banco foi mantido com os mesmos cards da escalacao justamente para preparar esse comportamento sem refazer a base visual.
- Antes de implementar substituicoes, revisar se `MatchLiveBenchPanel` precisa expor handlers de drag/drop ou se a tela pai deve controlar essa interacao.

## Atualizacao de handoff em 2026-08-26

### Estado atual resumido

- A retomada avancou do prototipo visual para o fluxo real de pre-selecao, escalacao e hidratacao inicial da tela ao vivo.
- A base persistida da escalacao foi criada no schema remoto via Supabase MCP durante esta retomada.
- A tela de pre-selecao deixou de depender dos dados fakes como fonte principal e passou a montar jogadores a partir do elenco real/agenda.
- A tela de escalacao salva titulares, reservas, goleiro, posicoes iniciais, camisas e tecnico no backend.
- A tela de jogo ao vivo consegue receber `matchId` e `initialLineup`, buscar `get_match_lineup(matchId)` quando necessario e renderizar titulares/reservas salvos.
- A base persistida dos eventos da tela ao vivo foi criada no schema remoto via Supabase MCP; em `__DEV__`, a tela pode semear os eventos fakes iniciais no banco quando o match ainda nao tiver eventos.
- Validacao local recente:

```cmd
cd D:\xampp\htdocs\futstats-app\apps\mobile
npm.cmd run typecheck
```

Resultado: passou depois dos ultimos ajustes de camisa duplicada e goleiro fixo.

### Schema e RPCs de escalacao

Migration local criada:

```text
supabase/migrations/20260826120000_create_match_lineup_foundation.sql
```

Migration aplicada remotamente via Supabase MCP nesta retomada:

```text
20260826233351_create_match_lineup_foundation
```

Objetos principais criados:

- `match_players`;
- `match_players_positions`;
- `match_staff`;
- enum `staff_role`;
- RLS e policies de leitura/gestao por membros/gestores do time;
- RPC `ensure_match_from_scheduled_match(uuid, jsonb)`;
- RPC `save_match_lineup(uuid, jsonb)`;
- RPC `get_match_lineup(uuid)`.

Campos importantes para a UI:

- `match_players.initial_court_x`;
- `match_players.initial_court_y`;
- `match_players.is_goalkeeper`;
- `match_players.is_starter`;
- `match_players.shirt_number`;
- `match_players_positions.court_x`;
- `match_players_positions.court_y`;
- `match_staff.staff_role = HEAD_COACH`.

Regras importantes no banco:

- `save_match_lineup` exige exatamente um goleiro titular.
- `save_match_lineup` exige posicao inicial para o goleiro.
- existe unicidade ativa por `match_id + team_id + player_id`.
- existe unicidade ativa por `match_id + team_id + shirt_number`.

### Fluxo real de pre-selecao e escalacao

Arquivos principais alterados/criados:

```text
apps/mobile/src/features/teams/services/teamMatchOperationService.ts
apps/mobile/src/features/teams/screens/TeamScheduleScreen.tsx
apps/mobile/src/features/teams/screens/TeamPreMatchSelectionScreen.tsx
apps/mobile/src/features/teams/screens/TeamPreMatchLineupScreen.tsx
apps/mobile/src/features/teams/screens/TeamMatchLiveScreen.tsx
apps/mobile/src/AppRoot.tsx
apps/mobile/src/features/teams/services/teamRosterService.ts
```

Comportamento atual:

- `TeamScheduleScreen` abre ou reaproveita um `match` a partir do jogo agendado antes de entrar na pre-selecao.
- `TeamPreMatchSelectionScreen` recebe `matchId`, usa elenco real e passa jogadores selecionados para a escalacao.
- `TeamPreMatchLineupScreen` salva a escalacao com `saveMatchLineup`.
- `AppRoot` preserva `activeMatchLiveId` e `activeMatchLineup` para abrir a tela ao vivo.
- `TeamMatchLiveScreen` usa a lineup salva para hidratar titulares, reservas, fotos, numeros, posicoes e goleiro.

Ponto pendente de validacao remota:

- O usuario executou o fluxo completo na UI, mas a task atual perdeu a autenticacao do Supabase MCP antes da conferencia no banco.
- Ainda falta validar, em nova task, se o ultimo teste gravou corretamente em `match_players`, `match_players_positions` e `match_staff`.

### Ajustes recentes da pre-selecao

- O grid de cards de jogadores na pre-selecao foi ajustado de `justify-between` para linhas centralizadas com gap fixo, evitando que a ultima linha fique espalhada.
- O modal de camisa obrigatoria agora valida duplicidade contra todos os jogadores selecionados.
- Se o usuario digitar uma camisa ja usada, a tela bloqueia o avanco e informa qual jogador ja usa aquele numero.
- A validacao cobre conflito entre:
  - jogador ja configurado no cadastro;
  - jogador informado no modal;
  - dois jogadores informados no mesmo modal.

### Ajustes recentes da escalacao

- A definicao de goleiro continua obrigatoria antes de salvar.
- Quando o jogador com perfil `GOL` e solto em quadra, o modal de confirmacao de goleiro permanece.
- Ao confirmar o goleiro, ele passa a ter posicao fixa de origem.
- Posicao fixa atual do goleiro da casa:

```text
courtX = 50
courtY = 91
```

- Essa posicao e usada tambem no fluxo "confirmar goleiro e continuar", sem depender do `setState` assincrono.
- Conceito definido: o goleiro e o unico jogador com posicao de origem fixa; no futuro, depois de uma acao fora da area, ele deve retornar para essa origem.

### Tela ao vivo e grafico Ritmo do Jogo

`TeamMatchLiveScreen` foi bastante evoluida visualmente nesta retomada.

Estado atual:

- titulo do grafico alterado para `Ritmo do jogo`;
- filtros de evento no topo do grafico;
- filtros de tempo `5m`, `10m`, `15m` movidos para a linha inferior junto das legendas;
- a area de dados do grafico possui rolagem horizontal;
- os filtros de tempo funcionam como zoom: alteram a largura da janela visivel, nao reduzem a duracao total da partida;
- os tempos do eixo foram separados da area de renderizacao dos eventos para evitar sobreposicao com icones;
- alturas dos eventos consideram margem para os icones nao serem cortados;
- icones dos eventos aumentam em telas maiores;
- foram criadas variacoes responsivas para telefone/tablet e portrait/landscape;
- a versao telefone landscape usa header proprio `PhoneLandscapeMatchLiveScoreStrip`;
- o botao `Reservas` foi ajustado em layouts especificos para encaixar no container disponivel.

Conceito do grafico:

- o grafico combina duas camadas visuais:
  - camada de posse de bola;
  - camada de eventos discretos como chute, gol, falta, defesa e drible.
- A posse de bola deixou de ser calculada a partir de "pressao" ou peso dos eventos.
- Decisao importante: eventos como chute/gol/falta nao podem influenciar a posse, porque um time pode finalizar sem ter posse sustentada.
- A posse deve ser lida apenas de eventos explicitos de troca de posse.

Dados fakes atuais:

```text
apps/mobile/src/config/devMatchLiveEvents.ts
apps/mobile/src/config/devMatchLiveShortcut.ts
```

Estado dos dados fakes:

- foram adicionados eventos fakes de posse;
- `DEV_MATCH_LIVE_MOMENTUM_BUCKET_SECONDS` foi alterado para `2`;
- foram adicionados intervalos menores de posse, em torno de 10 a 30 segundos, para testar a curva;
- ainda e uma simulacao de desenvolvimento, mas agora pode ser persistida pela RPC de seed da tela ao vivo quando o match nao tiver eventos.

Atualizacao posterior nesta task:

- foi preparada localmente e aplicada remotamente via Supabase MCP a migration `supabase/migrations/20260827120000_create_match_events_foundation.sql`;
- o historico remoto registrou a migration como `20260827010644_create_match_events_foundation`;
- a migration cria `match_opponent_players`, `match_events` e os enums de evento;
- o enum `match_event_type` inclui `POSSESSION_CHANGE` para troca explicita de posse;
- foram preparadas as RPCs `get_match_live_events(uuid)` e `seed_match_live_events(uuid, jsonb)`;
- `TeamMatchLiveScreen` foi ajustada para buscar eventos reais por `fetchMatchLiveEvents(matchId)`;
- em ambiente `__DEV__`, se um match ainda nao tiver eventos, a tela chama `seedMatchLiveEvents` e persiste os dados fake no banco;
- os eventos seedados recebem `metadata.source = dev_match_live_seed`, e a RPC substitui apenas eventos com essa origem;
- validacao remota confirmou as tabelas `match_events` e `match_opponent_players`, alem das RPCs `get_match_live_events(p_match_id uuid)` e `seed_match_live_events(p_match_id uuid, p_payload jsonb)`;
- advisors pos-DDL apontaram indices ausentes em algumas FKs novas (`match_events.created_by_user_id`, `match_events.marking_failure_match_player_id`, `match_events.secondary_match_player_id`, `match_events.secondary_match_opponent_player_id`, `match_opponent_players.photo_media_asset_id`, `match_opponent_players.removed_by_user_id`); tratar em migration separada, com confirmacao explicita.

### Icones de eventos

Foram criados icones SVG dedicados para eventos de partida:

```text
apps/mobile/src/components/icons/matchEvents/
```

Arquivos relevantes:

```text
apps/mobile/src/components/icons/matchEvents/MatchEventIcon.tsx
apps/mobile/src/components/icons/matchEvents/matchEventIconPaths.ts
apps/mobile/src/components/icons/matchEvents/README.md
```

Decisoes visuais:

- todos os icones usam `viewBox="0 0 48 48"`;
- o container do app e responsavel pelo contorno externo;
- os SVGs internos nao devem trazer o circulo/contorno externo;
- icones normais usam a cor principal configurada do time;
- se o time nao tiver cor principal, usar a cor principal do app;
- cartoes amarelo/vermelho sao excecao: o cartao tem cor fixa por significado, mas o container pode continuar com a cor do time;
- o icone de posse nao aparece no grafico, mas deve ser aproveitado no botao futuro de troca de posse.

Referencia importante:

- o arquivo `C:\Users\Marcio\Downloads\icon_black.svg` foi usado como referencia para separar os icones aceitos pelo usuario.
- Evitar recriar icones divergentes da referencia; seguir o `README.md` da pasta.

### Supabase MCP nesta task

Estado atual:

- o CLI local mostra o Supabase MCP configurado corretamente:

```text
supabase ... enabled OAuth
```

- a URL MCP esperada e:

```text
https://mcp.supabase.com/mcp?project_ref=vjivzajsnbhunnbacrgh&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching
```

- apesar disso, nesta task aberta as chamadas MCP passaram a falhar com:

```text
Auth required
```

- isso aconteceu em `mcp__supabase.execute_sql` e `mcp__supabase.list_migrations`.
- Conclusao: a configuracao do CLI esta correta, mas esta task precisa ser substituida por uma nova task para recarregar a autenticacao OAuth do MCP.

Procedimento documentado:

```text
docs/Operations/Supabase_MCP_Recovery.md
```

Na proxima task, validar primeiro:

```sql
select current_database() as database_name, current_user as current_user;
```

Resultado esperado:

```text
database_name = postgres
current_user = postgres
```

Continuam proibidos:

- `supabase db push`;
- `supabase migration repair` sem confirmacao explicita;
- aplicar migrations ou alterar dados antes de confirmar exatamente qual operacao sera feita.

### Proximo passo recomendado

1. Abrir uma nova task em `D:\xampp\htdocs\futstats-app`.
2. Ler esta secao `Atualizacao de handoff em 2026-08-26`.
3. Validar o Supabase MCP com a consulta nao destrutiva obrigatoria.
4. Usar `execute_sql` apenas para conferir o ultimo fluxo salvo pelo usuario.
5. Validar se `match_players`, `match_players_positions` e `match_staff` foram preenchidas corretamente.
6. Se a persistencia estiver correta, continuar removendo dependencias fakes da operacao ao vivo.
7. Se a persistencia estiver incorreta, corrigir o fluxo `TeamPreMatchSelectionScreen` -> `TeamPreMatchLineupScreen` -> `save_match_lineup`.

Consultas sugeridas para validacao na nova task:

```sql
select m.id, m.scheduled_match_id, m.home_team_id, m.status, m.starters_count, m.created_at, m.updated_at
from public.matches m
order by m.updated_at desc nulls last, m.created_at desc
limit 5;
```

Depois de identificar o `match_id` correto:

```sql
select mp.id, mp.match_id, mp.team_id, mp.team_member_id, mp.player_id, mp.shirt_number,
       mp.is_starter, mp.is_goalkeeper, mp.initial_court_x, mp.initial_court_y,
       mp.created_at, mp.updated_at
from public.match_players mp
where mp.match_id = '<MATCH_ID>'
order by mp.is_starter desc, mp.is_goalkeeper desc, mp.shirt_number;
```

```sql
select mpp.id, mpp.match_player_id, mpp.modality_position_id, mpp.court_x, mpp.court_y, mpp.created_at
from public.match_players_positions mpp
join public.match_players mp on mp.id = mpp.match_player_id
where mp.match_id = '<MATCH_ID>'
order by mp.shirt_number;
```

```sql
select ms.id, ms.match_id, ms.team_id, ms.person_id, ms.staff_role, ms.created_at, ms.updated_at
from public.match_staff ms
where ms.match_id = '<MATCH_ID>'
order by ms.staff_role;
```

## Atualizacao de handoff em 2026-08-25

### Estado atual resumido

- A fase atual esta no fluxo operacional de partida, depois da pre-selecao e da escalacao de titulares.
- A tela de escalacao (`TeamPreMatchLineupScreen`) ja possui base de quadra reutilizavel com `PerspectiveCourt`, `CourtPlayerToken` e hook global `useResponsiveCourtLayout`.
- A tela de jogo ao vivo foi iniciada em:

```text
apps/mobile/src/features/teams/screens/TeamMatchLiveScreen.tsx
```

- O atalho temporario de desenvolvimento foi criado em:

```text
apps/mobile/src/config/devMatchLiveShortcut.ts
```

- A tela pode ser acessada por URL com:

```text
http://localhost:8081/?screen=matchLive
```

- O `AppRoot.tsx` ja reconhece o forced screen `team-match-live` e usa o time fake/de desenvolvimento quando `screen=matchLive`.
- `TeamMatchLiveScreen.tsx` e `devMatchLiveShortcut.ts` ainda aparecem como arquivos novos/untracked no Git.

### Tela TeamMatchLiveScreen

Estado visual atual:

- header/placar superior em construcao, com nomes, escudos, cronometro, placar, faltas e periodo;
- a faixa inferior do placar foi simplificada manualmente com `View + skewX`, porque o uso generico de `DiagonalBand` estava dificultando o ajuste fino;
- o padrao visual de inclinacao do app continua sendo `9deg`;
- a quadra reutiliza `PerspectiveCourt`;
- os tokens em quadra reutilizam `CourtPlayerToken`;
- a timeline/grafico de pressao ainda e preview visual local, sem filtros funcionais e sem payload real;
- o botao `Reservas` fica na parte inferior e abre tray com reservas.

Validacao local recente:

```cmd
cd D:\xampp\htdocs\futstats-app\apps\mobile
npm.cmd run typecheck
```

Resultado: passou antes da ultima pausa.

### Dados fakes da tela ao vivo

Estado do arquivo `devMatchLiveShortcut.ts`:

- antes da pausa, os dados ainda eram fakes locais;
- `starters` e `reserves` estavam com `avatarUrl: null`, por isso os jogadores nao exibiam fotos reais;
- foi iniciada uma tentativa de organizar os atletas do segundo quadro do Old'Dogs em listas de titulares e reservas, mas a tarefa foi interrompida antes de validar o resultado final;
- antes de continuar, revisar esse arquivo e confirmar se a alteracao parcial deve ser mantida, ajustada ou revertida manualmente.

Objetivo imediato:

- buscar no Supabase os jogadores reais do segundo quadro do time Old'Dogs;
- escolher 5 titulares para a quadra;
- colocar os demais jogadores do segundo quadro como reservas;
- preencher `avatarUrl`, `displayName`, `jerseyNumber`, `positionLabels`, `memberId` e, para titulares, `courtX`, `courtY`, `quadrant` e `isGoalkeeper` quando aplicavel.

### Payload de eventos e timeline de pressao

Foi validado na documentacao que existe schema conceitual para eventos da partida:

- `docs/Implementation/Database/Table_Spec_match_events.md`;
- `docs/Implementation/API/Endpoint_Detail_Matches.md`;
- `docs/Implementation/Services/Match_Service_Spec.md`;
- `docs/Frontend/Match_Operation_Reusables.md`;
- `docs/Frontend/Screens/Lineup_And_Live_Operation.md`.

Resumo do contrato documentado:

- tabela futura: `match_events`;
- endpoint conceitual de escrita: `POST /api/v1/matches/{matchId}/events`;
- endpoint conceitual de leitura da timeline: `GET /api/v1/matches/:match_id/momentum`;
- tipos relevantes para a timeline:
  - `SHOT`;
  - `GOAL`;
  - `FOUL`;
  - `SAVE`;
  - `DRIBBLE`;
  - `PASS`, previsto, mas nao obrigatorio no grafico inicial.

Campos principais do evento:

- `event_type`;
- `participant_side`;
- `context_side`;
- `completion_stage`;
- `period_phase`;
- `clock_second`;
- `event_order`;
- `primary_match_player_id`;
- `secondary_match_player_id`;
- `primary_match_opponent_player_id`;
- `secondary_match_opponent_player_id`;
- `marking_failure_match_player_id`;
- `origin_x` / `origin_y`;
- `target_x` / `target_y`;
- `body_part`;
- `shot_outcome`;
- `save_difficulty`;
- `metadata`.

Decisao atual:

- usar esse schema documentado para montar dados fakes de eventos agora;
- nao criar migration de `match_events` nesta etapa;
- o grafico deve consumir uma leitura derivada/pronta, nao eventos crus como fonte definitiva no frontend;
- nuances ainda nao consolidadas, como falta cometida/sofrida, podem entrar inicialmente em `metadata`.

### Supabase MCP

Estado nesta task:

- as ferramentas `mcp__supabase.*` nao estao disponiveis nesta task aberta;
- o CLI local foi validado pelo usuario com:

```cmd
codex mcp list
```

- resultado informado pelo usuario:

```text
supabase ... enabled OAuth
```

- isso confirma que o MCP esta configurado no CLI, mas a task atual nao carregou as ferramentas porque MCPs sao carregados na abertura da task.

Ferramentas esperadas na nova task:

- `mcp__supabase.execute_sql`;
- `mcp__supabase.apply_migration`;
- `mcp__supabase.get_advisors`;
- `mcp__supabase.list_migrations`.

Consulta obrigatoria de validacao:

```sql
select current_database() as database_name, current_user as current_user;
```

Resultado esperado:

```text
database_name = postgres
current_user = postgres
```

### Proximo passo recomendado

1. Abrir nova task no projeto `D:\xampp\htdocs\futstats-app` para carregar o Supabase MCP.
2. Validar as ferramentas MCP e executar somente a consulta nao destrutiva.
3. Ler esta secao `Atualizacao de handoff em 2026-08-25`.
4. Usar `mcp__supabase.execute_sql` somente para consultas de leitura do elenco real do Old'Dogs.
5. Buscar o squad Futsal/Geral/Masculino do Old'Dogs e os jogadores do `SECOND_FRAME`.
6. Atualizar `devMatchLiveShortcut.ts` com dados fakes melhores para a tela ao vivo, usando fotos reais quando existirem.
7. Depois disso, evoluir o payload fake da timeline de pressao seguindo o schema documentado de `match_events`.

Continuam proibidos:

- `supabase db push`;
- `supabase migration repair` sem confirmacao explicita;
- aplicar migrations ou alterar dados antes de confirmar exatamente qual operacao sera feita.
### Documentacao atualizada nesta retomada

Tambem foram alinhados em 2026-08-25:

- `docs/Release_1_0/Current_Project_Status.md`;
- `docs/Frontend/Screens/Lineup_And_Live_Operation.md`;
- `docs/Frontend/Match_Operation_Reusables.md`;
- `docs/Implementation/Match_Operation_Technical_Contract.md`;
- `docs/Product/Product_Roadmap.md`;
- `docs/Release_1_0/Open_Issues.md`;
- `docs/Release_1_0/Source_of_Truth_Map.md`.

## Atualizacao de handoff em 2026-08-05

### Estado atual resumido

- O Supabase MCP foi validado nesta task.
- Ferramentas confirmadas na task:
  - `mcp__supabase.execute_sql`;
  - `mcp__supabase.apply_migration`;
  - `mcp__supabase.get_advisors`;
  - `mcp__supabase.list_migrations`.
- Consulta nao destrutiva executada:

```sql
select current_database() as database_name, current_user as current_user;
```

Resultado:

```text
database_name = postgres
current_user = postgres
```

- Nao foi usado `supabase db push`.
- Nao foi usado `supabase migration repair`.

### Migrations aplicadas remotamente em 2026-08-05

Foram aplicadas via Supabase MCP:

- `20260803206000_include_attendance_member_frames_in_schedule_cards.sql`;
- `20260803207000_create_team_contacts.sql`;
- `20260805103000_include_opponent_contact_in_schedule_cards.sql`.

Efeitos principais:

- `get_team_scheduled_matches` retorna `attendance_groups[*].response_status` e `attendance_groups[*].frame_types`;
- foram criadas `team_contacts`, `team_contact_squads` e RPCs de contato do time;
- `get_team_scheduled_matches` passou a retornar `opponent_summary.contact` quando o adversario e um time do app com contato ativo compativel com modalidade/categoria/genero do compromisso.

### Contato do time e contato do adversario

Estado atual:

- `TeamSettingsScreen` permite cadastrar/editar contato real do time;
- o telefone do contato usa a mesma mascara/padrao da criacao de login;
- a selecao de contexto do contato reutiliza o conceito da configuracao de tecnico, mas sem quadro: cada selecao vira `team_squad_id`;
- a lista de contatos usa `PersonAvatarSummary` e badges inteligentes por contexto;
- o modal de detalhes do proximo jogo mostra o contato do adversario quando existe `opponent_summary.contact`;
- quando nao existe contato compativel, mostra `Nao existe um contato configurado para o time.`;
- o card do contato do adversario possui:
  - icone no titulo;
  - botao interno de conversa desabilitado/placeholder;
  - botao `WhatsApp` que abre `https://wa.me/<telefone>` com mensagem inicial quando o telefone for valido.

Contato validado no remoto:

- `Old'Dogs F. C.` possui contato ativo `Bruno Paula`;
- o contato esta vinculado a contextos reais do time, incluindo Futsal Adulto Masculino;
- o jogo Vila Uniao x Old'Dogs consegue receber esse contato pela leitura de agenda.

### Agenda, proximo jogo e pre-jogo

Mudancas de front:

- o menu rapido fixo da Agenda foi removido;
- a criacao/agendamento permanece no header para gestores;
- o card de proximo jogo da Agenda, o modal de detalhes e o card de proximo jogo da tela do time usam ponto de entrada `Pre-jogo`;
- `Pre-jogo` substitui o rotulo anterior `Iniciar partida`, porque representa a etapa anterior ao apito inicial;
- o fluxo real ainda nao foi implementado: o botao abre apenas preview.

Regra central de visibilidade do `Pre-jogo`:

- admin global do app ve sempre;
- em desenvolvimento, gestores do time e tecnico configurado para o quadro veem sempre;
- em producao, gestores do time e tecnico configurado para o quadro veem apenas no dia do evento.

Arquitetura:

- regra centralizada em `apps/mobile/src/features/teams/utils/matchOperationEntryPoint.ts`;
- `TeamScheduleItem` passou a expor `matchDate` para a regra de dia do evento;
- hooks atuais:
  - `team-schedule-button-hero-pre-match`;
  - `team-schedule-details-button-pre-match`;
  - `team-profile-card-next-match-button-pre-match`.

### Card de proximo jogo da tela do time

Estado atual:

- `team-profile-card-next-match` agora usa dados reais do proximo compromisso via `get_team_scheduled_matches`;
- o card reutiliza `ScheduledMatchSummary`, o mesmo componente da Agenda;
- os escudos usam `matchupImageSize={108}` para manter o tamanho visual alinhado ao card da Agenda;
- fallback correto quando nao existe jogo: `Nenhum jogo agendado`;
- nao criar adversario/data falsos no fallback.

### Validacao local

Depois das alteracoes de front e docs, a validacao local usada foi:

```cmd
cd D:\xampp\htdocs\futstats-app\apps\mobile
npm.cmd run typecheck
```

Resultado: passou.

### Proximo passo recomendado

1. Validar visualmente no app:
   - card `Proximo jogo` da tela do time;
   - modal de detalhes da Agenda;
   - card de contato do adversario;
   - botao `Pre-jogo` nos tres pontos.
2. Implementar o fluxo real de `Pre-jogo`:
   - formalizacao de presentes por quadro;
   - confirmacao de escala;
   - ponte controlada para `POST /scheduled-matches/:id/create-match`.
3. Persistir as acoes restantes da Agenda:
   - editar;
   - cancelar.

Continuam proibidos `supabase db push` e `supabase migration repair` sem plano explicito e confirmacao.

## Atualizacao de handoff em 2026-08-04

> Nota: esta secao foi mantida como historico da retomada. O estado operacional atual esta na atualizacao de 2026-08-05 acima.

### Estado atual resumido

- A Agenda deixou de ser apenas visual/mockada e passou a consumir o RPC `get_team_scheduled_matches` via `teamScheduleService`.
- Foi criado e validado um agendamento real entre Old'Dogs F.C. e Vila Uniao para 2026-08-08 as 10:00, com status `RELEASED_TO_TEAM`.
- Foram criados dados operacionais de Vila Uniao para teste: 16 jogadores sem avatar, divididos em 8 por quadro, com nomes, apelidos parcialmente ausentes, posicoes, perna favorita e configuracao de quadro.
- Foi criada pessoa tecnica para Vila Uniao, configurada como tecnico dos dois quadros.
- O criador Denis foi corrigido/validado como presidente operacional de Vila Uniao por meio de sincronizacao para `team_squad_staff_assignments`.
- O fluxo de confirmar presenca passou a persistir resposta via RPC `respond_scheduled_match_attendance(uuid, attendance_response_status, jsonb)` e a reidratar a agenda depois de salvar.
- A cobranca de presenca envia notificacoes apenas para pendentes/talvez com `recipient_user_id`; jogadores operacionais sem usuario vinculado continuam contando como pendentes, mas nao recebem notificacao push/in-app individual.
- O limite de cobranca e temporal: cooldown minimo de 5 minutos em producao quando publicado. Nao existe limite de 5 notificacoes.

### Agenda, detalhes e notificacoes

- Foi criado o componente reutilizavel `ScheduledMatchSummary` em `apps/mobile/src/features/teams/components/schedule/ScheduledMatchSummary.tsx`.
- O componente separa visualmente:
  - confronto com escudos e nomes;
  - bloco de data/status/local;
  - chips inteligentes de modalidade, categoria, genero e quantidade de quadros;
  - barra/legendas opcionais de presenca.
- Chips inteligentes:
  - modalidade aparece quando ha mais de uma modalidade configurada ou quando a partida usa modalidade fora do padrao do time;
  - quantidade de quadros aparece apenas quando difere da configuracao do contexto;
  - categoria/genero aparecem quando ha ambiguidade real no contexto configurado.
- O card de proximo jogo da Agenda usa `ScheduledMatchSummary`.
- O modal de cobranca de presenca em Notificacoes usa `ScheduledMatchSummary` e o botao principal redireciona para a Agenda.
- O modal de detalhes da Agenda foi redesenhado para usar o mesmo layout do card de proximo jogo.
- No modal de detalhes:
  - gestores veem card de contato do adversario;
  - todos veem lista de presencas por quadro;
  - a lista de presencas usa abas `1o quadro` / `2o quadro`, seguindo o padrao da tela de elenco;
  - todos veem botoes `Responder` e `Confirmar`;
  - gestores veem `Editar` e `Cancelar`.
- A lista de presencas tenta usar `frame_types` vindo da agenda. Enquanto a migration remota nova nao for aplicada, o front usa fallback pela configuracao real do elenco (`fetchTeamRoster`, `playerFrameContextsBySquadId`, `staffFrameAssignmentsBySquadId` e quadro padrao por modalidade).
- `npm.cmd run typecheck` passou apos as alteracoes de Agenda, detalhes, presenca e notificacoes.

### RPCs e migrations de agenda/notificacao aplicadas remotamente

As seguintes migrations/RPCs foram aplicadas remotamente via MCP antes da falha atual de OAuth:

- `create_push_notification_outbox`;
- `lock_notification_push_outbox_policies`;
- `schedule_notification_push_processor`;
- `rate_limit_attendance_reminders`;
- `enrich_attendance_reminder_notifications`;
- `respond_scheduled_match_attendance`;
- `drop_legacy_attendance_response_rpc`.

O Edge Function `process-notification-push` esta deployado e o cron remoto com `pg_cron` + `pg_net` + Vault ja havia sido configurado em 2026-08-03.

### Migration local pendente para enriquecer presencas por quadro

Arquivo local preparado:

```text
supabase/migrations/20260803206000_include_attendance_member_frames_in_schedule_cards.sql
```

Objetivo:

- evoluir `get_team_scheduled_matches` para incluir, em cada integrante de `attendance_groups`:
  - `response_status`;
  - `frame_types`.

Status:

- nao aplicada remotamente nesta task porque o Supabase MCP passou a retornar `OAuth authorization required`.
- O front ja possui fallback por dados do elenco, mas a migration deve ser aplicada para deixar o contrato da agenda completo e independente de chamada extra ao elenco.

### Contato do time

Foi criado o primeiro pacote local para cadastro de contatos operacionais do time.

Arquivos locais:

- `apps/mobile/src/features/teams/services/teamContactsService.ts`;
- alteracoes em `apps/mobile/src/features/teams/screens/TeamSettingsScreen.tsx`;
- `supabase/migrations/20260803207000_create_team_contacts.sql`.

Modelo proposto:

- `team_contacts` guarda o contato operacional:
  - pode ter `person_id` e `user_id`, quando o contato e uma pessoa/user do app;
  - tambem aceita contato externo/manual apenas com nome, telefone e e-mail opcional;
  - telefone e obrigatorio porque e o dado operacional principal.
- `team_contact_squads` vincula o contato aos contextos reais do time via `team_squad_id`.

RPCs locais criadas na migration:

- `search_team_contact_candidates(p_team_id uuid, p_query text)`;
- `get_team_contacts(p_team_id uuid)`;
- `save_team_contact(p_team_id uuid, p_contact_id uuid, p_payload jsonb)`;
- `archive_team_contact(p_team_id uuid, p_contact_id uuid)`.

Front implementado:

- Card `Contato do time` na tela de configuracoes do time.
- Lista contatos com `PersonAvatarSummary`.
- Badges inteligentes de contexto:
  - `Todos os contextos` quando cobre todos os squads ativos;
  - apenas modalidade quando cobre todos os squads daquela modalidade;
  - modalidade + categoria quando cobre todos os generos daquela categoria;
  - modalidade + categoria + genero quando precisa diferenciar.
- Modal de cadastro/edicao:
  - campo `Nome do contato` busca por nome, apelido, `search_name`, username e display name dentro da base do time;
  - se selecionar pessoa com `user_id`, preenche telefone/e-mail disponiveis e permite alteracao;
  - se selecionar pessoa sem user, preenche o nome/person;
  - se nao selecionar ninguem, o contato permanece manual/externo;
  - filtros inteligentes de modalidade/categoria/genero mostram apenas niveis com mais de uma opcao real.
- Os botoes circulares de adicionar na tela de configuracoes foram padronizados via componente local `AddCircleButton`.
- `npm.cmd run typecheck` passou apos a implementacao.

Status:

- A busca do modal ainda nao funciona contra o remoto porque a migration `20260803207000_create_team_contacts.sql` nao foi aplicada.
- Nao aplicar via `supabase db push`.
- Quando o MCP voltar, aplicar explicitamente apenas a migration `create_team_contacts` ou seu SQL equivalente via `mcp__supabase.apply_migration`.

### Estado atual do Supabase MCP em 2026-08-04

- A CLI local foi autenticada com sucesso via `npx supabase login`.
- O projeto foi linkado com sucesso:

```text
project_ref: vjivzajsnbhunnbacrgh
name: futstats-app
```

- Mesmo apos login CLI e reautorizacao informada no Codex, as ferramentas MCP desta task continuam falhando com:

```text
OAuth authorization required
```

- Falharam tanto `mcp__supabase.list_migrations` quanto `mcp__supabase.get_project_url`.
- Conclusao operacional: a CLI esta autenticada, mas o OAuth do conector MCP dentro da task nao foi atualizado.

### Proxima task recomendada

1. Abrir nova task no projeto `D:\xampp\htdocs\futstats-app`.
2. Confirmar que as ferramentas MCP aparecem:
   - `mcp__supabase.execute_sql`;
   - `mcp__supabase.apply_migration`;
   - `mcp__supabase.get_advisors`;
   - `mcp__supabase.list_migrations`.
3. Rodar apenas a consulta nao destrutiva:

```sql
select current_database() as database_name, current_user as current_user;
```

4. Aplicar explicitamente, via `mcp__supabase.apply_migration`, as migrations locais pendentes:
   - `20260803206000_include_attendance_member_frames_in_schedule_cards.sql`;
   - `20260803207000_create_team_contacts.sql`.
5. Validar que:
   - `get_team_scheduled_matches` retorna `attendance_groups[*].frame_types`;
   - `get_team_contacts` existe;
   - `search_team_contact_candidates` retorna integrantes do time quando buscados por nome/apelido/username.
6. Retomar o fluxo visual do `Contato do time` na tela de configuracoes e validar cadastro real.

Nao rodar `supabase db push`. Nao rodar `supabase migration repair` sem plano e confirmacao explicita. Nao aplicar dados de teste sem confirmar a operacao.

## Atualizacao de handoff em 2026-08-03

> Nota: esta secao foi mantida como historico. Decisoes e pendencias que mudaram depois foram consolidadas na atualizacao de 2026-08-05 acima.

### Estado atual resumido

- A fase 6 de consolidacao de historico permanece considerada fechada funcionalmente: notificacoes, fluxo de consolidar historico, area administrativa de consolidacoes, rollback e permissoes front de admin foram validados.
- O perfil de integrante permanece bom por enquanto como modal; nao virou prioridade evoluir para tela dedicada.
- A prioridade atual voltou para Agenda, agendamento e criacao de partida operacional.
- A tela Agenda ja existe no app e esta em estado visual/interativo, mas ainda precisa ser ligada aos dados reais de `scheduled_matches`, `match_attendance_responses` e `matches`.
- A fundacao de banco de agenda + partida aplicada em 2026-08-01 continua sendo a base correta: `scheduled_matches` representa agenda oficial, `matches` representa partida operacional e ha ponte explicita entre as duas.

### Push notifications em 2026-08-03

- O canal in-app continua baseado em `public.notifications`.
- Push foi implementado como projecao complementar via `user_push_tokens`, `notification_push_outbox` e Edge Function `process-notification-push`.
- Migrations remotas aplicadas via MCP:
  - `create_push_notification_outbox`;
  - `lock_notification_push_outbox_policies`.
- A Edge Function `process-notification-push` foi deployada no projeto `vjivzajsnbhunnbacrgh`, com `verify_jwt=false` e protecao por `PUSH_PROCESSOR_SECRET`.
- O app mobile registra token Expo apos login usando `upsert_my_push_token`, configura canal Android com som padrao e envia o usuario para Notificacoes quando um push e tocado.
- `send_scheduled_match_attendance_reminders` foi evoluida para criar notificacoes por `create_notification(...)`, que agora tambem enfileira push.
- A cobranca de presenca tem cooldown de 5 minutos quando o agendamento esta `RELEASED_TO_TEAM` e o app envia `enforce_rate_limit = true`; em build dev o app envia `enforce_rate_limit = false` para nao bloquear testes.
- Validacao transacional com rollback confirmou que um `MATCH_REMINDER` gera outbox e que `claim_notification_push_outbox` retorna token ativo quando o usuario tem token registrado.
- Cron remoto configurado em 2026-08-03:
  - migration remota `schedule_notification_push_processor`;
  - extensoes `pg_cron` e `pg_net` instaladas;
  - Vault secrets `push_processor_url` e `push_processor_secret` criados/atualizados;
  - job `process-notification-push-every-minute` ativo com schedule `* * * * *`;
  - chamada manual via `net.http_post` retornou HTTP 200 com `{"claimed":0,"results":[]}`.
- O valor real de `push_processor_secret` nao foi registrado em arquivo local. A migration local `20260803202000_schedule_notification_push_processor.sql` documenta o agendamento e assume que os secrets do Vault ja existem no ambiente.

### Supabase MCP

- A recuperacao do MCP foi refeita pela documentacao operacional.
- O CLI local voltou a listar o servidor `supabase` como `enabled OAuth` para o projeto `vjivzajsnbhunnbacrgh`.
- O erro de autorizacao `resource: Invalid input: expected string, received array` foi associado a configuracao com `oauth_resource`; nao usar `oauth_resource` para este MCP.
- Em PowerShell, se `codex.cmd` quebrar a URL no `&features`, usar o binario Node do Codex diretamente, conforme `docs/Operations/Supabase_MCP_Recovery.md`.
- A proxima task ainda deve confirmar se as ferramentas aparecem na propria task:
  - `mcp__supabase.execute_sql`;
  - `mcp__supabase.apply_migration`;
  - `mcp__supabase.get_advisors`;
  - `mcp__supabase.list_migrations`.
- Depois disso, rodar apenas a consulta nao destrutiva:

```sql
select current_database() as database_name, current_user as current_user;
```

### Agenda implementada no front

- `TeamScheduleScreen` foi criada e ligada ao fluxo do time.
- O atalho de Agenda no perfil do time abre a tela de agenda do time.
- A tela usa o mesmo padrao estrutural da tela do time:
  - header de contexto do time;
  - filtros por modalidade, categoria e genero;
  - menu rapido abaixo do header;
  - rolagem em dois estagios via layout compartilhado do perfil do time.
- O menu rapido fica visivel apenas para gestores e contem:
  - `Agendar`;
  - `Cobrar`;
  - `Criar partida`.
- A permissao de gestor no front usa `isCurrentUserTeamManager(teamId)` em `teamService`, considerando presidencia e diretoria.

### Card de proximo jogo

- O card foi redesenhado para mostrar o confronto com:
  - nome do time;
  - escudo em losango;
  - `x`;
  - escudo do adversario;
  - nome do adversario.
- O card possui barra/resumo de presenca e botoes em grid:
  - `Cobrar presenca`, visivel apenas para gestores;
  - `Detalhes`;
  - `Responder`;
  - `Confirmar`.
- `Confirmar` muda o estado visual para `Confirmado`, sem mensagem textual separada.
- `Responder` abre modal com opcoes como `Talvez`, `Nao vou`, `Lesionado` e `Vou, mas nao vou jogar`; quando uma opcao e selecionada, o botao assume texto, icone e cor da opcao.
- `Detalhes` abre modal com informacoes do jogo, contato do adversario para gestores, resumo/lista de respostas e acoes de editar/cancelar para gestores.
- `Cobrar presenca` abre fluxo visual de cobranca de presenca para a partida especifica; ainda precisa de backend/notificacao real.

### Localidade e busca de times

- A decisao atual e nao usar `Zona/regiao` como campo principal.
- A localidade do time deve usar estado, cidade e bairro.
- Bairro e suficiente para inferir uma geolocalizacao aproximada e melhorar busca por raio.
- Quando o time tiver quadra principal com localizacao/endereco confiavel, ela deve ser a melhor referencia; quando nao tiver, usar localidade do time.
- A busca por bairro precisa filtrar bairros/localidades, evitando sugerir ruas como resultado principal.
- A validacao remota da migration/localidade/geolocalizacao deve ser feita na proxima task com MCP ativo antes de assumir estado remoto definitivo.

### Ajustes visuais recentes

- A Agenda foi ajustada para seguir o padding lateral do conteudo da tela do time: o scroll externo nao aplica padding horizontal global; o conteudo interno recebe largura maxima e padding padronizado.
- A altura do menu rapido da Agenda foi estabilizada para evitar corte do card na rolagem.
- O color picker do editor de tema foi evoluido para uma experiencia mais completa, com campo hexadecimal e botao de copiar codigo.
- A troca de escudo nas configuracoes de time foi investigada no fluxo visual de preview/salvar; se voltar a falhar, priorizar a persistencia do upload/token antes de mexer no componente visual.

### Proxima task recomendada

1. Validar ferramentas MCP disponiveis na task nova e executar somente a consulta nao destrutiva de conexao.
2. Validar no banco se Old Dog e Vila Uniao existem e se as tabelas/RPCs de agenda estao prontas para criar um agendamento entre times do app.
3. Criar ou validar um agendamento real entre Old Dog e Vila Uniao.
4. Trocar os mocks da Agenda por leitura real de `scheduled_matches` e respostas de presenca.
5. Ligar os botoes `Confirmar`, `Responder`, `Cobrar presenca`, `Editar` e `Cancelar` nas RPCs/servicos corretos.

Nao rodar `supabase db push`. Nao rodar `supabase migration repair` sem plano e confirmacao explicita. Nao aplicar migrations nem alterar dados antes de confirmar exatamente qual migration ou operacao sera executada.

## Atualizacao de estado em 2026-07-30

### Estado atual resumido

- Supabase MCP voltou a funcionar e foi usado para aplicar migrations recentes.
- `npm.cmd run typecheck` em `apps/mobile` passou apos a ultima rodada de alteracoes.
- O projeto esta na fase 6, com consolidacao de historico validada de ponta a ponta em banco e front.
- A prioridade imediata mudou para agenda + partida operacional, preservando a ponte entre `scheduled_matches` e `matches`.

### Atualizacao de fechamento em 2026-08-01

- Checklist manual da fase 6 foi confirmado como funcionando nos perfis alvo.
- Hardening inicial de grants/search_path foi aplicado via Supabase MCP como `harden_public_rpc_grants_phase_6`, version remota `20260801173103`.
- Validacao do MCP retornou `current_database = postgres` e `current_user = postgres`.
- `npm.cmd run typecheck` em `apps/mobile` passou apos a aplicacao.
- Proximo bloco executavel: servicos e telas de agenda + partida operacional, com `scheduled_matches` como agenda oficial, `matches` como partida operacional e ponte explicita entre os dois.
- Fundacao de banco aplicada via Supabase MCP: arquivo local de referencia `supabase/migrations/20260801190000_create_schedule_match_foundation.sql`, documentado em `docs/Implementation/Schedule_Match_Foundation_Package.md`.
- O remoto registra esse pacote em cinco migrations MCP `create_schedule_match_foundation_*`; nao reaplicar o arquivo local por `db push` sem reconciliar o historico.
- Continuam proibidos `supabase db push` e `supabase migration repair` sem plano explicito de reconciliacao.

### Atualizacao de agenda + partida em 2026-08-01

- A migration local `20260801190000_create_schedule_match_foundation.sql` foi aplicada remotamente em cinco partes via Supabase MCP:
  - `20260801185825` - `create_schedule_match_foundation_schema`;
  - `20260801185840` - `create_schedule_match_foundation_policies`;
  - `20260801185916` - `create_schedule_match_foundation_schedule_rpcs`;
  - `20260801190006` - `create_schedule_match_foundation_management_rpcs`;
  - `20260801190043` - `create_schedule_match_foundation_match_rpcs`.
- A validacao remota confirmou `local_opponents`, `scheduled_matches`, `match_attendance_responses` e `matches`.
- A validacao remota confirmou os 11 enums novos, RLS ativo, policies criadas, grants publicos bloqueados e `authenticated` liberado apenas nas RPCs publicas.
- A helper interna `resolve_schedule_opponent` ficou sem `EXECUTE` para `authenticated`, `anon` e `public`.
- `npm.cmd run typecheck` em `apps/mobile` passou apos a aplicacao.
- Nao foi usado `supabase db push` nem `supabase migration repair`.

### Perfil e configuracoes do usuario

- O botao Perfil da barra inferior abre menu rapido com `Perfil` e `Sair do app`.
- `UserProfileScreen` e uma tela completa do usuario, com header/menu/rolagem em dois estagios no mesmo padrao da tela do time.
- `UserRequestsScreen` lista as solicitacoes abertas pelo usuario e permite cancelar pendencias.
- `UserSettingsScreen` foi refeito para seguir o layout de `TeamSettingsScreen`.
- Cards atuais em `UserSettingsScreen`: Identidade, Contato, Publicacoes, Cores de tema, Consolidacoes de historico e Seguidores/seguindo.
- Identidade salva avatar, nome completo, apelido, usuario, genero e data de nascimento.
- Contato salva telefone e mostra e-mail como campo bloqueado.
- Publicacoes ainda e majoritariamente estrutural/placeholder para preferencias futuras.
- Data de nascimento usa mascara `00/00/0000`; telefone usa mascara `(00)00000-0000`.

### Migrations recentes de usuario/tema

- `20260729190000_add_user_theme_overrides.sql`
  - adiciona origem de tema copiada de time e overrides pessoais `ui_*` em `user_preferences`.
- `20260730103000_save_current_user_profile_settings.sql`
  - adiciona `persons.birth_date`;
  - cria `save_current_user_profile_settings(jsonb)`;
  - permite ao usuario autenticado salvar perfil proprio em `persons`, `users` e avatar temporario.
- `20260730104500_drop_unused_persons_birth_date_index.sql`
  - remove o indice `idx_persons_birth_date`, que gerava advisor de indice nao utilizado.

### Consolidacao de historico

- O fluxo deve ser iniciado por Perfil > Configurar > Consolidar historico.
- A busca global da barra inferior nao deve ser usada para abrir solicitacao de historico.
- A busca deve selecionar primeiro um time e depois uma pessoa dentro do time.
- Pessoas com usuario vinculado tambem podem aparecer na busca, para suportar consolidacao entre contas duplicadas.
- A solicitacao pendente duplicada para o mesmo solicitante/time/origem deve ser bloqueada.
- O solicitante pode cancelar enquanto estiver pendente.
- Rejeicao registra quem rejeitou, quando e motivo opcional.
- Aprovacao executa merge auditavel e preserva os dados cadastrais do destino canonico.
- Rollback administrativo ja existe via RPC e UI operacional, com area administrativa de consolidacoes validada.

### Regras de presidencia e admin

- Todo time criado deve ter seu criador como presidente.
- Presidencia e global para o time: tem acesso a todas as modalidades, categorias, generos e quadros.
- Diretoria e comissao seguem por squad/categoria quando aplicavel.
- `user_team_roles` deve ser tratado como legado/apoio; a leitura operacional atual deve usar `team_squad_staff_assignments` e `team_squad_staff_frame_assignments`.
- Marcio e admin global do app (`app_admins` / `is_app_admin()`), com bypass para leituras e operacoes sensiveis previstas.

### Pendencias recomendadas para retomar

1. Implementar servicos e telas de agenda + partida sobre a fundacao de banco ja aplicada.
2. Manter o perfil do integrante como modal por enquanto; o estado atual foi considerado suficiente.
3. Revisar RLS/advisors e grants sensiveis como hardening separado.
4. Tratar reconciliacao do historico remoto/local de migrations como tarefa separada.
5. Depois disso, seguir para operacao de partida/estatistica sobre `matches`.

## Atualizacao de estado em 2026-07-28

O Supabase MCP voltou a ficar operacional nesta task e foi usado para aplicar migrations e validar schema.

### Migrations aplicadas depois da ultima atualizacao

- `20260727153000_allow_quick_roster_operational_staff.sql`
- `20260727172000_save_team_roster_member_config_positions.sql`
- `20260727183000_create_team_squad_staff_frame_assignments.sql`
- `20260727190000_link_join_request_head_coach_frame_assignments.sql`
- `20260727193000_save_team_roster_member_head_coach_frames.sql`
- `20260728020000_save_team_roster_player_frame_positions.sql`
- `20260728033000_save_team_roster_member_jersey_numbers.sql`
- `20260728043000_save_team_roster_member_frame_jersey_numbers.sql`
- `20260728050000_add_player_committee_approval_mode_enum.sql`
- `20260728062000_save_team_roster_member_operational_identity.sql`

Tambem foi aplicada a migration remota curta `revoke_internal_team_roster_member_config_core`, removendo `EXECUTE` da funcao interna `save_team_roster_member_config_core_20260728_frame_jersey` para `public`, `anon` e `authenticated`.

### Estado funcional atual do bloco de elenco

- Elenco le dados reais via `fetchTeamRoster`.
- Atletas sao filtrados por modalidade, categoria e genero configurados no time.
- Atletas sao renderizados por quadro com base em `team_squad_player_frame_assignments`.
- Posicoes e numero de camisa sao por quadro.
- A ordenacao do elenco usa setor tatico: goleiro, defesa, meio/ala e ataque/pivo.
- A cor visual do avatar do atleta e derivada das posicoes e mesclada quando houver mais de um setor.
- `PersonAvatarSummary` virou componente compartilhado para listas, cards e modais de pessoa.
- Tecnico por quadro usa `team_squad_staff_frame_assignments` com `staff_function = HEAD_COACH`.
- Tecnicos podem ser exibidos ao final da lista do quadro.
- O modal `Configurar integrante` tem `view` e `edit`.
- Integrante operacional sem `user` pode ter avatar, nome completo e apelido editados no modal.
- Integrante com `user` vinculado nao pode ter identidade alterada pelo gestor nesse modal; a RPC tambem bloqueia essa alteracao.
- Trocar genero de atleta com vinculos incompatíveis abre confirmacao e limpa apenas o draft local ate salvar.
- Notificacoes de solicitacao resolvidas devem perder indicador visual de pendencia imediatamente no estado local.
- Aprovar solicitacao como comissao/tecnico sem atleta nao deve exigir configuracao de jogador.

### Validacoes recentes

- `npm.cmd run typecheck` em `apps/mobile` passou.
- Consulta de grants confirmou:
  - `save_team_roster_member_config` executavel por `authenticated` e nao por `anon`;
  - `save_team_roster_member_config_core_20260728_frame_jersey` nao executavel por `anon` nem por `authenticated`.
- Advisors do Supabase ainda mostram avisos amplos preexistentes de funcoes SECURITY DEFINER e search path, mas a funcao interna recem-renomeada deixou de aparecer como executavel.

### Pendencias importantes para a proxima task

- Concluido em 2026-07-28: o fluxo de aceite de solicitacao passou a coletar numero de camisa do atleta e persistir por quadro.
- Concluido em 2026-07-28: o campo visual de camisa da criacao rapida foi ligado ao destino correto (`team_squad_player_frame_assignments.default_jersey_number`).
- Migration aplicada: `20260728225348_persist_quick_and_join_request_frame_jersey.sql`.
- Concluido em 2026-07-29: busca local/global de pessoas e jogadores iniciada em `PersonPlayerSearchScreen`.
- Atualizado em 2026-07-29: a documentacao de reivindicacao foi evoluida de "claim de player" para "claim operacional de person", com merge de `player` apenas como subcaso esportivo.
- Regra atual da fase 6: dados ligados a diretoria, comissao, presidencia e tecnico por quadro devem ser consolidados via `team_members`, `team_squad_staff_assignments` e `team_squad_staff_frame_assignments`; dados esportivos devem ser consolidados via `team_players`, `team_squad_players`, `team_squad_player_frame_assignments` e `team_squad_player_frame_positions`.
- Concluido em 2026-07-29: Fase 1 da reivindicacao operacional aplicada no banco. Migrations `20260729120000_create_person_claim_schema.sql` e `20260729121000_add_person_claim_fk_indexes.sql`.
- Fase 1 criou `person_claim_requests`, `person_claim_request_notifications`, `person_claim_merges`, `person_claim_merge_items`, estados de merge em `persons`/`players`/`team_members` e indice unico de camisa por `team_squad_id + frame_type + default_jersey_number`.
- Validacoes da Fase 1: duplicidade de solicitacao pendente bloqueada; duplicidade de camisa no mesmo quadro bloqueada; FKs novas das tabelas de claim indexadas.
- Concluido em 2026-07-29: Fase 2 da reivindicacao operacional aplicada no banco. Migration `20260729123000_create_person_claim_request_rpcs.sql`, aplicada remotamente como `create_person_claim_request_rpcs`.
- Fase 2 criou RPCs de criacao, cancelamento, rejeicao e leitura de solicitacoes de claim:
  - `create_person_claim_request`
  - `cancel_person_claim_request`
  - `reject_person_claim_request`
  - `get_my_person_claim_requests`
  - `get_received_person_claim_requests`
  - `get_person_claim_request_detail`
- Validacoes da Fase 2: criacao/listagem, cancelamento e rejeicao passaram em testes transacionais com `rollback`, sem persistir dados de teste.
- Concluido em 2026-07-29: Fase 3 da reivindicacao operacional aplicada no banco. Migrations:
  - `20260729150000_approve_person_claim_requests.sql`, aplicada remotamente como `approve_person_claim_requests`.
  - `20260729152000_harden_approve_person_claim_gender_validation.sql`, aplicada remotamente como `harden_approve_person_claim_gender_validation`.
  - `20260729153000_fix_approve_person_claim_gender_enum_cast.sql`, aplicada remotamente como `fix_approve_person_claim_gender_enum_cast`.
- Fase 3 criou `approve_person_claim_request`, responsavel por aprovar solicitacao pendente e executar merge auditavel de `person`, `player` quando existir, `team_member`, `team_player`, atletas por categoria/quadro, posicoes por quadro, camisa por quadro, staff por categoria e tecnico por quadro.
- A aprovacao valida que o usuario autenticado e destinatario da notificacao, exige genero binario para merge esportivo e bloqueia origem esportiva incompatível com o genero da pessoa real.
- Validacao da Fase 3: aprovacao completa testada em transacao com `rollback`; a consulta posterior confirmou que nenhum registro de teste ficou persistido.
- Limite conhecido da Fase 3 naquele momento: fatos historicos de partida/estatisticas e rollback administrativo ainda precisavam de fase propria, embora a auditoria em `person_claim_merge_items` ja existisse.
- Concluido em 2026-07-29: integracao inicial das RPCs de claim no front.
- `PersonPlayerSearchScreen` envia `create_person_claim_request` para pessoas operacionais do time atual.
- `NotificationsScreen` mapeia notificacoes `TEAM_PERSON_CLAIM_REQUEST_CREATED`, `TEAM_PERSON_CLAIM_REQUEST_APPROVED` e `TEAM_PERSON_CLAIM_REQUEST_REJECTED`.
- O modal de notificacao de claim pendente chama `reject_person_claim_request` e `approve_person_claim_request`.
- O contador/estado de atencao considera claims pendentes recebidos.
- Concluido em 2026-07-29: criada a tela `UserProfileScreen` para a pessoa logada e vinculada ao botao `team-experience-bottom-bar-button-profile`.
- `UserProfileScreen` inclui as areas `Perfil`, `Minhas solicitacoes`, `Configuracoes` e `Sair do app`.
- `Minhas solicitacoes` usa `get_my_person_claim_requests(true)` e permite cancelar pendencias via `cancel_person_claim_request`.
- O botao Perfil da barra inferior deixou de executar logout diretamente; logout agora fica no item explicito `Sair do app`.
- Atualizacao posterior: `UserProfileScreen` foi refatorada para ser apenas o hub da conta; `Minhas solicitacoes` virou `UserRequestsScreen`, enquanto `Perfil` e `Configuracoes` abrem subtela/painel responsivo.
- Atualizacao posterior: a decisao visual mudou para menu rapido no botao Perfil da barra inferior. Esse menu mostra `Perfil` e `Sair do app`; `UserProfileScreen` passou a ser uma tela completa do usuario com header igual ao da tela do time, menu superior de acao rapida e rolagem em dois estagios.
- Atualizacao posterior: o modal de notificacao de claim passou a exibir comparativo entre solicitante real e cadastro/historico solicitado, usando `PersonAvatarSummary` e os dados sensiveis ja presentes no snapshot controlado da solicitacao.
- Concluido em 2026-07-29: camada de merge historico de partida preparada e aplicada. Migration `20260729170000_apply_person_claim_match_history_merge.sql`, aplicada remotamente como `apply_person_claim_match_history_merge`.
- A migration criou funcoes auxiliares, `apply_person_claim_match_history_merge` e o trigger `trg_person_claim_merges_apply_match_history` em `person_claim_merges`.
- O trigger reaponta `match_attendance_responses`, `match_staff`, `match_players`, `match_players_positions`, `match_events`, `match_goals`, `match_ratings` e `match_substitutions` quando essas tabelas existirem.
- Validacao remota: as tabelas de partida ainda nao existem no banco atual; dry-run da funcao retornou contadores zerados sem erro.
- Concluido em 2026-07-29: rollback administrativo de consolidacao de claim aplicado. Migration `20260729173000_revert_person_claim_merge.sql`, aplicada remotamente como `revert_person_claim_merge`.
- A migration criou `revert_person_claim_merge(p_merge_id uuid, p_reason text)` e funcoes auxiliares para restaurar registros/colunas a partir de `person_claim_merge_items`.
- Regras do rollback: apenas presidencia do time, motivo obrigatorio, merge precisa estar `APPLIED`, itens revertidos em ordem inversa, merge marcado como `REVERTED`.
- Validacao remota: funcoes de rollback existem como `SECURITY DEFINER`; `authenticated` executa a RPC principal; `anon` e `public` nao executam.
- Validacao local: `npm.cmd run typecheck` em `apps/mobile` passou.
- Concluido em 2026-07-29: bypass administrativo global para RPCs sensiveis aplicado. Migration `20260729177000_allow_app_admin_sensitive_rpcs.sql`, aplicada remotamente como `allow_app_admin_sensitive_rpcs`.
- A migration permite que `is_app_admin()` leia claims recebidas, aprove/rejeite claims pelas RPCs publicas e execute rollback de merge sem depender de papel dentro do time.
- As regras normais continuam iguais para usuarios comuns; as implementacoes internas de approve/reject foram renomeadas para `approve_person_claim_request_impl` e `reject_person_claim_request_impl` e tiveram `EXECUTE` direto revogado para `authenticated`, `anon` e `public`.
- Proxima prioridade da fase 6: criar camada de UI/servico para acionar rollback administrativo quando necessario, ou seguir para implementacao das tabelas/fluxos de partida se a UI de rollback puder esperar.
- Evoluir o modal `Configurar integrante` para uma tela dedicada se a complexidade continuar crescendo.
- Revisar permissao fina por papel para edicao de integrante: jogador/comissao, diretoria e presidencia.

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
- Diretoria e comissao podem atuar em squads/categorias/generos sem depender do genero da pessoa.
- Presidencia e global ao time e deve aparecer em todos os squads/categorias/generos ativos.
- Para vinculos de staff por squad, usar uma tabela propria, nao reaproveitar `team_squad_players`.
- Para funcoes da comissao por quadro, como tecnico do 1o ou 2o quadro, usar `team_squad_staff_frame_assignments`.

Arquivos ja preparados para essa etapa:

- `supabase/migrations/20260721143000_add_person_gender_and_squad_staff_assignments.sql`
- `docs/Implementation/Database/Table_Spec_persons.md`
- `docs/Implementation/Database/Table_Spec_team_squad_players.md`
- `docs/Implementation/Database/Table_Spec_team_squad_staff_assignments.md`
- `docs/Implementation/Database/Table_Spec_team_squad_staff_frame_assignments.md`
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

Atualizacao posterior: a migration `20260727183000_create_team_squad_staff_frame_assignments.sql` foi aplicada no banco via Supabase MCP. Ela criou o enum `team_squad_staff_function` e a tabela `team_squad_staff_frame_assignments` para representar funcoes da comissao por quadro (`FIRST_FRAME` ou `SECOND_FRAME`) dentro de uma categoria operacional. A primeira funcao usada para o fluxo de UI deve ser `HEAD_COACH` para o toggle "Tecnico".

Atualizacao posterior: a migration `20260727190000_link_join_request_head_coach_frame_assignments.sql` foi aplicada no banco via Supabase MCP. A RPC `approve_team_join_request` agora aceita `staff_frame_assignments` no payload e grava `HEAD_COACH` por `team_squad_id + frame_type` em `team_squad_staff_frame_assignments` quando o gestor aprova uma solicitacao com comissao marcada.

Atualizacao posterior: a migration `20260727193000_save_team_roster_member_head_coach_frames.sql` foi aplicada no banco via Supabase MCP. A RPC `save_team_roster_member_config` agora aceita `staff_frame_assignments` e o modal de configuracao de integrante da tela de elenco permite marcar `Tecnico` por quadro dentro de categorias de comissao.

Atualizacao posterior: a migration `20260728020000_save_team_roster_player_frame_positions.sql` foi aplicada no banco via Supabase MCP. A RPC `save_team_roster_member_config` agora aceita `player_frame_assignments`, gravando quadros e posicoes do atleta por `team_squad_id + frame_type`.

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
- proxima prioridade: finalizar `Consolidar historico` nas configuracoes do usuario e criar a area administrativa de consolidacoes/rollback nas configuracoes do time.

## Estado atual para continuação

Consulte `Current_Project_Status.md` para o estado consolidado do projeto. O proximo passo recomendado e preparar a entrada no bloco de agenda + partida operacional.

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
3. `COMMITTEE` e `DIRECTOR` permitem selecionar categorias do time sem validar genero da pessoa.
4. `PRESIDENT` e autoridade global do time: deve ter acesso a todas as modalidades/categorias/generos/quadros e aparecer em todos os filtros da tela de elenco.
5. Para exibicao filtrada, a presidencia global deve ser sincronizada em `team_squad_staff_assignments.role = PRESIDENT` para todos os `team_squads` ativos.
6. O payload de salvamento inclui `staff_squad_ids_by_role`.
7. A RPC `save_team_roster_member_config` foi substituida para tambem desativar/remover e criar vinculos ativos em `team_squad_staff_assignments`.
8. A RPC valida que as categorias operacionais existem, estao ativas e pertencem ao mesmo time.
9. Validacoes realizadas: `npm run typecheck` passou; consulta no Supabase confirmou escrita em `team_squad_staff_assignments`, validacao de squads e grants finais.

Proximo passo recomendado neste bloco: revisar a UX do modal de integrante, porque ele ja acumula genero, categorias de atleta e escopos operacionais; pode ser hora de transformar em tela dedicada ou separar por abas.

Quinto passo local preparado: cadastro rapido do elenco para comissao/diretoria operacionais sem `user`.

Arquivos alterados/preparados nesta etapa:

- `apps/mobile/src/components/person/QuickPersonFlow.tsx`
- `apps/mobile/src/features/teams/screens/TeamRosterScreen.tsx`
- `apps/mobile/src/features/teams/services/teamRosterService.ts`
- `supabase/migrations/20260727153000_allow_quick_roster_operational_staff.sql`

Status desta etapa:

1. `QuickPersonFlow` aceita `isSubmitting`, aguarda `onSubmit` assincrono e mostra `Salvando...`.
2. `TeamRosterScreen` exibe feedback de erro/sucesso dentro do modal de cadastro rapido.
3. O cadastro rapido permite salvar pessoa como `COMMITTEE` e/ou `DIRECTOR` sem `user` vinculado.
4. `PRESIDENT` continua bloqueado no cadastro rapido operacional.
5. `createQuickTeamRosterPerson` envia `add_as_committee` e `add_as_director`.
6. A migration local atualiza `create_team_roster_quick_person` para criar `team_squad_staff_assignments` ativos para todas as categorias ativas do time quando comissao/diretoria forem marcadas.
7. `fetchTeamRoster` usa `team_squad_staff_assignments` para montar `roles`, permitindo listar comissao/diretoria operacionais.
8. Validacao local: `npm run typecheck` passou.
9. Pendente remoto: aplicar `20260727153000_allow_quick_roster_operational_staff.sql` quando o Supabase MCP voltar a expor `apply_migration`.

Sexto passo concluido: configuracao de numero de camisa por quadro no modal de integrante.

Arquivos alterados nesta etapa:

- `apps/mobile/src/features/teams/screens/TeamRosterScreen.tsx`
- `apps/mobile/src/features/teams/services/teamRosterService.ts`
- `supabase/migrations/20260728033000_save_team_roster_member_jersey_numbers.sql`
- `supabase/migrations/20260728043000_save_team_roster_member_frame_jersey_numbers.sql`

Status desta etapa:

1. O modal `Configurar integrante` mostra o campo `Camisa` abaixo das posicoes de cada quadro.
2. Em modo edicao, o campo fica visivel e editavel dentro do quadro focado.
3. Em modo visualizacao, a camisa aparece apenas quando ja existe numero configurado naquele quadro.
4. O payload de salvamento envia `jersey_numbers_by_squad_frame`.
5. A RPC `save_team_roster_member_config(uuid, jsonb)` passou a gravar `team_squad_player_frame_assignments.default_jersey_number`.
6. A leitura do elenco expõe `jerseyNumbersBySquadFrame` e usa esse dado para o badge de camisa do jogador no quadro correto.
7. Validacoes realizadas: migration aplicada via Supabase MCP; consulta confirmou a RPC com suporte a `jersey_numbers_by_squad_frame`; `npm run typecheck` passou.

## Atualizacao de handoff em 2026-07-31

Esta atualizacao registra o fechamento do bloco de consolidacao de historico da fase 6 apos retomada do Supabase MCP.

### Estado funcional do app antes da pausa

Foram implementados e testados diversos ajustes da fase 6, principalmente:

1. Consolidacao de historico entre `persons`/`players`, com fluxo de solicitacao pelo perfil do usuario.
2. Tela de perfil/configuracoes do usuario com acesso a `Consolidar historico` e `Minhas solicitacoes`.
3. Tela de `Consolidacoes de historico` nas configuracoes do time, com historico e acao de rollback.
4. Rollback de consolidacao funcionando para restaurar vinculos ativos do person/player de origem, incluindo retorno de Wallas ao elenco depois dos ajustes.
5. Notificacoes de consolidacao aprovada e reversao de consolidacao foram tratadas no front.
6. Notificacoes de aceite de entrada no time sao geradas automaticamente para o solicitante quando uma solicitacao e aprovada.
7. Notificacoes de reversao de consolidacao sao geradas automaticamente para o solicitante quando um rollback e aplicado.
8. O fallback temporario no front para tratar reversao via `TEAM_PERSON_CLAIM_REQUEST_CANCELLED` foi removido; o tipo canonico e `TEAM_PERSON_CLAIM_MERGE_REVERTED`.

### Migration de notificacoes aplicada

Migration local de referencia:

```text
supabase/migrations/20260731161000_notify_join_approval_and_claim_rollback.sql
```

Objetivo:

1. Adicionar o valor `TEAM_PERSON_CLAIM_MERGE_REVERTED` ao enum `public.notification_type`.
2. Atualizar `approve_team_join_request(...)` para criar notificacao `TEAM_JOIN_REQUEST_APPROVED` ao solicitante quando a entrada no time for aprovada.
3. Atualizar `revert_person_claim_merge(...)` para criar notificacao de reversao de consolidacao ao solicitante.
4. Fazer backfill das notificacoes que faltaram para solicitacoes ja resolvidas.

Aplicacao remota em 2026-07-31:

- A tentativa de aplicar o SQL inteiro em uma unica migration MCP falhou sem deixar estado parcial, porque o Postgres nao permite usar valor novo de enum antes do commit da transacao que adiciona esse valor.
- O SQL foi aplicado em duas migrations MCP controladas:
  - `notify_join_approval_and_claim_rollback_enum`
  - `notify_join_approval_and_claim_rollback`
- Validacao remota confirmou:
  - `TEAM_PERSON_CLAIM_MERGE_REVERTED` existe em `public.notification_type`;
  - `approve_team_join_request(uuid, approved_membership_mode, jsonb)` existe;
  - `revert_person_claim_merge(uuid, text)` existe;
  - o historico remoto registrou as duas migrations.

Validacao funcional informada em 2026-07-31:

- notificacoes funcionando;
- fluxo de `Consolidar historico` funcionando;
- area administrativa de consolidacoes funcionando;
- permissoes no front para admin global funcionando.

### Problema encontrado com `supabase db push`

O comando abaixo foi executado manualmente:

```cmd
supabase db push
```

Resultado:

```text
Remote migration versions not found in local migrations directory.
```

O remoto possui dezenas de versions registradas em `supabase_migrations.schema_migrations` que nao existem como arquivos locais em `supabase/migrations`. Isso indica divergencia entre historico remoto e historico local, provavelmente porque muitas migrations recentes foram aplicadas via Supabase MCP em tasks anteriores com nomes/timestamps remotos diferentes.

Nao rodar o comando sugerido pelo CLI de forma cega:

```cmd
supabase migration repair --status reverted ...
```

Risco: marcar migrations remotas reais como revertidas e depois tentar reaplicar SQL antigo em um schema que ja contem os objetos, gerando conflitos ou mascarando o historico.

Recomendacao atual:

1. Nao usar `supabase db push` enquanto o historico remoto/local nao for reconciliado.
2. Nao reaplicar `20260731161000_notify_join_approval_and_claim_rollback.sql`; o conteudo ja foi aplicado remotamente em duas migrations MCP.
3. Tratar a reconciliacao do historico de migrations como tarefa separada e controlada.

### Estado do Supabase MCP nesta task

Foi seguido o procedimento documentado em:

```text
docs/Operations/Supabase_MCP_Recovery.md
```

Validacoes e acoes realizadas:

1. Config local lida em `D:\xampp\htdocs\futstats-app\.codex\config.toml`.
2. Config global lida em `C:\Users\Marcio\.codex\config.toml`.
3. Ambas devem apontar para:

```text
https://mcp.supabase.com/mcp?project_ref=vjivzajsnbhunnbacrgh&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching
```

4. `service_tier = "fast"` confirmado no config global.
5. `codex mcp remove supabase` e `codex mcp add supabase --url ...` foram executados com `CODEX_HOME=C:\Users\Marcio\.codex`.
6. O OAuth abriu e retornou `Successfully logged in`.
7. Durante o proprio comando, o Supabase apareceu como `enabled OAuth`.
8. A task atual, porem, continuou sem expor `mcp__supabase.execute_sql` e `mcp__supabase.apply_migration`, porque ferramentas MCP sao carregadas no inicio da task.

Observacao importante:

O executor desta task divide comandos contendo `&`, mesmo quando a URL esta entre aspas ou em variavel. Isso gerou varias vezes o ruido:

```text
'features' nao e reconhecido como um comando interno ou externo
```

Para comandos manuais no CMD, usar exatamente o formato documentado:

```cmd
codex mcp add supabase --url "https://mcp.supabase.com/mcp?project_ref=vjivzajsnbhunnbacrgh&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching"
```

Depois do login, o bloco global foi restaurado manualmente para o formato completo:

```toml
[mcp_servers.supabase]
url = "https://mcp.supabase.com/mcp?project_ref=vjivzajsnbhunnbacrgh&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching"
auth = "oauth"
required = false
enabled = true
startup_timeout_sec = 20
tool_timeout_sec = 120
default_tools_approval_mode = "approve"
```

### Proximo passo recomendado na nova task

1. Abrir nova task no projeto `D:\xampp\htdocs\futstats-app`.
2. Validar se as ferramentas MCP aparecem:

```text
mcp__supabase.execute_sql
mcp__supabase.apply_migration
mcp__supabase.get_advisors
mcp__supabase.list_migrations
```

3. Rodar apenas consulta nao destrutiva:

```sql
select current_database() as database_name, current_user as current_user;
```

4. Nao rodar `supabase db push` e nao rodar `migration repair` sem uma etapa especifica de reconciliacao do historico remoto/local.
5. Seguir para o proximo bloco de produto: agenda + partida operacional, com `scheduled_matches` e `matches` vinculados corretamente.

### Prompt recomendado para a nova task

```text
Estamos no projeto D:\xampp\htdocs\futstats-app.

Leia primeiro:
D:\xampp\htdocs\futstats-app\docs\Release_1_0\Handoff_Guide.md

Use a secao "Atualizacao de handoff em 2026-07-31".

Valide se o Supabase MCP esta disponivel nesta task:
- mcp__supabase.execute_sql
- mcp__supabase.apply_migration
- mcp__supabase.get_advisors
- mcp__supabase.list_migrations

Rode apenas esta consulta nao destrutiva:
select current_database() as database_name, current_user as current_user;

Nao rode supabase db push.
Nao rode supabase migration repair sem confirmacao explicita.
Nao altere outros dados sem confirmacao.
```
