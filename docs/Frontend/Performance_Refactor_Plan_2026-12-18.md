---
title: Plano de Refatoracao de Desempenho e Manutencao
status: Draft
version: 1.0.0
owner: Product Architecture
last_update: 2026-12-18
related_documents:
  - ../Operations/Supabase_Diagnostico_2026-12-17.md
  - ../Operations/Supabase_Hardening_Lotes_2026-12-17.md
  - ../Release_1_0/Handoff_Guide.md
  - ../Release_1_0/Current_Project_Status.md
---

# Plano de Refatoracao de Desempenho e Manutencao

Plano derivado da analise de 2026-12-18 das telas grandes do modulo `teams` e da camada
de dados. **Nenhum codigo foi alterado**; este documento so descreve o que fazer, em que
ordem e como validar.

## Contexto

Depois do lote A (midias no Storage), o gargalo deixou de ser rede: a `fetchTeamRoster`
ja e bem feita, em lote e sem N+1. O custo agora e **no cliente** — como as telas sao
montadas e re-renderizadas. Quatro arquivos concentram o problema:

| Arquivo | Linhas |
|---|---|
| `TeamMatchLiveScreen.tsx` | ~3600 |
| `TeamSettingsScreen.tsx` | ~3562 |
| `TeamRosterScreen.tsx` | ~3324 |
| `CreateTeamWizardScreen.tsx` | ~2372 |
| `teamService.ts` | ~1779 |

### Causa raiz unica

Cada tela e um arquivo gigante com **um objeto de estado unico** (`draft`) e **sem
memoizacao** (`React.memo`/`useCallback` ausentes). Disso saem tres sintomas:

1. uma tecla/toque re-renderiza milhares de linhas de JSX;
2. estilos e callbacks inline recriam objetos a cada render, anulando qualquer memo;
3. calculos caros (ordenacoes, `reduce`, construcao de `Set`) rodam dentro do render.

A cura e a mesma para desempenho e para manutencao: **quebrar os arquivos em componentes
menores cria as fronteiras de render que tornam a memoizacao possivel.**

## Principios inegociaveis

- **Sem mudanca visual.** Cada fase preserva pixel-a-pixel o resultado atual. O usuario e
  rigoroso com a parte visual; refatoracao aqui e so estrutura de render, nunca layout.
- **WIP primeiro.** Tres arquivos estao em trabalho em andamento (tela ao vivo, pre-jogo e
  partes do elenco). Nao refatorar a estrutura deles enquanto estiverem sendo editados;
  estabilizar o WIP antes das fases que os tocam.
- **Uma fase por PR.** Cada fase e um commit/PR isolado, pequeno e reversivel.
- **Medir antes e depois.** Ver "Como validar" ao fim. Sem medicao, nao ha prova de ganho.
- **`tsc --noEmit` limpo** ao fim de cada fase.

## Fase 0 — Linha de base (pre-requisito)

Objetivo: ter numeros antes de mexer, para comprovar ganho e evitar "otimizacao" sem efeito.

- Ligar o React DevTools Profiler (ou `Profiler` do React em dev) e gravar:
  - abrir a tela de elenco de um time grande; medir tempo ate interativo e janks ao rolar;
  - digitar num campo de Configuracoes; contar quantos componentes re-renderizam por tecla;
  - tela ao vivo em andamento; observar re-render por segundo do relogio.
- Anotar os numeros neste documento (secao "Medicoes") antes da Fase 1.

## Fase 1 — Ganhos de baixo risco, sem tocar estrutura (comecar por aqui)

Alto retorno, risco visual baixo, nao depende do WIP estar estavel.

1. **Memoizar calculos de bucket e ordenacao do elenco.**
   `useMemo` em `contextRosterMembers`/`contextPlayerMembers`/committee/director/president
   (`TeamRosterScreen.tsx:282`) e em `modalityMembers`/`relatedMembers`/`unassignedMembers`
   (`TeamRosterScreen.tsx:2128`). Construir o `Set` de squads do contexto **uma vez** e
   passar para os predicados, em vez de reconstruir por membro.
   Ganho: medio. Risco: nenhum (mesmos valores, so memoizados).

2. **Memoizar derivados caros do settings/wizard.**
   `getConfiguredAgeCategories`/`getConfiguredGenderCategories` por opcao
   (`TeamSettingsScreen.tsx:1448`), `buildDefaultModalitySquadConfig` por modalidade, e os
   booleans `shouldShow*Options` que normalizam texto a cada render
   (`CreateTeamWizardScreen.tsx:220`). Envolver em `useMemo` com dependencias certas.
   Ganho: medio. Risco: nenhum.

3. **Apagar codigo morto.**
   - `~300` linhas de helpers nao chamados em `TeamRosterScreen.tsx:2637` (duplicam
     `teamRosterPresentation`); confirmar via grep que nao ha callsite no corpo e remover.
   - Blocos `{false ? (...) : null}` em `TeamSettingsScreen.tsx:1388` e `:1430`.
   Ganho: manutencao (arquivo menor, menos risco de drift). Risco: nenhum (recuperavel por git).

## Fase 2 — Tela ao vivo: o maior ganho de fluidez

So iniciar quando o WIP da tela ao vivo estiver estavel. E a tela onde travamento visual
mais incomoda, entao e a de maior valor percebido.

1. **Isolar o relogio.** Hoje o `setInterval` de 1s (`TeamMatchLiveScreen.tsx:533`)
   re-renderiza a tela inteira. Extrair um componente-folha `MatchLiveClock` que detem o
   `localClockSecond`; so o texto do relogio re-renderiza por segundo. Tirar esse estado do
   componente que possui quadra/banco.
   Ganho: alto (fluidez durante a partida).

2. **`React.memo` nos ramos de layout e paineis.** `PhonePortrait/Tablet*/PhoneLandscape*
   MatchLiveLayout`, `MatchLiveScoreStrip`, `MatchLiveCourtPanel`, `MatchLiveContextPanel`,
   `MatchLiveBenchPanel` (`:866`–`:1099` e seguintes).

3. **Estabilizar props.** `useCallback` nos handlers de arraste/toque (`:626`–`:729`),
   `useMemo` no `dragInteractions` e no `layoutProps` (`:448`–`:484`). Sem isso, o `memo` do
   item 2 nao surte efeito.

4. **PanResponder por card.** Em `MatchLiveDraggableBenchPlayerCard` (`:2143`), criar o
   `PanResponder` num `useMemo`/`useRef` por `memberId`, e `React.memo` no card, para parar
   de recriar handlers a cada render.

5. **Memoizar o placar/fase.** `score`/`buildMatchLiveScoreStateFromEvents`
   (`:365`) e `resolveLatestMatchEventPeriodPhase` (`:2886`, que faz `filter().sort()` com
   copia de array) em `useMemo` sobre `[events, operationPhase]`.

## Fase 3 — Fatiar o `draft` e extrair componentes

A refatoracao estrutural. Faz desempenho e manutencao juntos. Uma tela por vez, cada uma em
seu PR. So depois do WIP estabilizado para elenco; settings e wizard podem ir antes.

1. **Configuracoes de time.** Dividir o `draft` unico (`TeamSettingsScreen.tsx:245`) em
   fatias por secao (perfil, cores, redes sociais, quadros, contatos, locais) ou um
   `useReducer`. Extrair cada card ja existente para seu proprio arquivo, memoizado:
   `TeamContactsSettingsCard` (`:2202`), `TeamContactEditorModal` (`:2311`),
   `TeamPublicationSettingsCard` (`:2576`), e os campos-folha (`SettingsField`, `ToggleRow`,
   `ColorPreview`, etc.) com `React.memo`. Resultado: uma tecla re-renderiza so o campo.

2. **Elenco.** Extrair o modal de configuracao de integrante com seu proprio draft
   (`TeamRosterScreen.tsx:153`) num hook `useMemberConfigDraft`, para editar um integrante
   nao re-renderizar a lista. Unificar `openMemberConfig` (`:327`) e
   `resetMemberConfigDraft` (`:366`) num `applyMemberToDraft`.

3. **Wizard.** Mesma ideia por passo: cada step vira componente memoizado com sua fatia de
   estado (ja ha o gate `step === N &&` em `:874`, entao o ganho e menor, mas o arquivo fica
   sustentavel).

## Fase 4 — Virtualizacao das listas

Depois da Fase 3, quando as listas ja tiverem fronteiras de render e linhas memoizadas.

- Trocar `.map()` dentro de `ScrollView` por `FlatList`/`SectionList` nas listas que crescem:
  elenco (`TeamRosterScreen.tsx:944`/`:2183`/`:2396`/`:2513`), contatos e locais
  (`TeamSettingsScreen.tsx:1598`/`:2247`), banco de reservas da tela ao vivo (`:2045`).
- `React.memo` nas linhas (`RosterMemberRow`, `RosterHeadCoachRow`) e handler de toque
  estavel (passar `member` + callback estavel, nao `onPress={() => ...}` por item).
- Risco: medio — `FlatList` muda medicao de altura/scroll; validar visual com cuidado.
  Onde a contagem e sempre pequena (ex.: redes sociais), pode-se manter `.map()`.

## Fase 5 — Camada de dados (`teamService.ts`)

Ganhos menores, quase todos de manutencao; sem impacto visual.

1. **Escudo via FK embutida.** Em vez de buscar `media_assets` numa query separada depois do
   time (`:407` e `:1442`), resolver com select aninhado `crest:media_assets(public_url)` na
   query de `teams`, eliminando um round-trip serial.
2. **Unificar montagem de resumo.** `fetchFirstManagedTeam` (`:332`) e `fetchTeamSummary`
   (`:1401`) duplicam ~60 linhas; o primeiro ainda faz `await` em serie onde o segundo ja usa
   `Promise.all`. Extrair `assembleTeamSummary(teamRow)` compartilhado e paralelizar.
3. **Helper de escudo.** `resolveCrestUrls(ids): Map<id,url>` unico, usado por
   `searchTeamsForJoin`, `searchTeamsForThemeCopy`, `fetchTeamSummary`, `fetchFirstManagedTeam`.
4. **Roster:** dobrar `modality_positions` (`teamRosterService.ts:382`) dentro do
   `Promise.all` maior (`:290`), cortando uma onda sequencial.
5. **Quebrar o god module** em `teamProfileService`/`teamVenueService`/`teamSquadService`/
   `teamSearchService` com mappers comuns. Opcional, so manutencao.

## Fase 6 — Unificar logica duplicada entre telas

- Extrair um modulo compartilhado de "draft de time"/config de modalidade: `hookProps`,
  `uniqueValues`, `isModalityConfigured`, `getConfiguredAgeCategories`,
  `buildDefaultModalitySquadConfig`, `buildTeamSquadConfigurationPayloads` e os tipos
  `ModalitySquadConfig`/`TeamColorKey`/`SocialAccountDraft`, hoje duplicados verbatim entre
  `TeamSettingsScreen` e `CreateTeamWizardScreen`. Elimina o risco de divergencia silenciosa.

## Convencoes a adotar daqui para frente

- Componente de tela nao passa de ~400 linhas; logica pura vai para `utils/`, acesso a dados
  para `services/`, estado complexo para hooks `use*`.
- Lista com contagem variavel usa `FlatList` com `keyExtractor`, nunca `.map()` em `ScrollView`.
- Nada de `style={{...}}` ou `onPress={() => ...}` recriado por item dentro de lista; usar
  `StyleSheet`/`useMemo` e `useCallback`.
- Todo componente de linha de lista e card reutilizavel nasce com `React.memo`.

## Como validar cada fase

1. **Visual:** antes/depois na mesma tela, mesmo dispositivo; comparar screenshots. Zero
   diferenca de pixel e criterio de aceite.
2. **Desempenho:** React DevTools Profiler — contar re-renders por interacao (tecla, toque,
   tick do relogio) e comparar com a Fase 0.
3. **Tipos/testes:** `tsc --noEmit` limpo; rodar o fluxo no app (web local serve) exercitando
   a tela alterada.
4. **Escopo:** cada fase e um PR proprio; nunca misturar fatiamento de estado com mudanca de
   comportamento.

## Ordem recomendada

Fase 0 (medir) -> Fase 1 (baixo risco) -> Fase 5 itens 1-4 (dados, sem visual) ->
[estabilizar WIP] -> Fase 2 (tela ao vivo) -> Fase 3 (fatiar drafts) -> Fase 4
(virtualizacao) -> Fase 6 (dedupe). Fases 1 e 5(1-4) podem comecar imediatamente; as demais
esperam o WIP das telas correspondentes.

## Medicoes

_(preencher na Fase 0 e apos cada fase)_
