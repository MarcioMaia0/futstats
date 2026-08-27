---
title: Screen: Team Roster
status: Review
version: 0.2.0
owner: Product Architecture
last_update: 2026-08-21
related_documents:
  - ../../API/Teams_API.md
  - ../../Implementation/Database/Table_Spec_team_members.md
  - ../../Implementation/Database/Table_Spec_team_players.md
  - ../../Implementation/Database/Table_Spec_team_squads.md
  - ../../Implementation/Database/Table_Spec_team_squad_players.md
  - ../../Implementation/Database/Table_Spec_team_squad_player_frame_assignments.md
  - ../../Implementation/Database/Table_Spec_team_squad_staff_assignments.md
  - ../../Implementation/Database/Table_Spec_team_squad_staff_frame_assignments.md
  - ../../Implementation/Database/Table_Spec_team_player_frame_defaults.md
  - ../../Implementation/Database/Table_Spec_team_modalities.md
  - ../Reusable_Building_Blocks.md
  - Team_Profile.md
  - Team_Settings.md
---

# Screen: Team Roster

## Objetivo

Exibir o elenco e os integrantes do time com dados vindos do banco, separando jogadores por modalidade, categoria, genero e quadro quando aplicavel.

Componente atual: `TeamRosterScreen`.

## Estado implementado

- A tela le o roster do banco por `fetchTeamRoster`.
- Os filtros de contexto respeitam apenas modalidades, categorias e generos configurados no time.
- Filtros desnecessarios podem ficar invisiveis quando nao ha variacao real para o contexto.
- A tela usa `team_squads` para filtrar por modalidade, categoria etaria e genero.
- Ao tocar em um integrante, a tela abre o modal `Configurar integrante`.
- Para jogadores com `teamPlayerId`, a configuracao permite marcar categorias e persiste em `team_squad_players`.
- Jogadores sao separados por quadro dentro da modalidade/categoria selecionada.
- A separacao fina por quadro e posicoes usa `team_squad_player_frame_assignments` e `team_squad_player_frame_positions`.
- O numero de camisa e configurado por categoria e quadro, em `team_squad_player_frame_assignments.default_jersey_number`.
- Em telas pequenas, o card de jogadores usa botoes de quadro para alternar a visualizacao.
- Em telas maiores, containers de quadro podem aparecer em colunas usando o sistema local de layout responsivo (`AppView`).
- A tela tambem lista presidencia, diretoria e comissao.
- Presidencia e global ao time e deve aparecer em todos os filtros de modalidade, categoria, genero e quadro.
- Diretoria e comissao sao exibidas somente quando houver vinculo operacional ativo no contexto filtrado.
- A tela deve usar `team_squad_staff_assignments` para listar comissao, diretoria e presidencia no filtro atual; `user_team_roles` serve para permissao/governanca e nao basta para exibir alguem em um recorte filtrado.
- A lista de comissao pode mostrar tecnico por quadro quando houver `team_squad_staff_frame_assignments` com `staff_function = HEAD_COACH`.
- Avatares usam `avatar_url` de `public.users` quando disponivel; para integrantes operacionais sem `user`, usam `persons.avatar_media_id` com fallback para icone.
- Itens de pessoa usam o componente global `PersonAvatarSummary` em jogadores, comissao, diretoria, presidencia, cards e modais.
- A ordenacao de jogadores considera setor tatico por modalidade: goleiro, defesa, meio/ala e ataque/pivo.
- A borda do avatar do jogador usa cor derivada das posicoes.
- Quando o atleta acumula posicoes de setores diferentes, a cor visual e mesclada proporcionalmente pelos setores configurados.
- O badge de camisa fica ancorado ao avatar quando `showNumber` estiver ativo.

## Regras de modalidade, categoria e quadro

- Um jogador pode atuar em mais de uma modalidade.
- Um jogador pode ter quadro diferente por modalidade/categoria.
- Um jogador pode ter posicoes diferentes em cada quadro da mesma categoria.
- Um jogador pode usar numero de camisa diferente em cada quadro da mesma categoria.
- Um jogador pode participar de mais de uma categoria operacional sem duplicar `person` ou `player`.
- A participacao em categorias deve ser representada por `team_squad_players`.
- `team_modalities.default_match_frame_count` define se a modalidade trabalha por padrao com um ou dois quadros.
- `team_player_frame_defaults.default_frame_type` continua existindo como referencia logistica por modalidade.
- Para o estado atual do roster, a leitura precisa por categoria/quadro deve priorizar `team_squad_player_frame_assignments`.
- Quando a modalidade tiver apenas um quadro, a UI pode simplificar a separacao visual.
- Quando o time tiver exatamente um `team_squad` ativo, o modal de perfil do integrante deve tratar modalidade, categoria e genero como contexto implicito.
- Nesse contexto unico, o modal nao deve mostrar chips/cards redundantes como `Futsal Geral Masculino`; ao ativar `Jogador`, `Comissao`, `Diretoria` ou `Presidencia`, o draft deve selecionar automaticamente o `team_squad` ativo.
- Mesmo com contexto unico, campos operacionais ainda aparecem quando necessarios: posicoes, camisa e selecao de quadro se a modalidade tiver mais de um quadro configurado.

## Configuracao de integrante

O modal `Configurar integrante` funciona em dois modos:

- `view`: mostra o estado atual sem controles editaveis;
- `edit`: libera campos conforme permissao e tipo do integrante.

No estado atual:

- Integrante com `user` vinculado nao pode ter nome, apelido ou avatar alterado pelo gestor nesse modal.
- Integrante operacional sem `user` vinculado pode ter:
  - avatar atualizado via `ImagePreviewCard`;
  - nome completo alterado;
  - apelido alterado.
- O salvamento usa `save_team_roster_member_config`.
- O backend bloqueia payload de identidade para integrante com `user` vinculado.
- Integrantes que ainda nao possuem `teamPlayerId` podem ser adicionados como atletas pelo proprio modal, usando o card/toggle `Jogador`.
- Ao ativar `Jogador`, o modal libera a configuracao esportiva de categorias, quadros, posicoes e camisa sem duplicar `person` ou `team_member`.
- Ao salvar um integrante existente como jogador, a RPC `save_team_roster_member_config` recebe `add_as_player = true`, reaproveita `players` da mesma `person` quando existir ou cria essa identidade esportiva, cria `team_players` ativo e entao aplica os vinculos esportivos.
- O toggle `Jogador` nao remove um atleta ja existente do elenco; desativar atleta deve ser tratado por fluxo proprio de inativacao/remocao.
- Para atletas, o seletor de genero aceita apenas `MALE` ou `FEMALE`.
- Se o gestor tentar alterar o genero de um atleta que ja possui categorias incompatíveis com o novo genero, a UI exige confirmacao antes de limpar o rascunho.
- A confirmacao de troca de genero limpa apenas o draft local.
- A remocao real dos vinculos incompatíveis so ocorre ao salvar.
- Em modo `view`, instrucoes de selecao e controles vazios nao devem aparecer.
- Para funcoes operacionais configuraveis, o bloco deve iniciar recolhido com nome e toggle.
- Ao ativar comissao ou diretoria em modo `edit`, a UI mostra as categorias configuraveis daquela funcao.
- Presidencia nao deve ser configurada caso a caso por modalidade/categoria/genero no modal comum; a indicacao de presidente segue o fluxo de governanca/votacao e, quando aprovada, e sincronizada para todos os `team_squads` ativos.
- No caso de comissao, a UI tambem pode mostrar opcoes de tecnico por quadro.

## Tecnico por quadro

- Tecnico e uma funcao de comissao por quadro.
- O vinculo granular fica em `team_squad_staff_frame_assignments`.
- A funcao atual usada pela UI e `HEAD_COACH`.
- Tecnico nao substitui o vinculo de comissao em `team_squad_staff_assignments`.
- Na lista por quadro, tecnicos podem aparecer ao final do grupo de atletas, com visual diferenciado e cor propria de funcao.

## Criacao rapida de jogador/integrante

- O fluxo rapido cria pessoa, atleta opcional e vinculo com o time.
- Modalidades disponiveis no fluxo devem respeitar as modalidades configuradas no time.
- Ao selecionar uma modalidade, a UI mostra quadro quando a modalidade tiver mais de um quadro configurado.
- Posicoes devem usar componente de selecao multi-select.
- Etiquetas globais de posicao devem ser usadas para resumos visuais, por exemplo `LD`, `VOL`, `ATA`.
- A criacao rapida tambem permite cadastrar integrantes operacionais de comissao e diretoria sem `user` vinculado.
- Presidencia permanece bloqueada no cadastro rapido operacional.
- Apos salvar, a tela deve recarregar ou atualizar o roster para refletir a persistencia.
- Estado validado em 2026-07-28: a criacao rapida envia o campo visual de camisa para a RPC `create_team_roster_quick_person`.
- A RPC grava a camisa em `team_squad_player_frame_assignments.default_jersey_number` no quadro selecionado de cada contexto esportivo.
- Quando o mesmo atleta precisar de camisas diferentes por quadro, o ajuste fino continua no modal `Perfil do integrante`.
- No contexto de pre-jogo, a busca do cadastro rapido usa `search_quick_person_candidates`.
- Essa busca nao retorna pessoas ja vinculadas ao time; esses casos devem ser tratados pela propria lista de elenco/pre-selecao.
- A busca pode retornar usuarios globais do app ainda nao vinculados ao time e, quando a tabela operacional existir, historico de avulsos do proprio time.
- `persons` globais sem `user` e sem historico avulso do time nao devem aparecer na busca.
- Quando o usuario seleciona um resultado da busca, `create_team_roster_quick_person` deve reaproveitar `selected_person_id` e `selected_player_id` em vez de criar uma nova pessoa.

## Proxima evolucao

Evoluir o modal inicial para uma tela completa de visualizacao/configuracao de integrante do time, preservando o contrato atual de `view` e `edit`.

Regras de permissao planejadas:

- jogadores e comissao podem alterar apenas suas proprias configuracoes e visualizar as dos outros;
- diretoria pode alterar jogadores, comissao e a propria configuracao;
- presidencia pode alterar todas as configuracoes.
