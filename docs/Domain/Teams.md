---
title: Teams Domain
status: Draft
version: 1.0.0
owner: Product Architecture
last_update: 2026-07-29
related_documents:
  - ../Frontend/Screens/Create_Team_Wizard.md
  - ../Frontend/Screens/Join_Team_Search.md
  - ../Frontend/Screens/Team_Settings.md
  - ../Frontend/Screens/Team_Roster.md
  - ../Implementation/Database/Table_Spec_teams.md
  - ../Implementation/Database/Table_Spec_team_members.md
  - ../Implementation/Database/Table_Spec_team_players.md
  - ../Implementation/Database/Table_Spec_team_squads.md
  - ../Implementation/Database/Table_Spec_team_squad_players.md
  - ../Implementation/Database/Table_Spec_team_squad_player_frame_assignments.md
  - ../Implementation/Database/Table_Spec_team_squad_staff_assignments.md
  - ../Implementation/Database/Table_Spec_team_squad_staff_frame_assignments.md
  - ../Implementation/Database/Table_Spec_user_team_roles.md
  - ../Implementation/Database/Table_Spec_venues.md
  - ../Implementation/Database/Table_Spec_team_social_connections.md
---

# Teams Domain

## Objetivo

Definir times como unidade central de organizacao.

## Regras

1. Time pode ser criado com nome minimo.
2. Elenco completo nao e obrigatorio na criacao.
3. Cores oficiais do time sao identidade do time, nao tema pessoal do usuario.
4. Historico pertence ao time.
5. Time pode ter adversarios locais privados.
6. Time pode ter multiplos administradores.
7. Quem cria o time vira integrante canonico do proprio time e recebe papel inicial `PRESIDENT`.
8. O time so deve ser persistido ao concluir o fluxo de criacao.
9. Escudo, localidade, quadra principal, cores e presenca social sao dados progressivos, nao bloqueios do primeiro valor operacional.
10. O time pode declarar multiplas modalidades preferenciais sem ficar limitado a elas.
11. Capacidade de mando e atributo estrutural do time, nao atributo de uma partida.
12. Times maiores podem possuir categorias operacionais por modalidade, idade e genero.
13. Categoria operacional nao e outro time; ela pertence ao time principal.

## Casos de uso

- `CreateTeam`
- `UpdateTeamIdentity`
- `SetPrimaryVenue`
- `UpdateTeamColors`
- `UpdateTeamSettings`
- `ConnectTeamSocialAccount`
- `CreateJoinRequest`
- `ApproveJoinRequest`
- `AddDirector`
- `PromoteManagerRole`
- `ConfigurePrivacy`
- `ConfigureTeamRosterMember`

## Observacoes de dominio

- `PRESIDENT` e o papel maximo de governanca do time.
- `PRESIDENT` tem acesso administrativo a todas as modalidades, categorias, generos e quadros do time.
- `DIRECTOR` e `COMMITTEE` sao papeis operacionais que podem variar por modalidade, categoria e genero.
- `COMMITTEE` representa integrante interno do time sem papel de gestao global.
- Quadra principal pode ser cadastrada na criacao, mas continua opcional.
- O time pode ter presenca social externa vinculada para ampliar distribuicao de eventos e conteudo do proprio time.
- A identidade oficial de cores do time pertence ao proprio `team`, usando a logica de primeira, segunda e terceira cor.
- A forma como o app aplica essas cores visualmente pertence a `team_settings`.
- O dominio deve distinguir criacao minima do time e completude operacional do time.
- `home_match_capability` deve aceitar `HAS_HOME_VENUE`, `NO_HOME_VENUE` e `NOT_DEFINED_YET`.

## Regra de pertencimento ao time

- `team_members` e a camada canonica de pertencimento ao time.
- Toda pessoa que fizer parte do time em contexto interno deve existir primeiro como `team_member`.
- `team_members` liga `team` com `person`.
- `team_players` nao substitui `team_members`.
- `team_squad_players` nao substitui `team_players`.
- `user_team_roles` nao substitui `team_members`.
- Leituras de papel ou funcao do integrante devem considerar combinacao de camadas:
  - `team_members`
  - `team_players`
  - `team_squad_players`
  - `team_squad_player_frame_assignments`
  - `team_squad_player_frame_positions`
  - `user_team_roles`
  - `team_squad_staff_assignments`
  - `team_squad_staff_frame_assignments`
- Nem todo `team_member` e jogador.
- Nem todo `team_member` e gestao.
- Se a pessoa for jogador:
  - precisa existir `player` vinculado a sua `person`;
  - o vinculo esportivo do time nasce em `team_players`.
- Se a pessoa nao tiver `player`, ela pode continuar como integrante do time, mas nao como jogador.

## Regra de leitura de funcoes internas

- Para governanca, permissao global e notificacoes de gestao, usar `user_team_roles`.
- Para exibicao filtrada no elenco, usar `team_squad_staff_assignments`.
- `user_team_roles` e vinculado a `users`; portanto, nao cobre integrantes operacionais sem usuario.
- `team_squad_staff_assignments` e vinculado a `team_members`; portanto, cobre pessoas com e sem usuario.
- Diretoria e comissao so aparecem no filtro atual quando houver vinculo ativo no `team_squad` filtrado.
- Presidencia e global; quando aprovada, deve existir em `user_team_roles` e ser sincronizada para todos os `team_squads` ativos em `team_squad_staff_assignments`.
- A tela de elenco nao deve inferir exibicao de comissao ou diretoria apenas por `user_team_roles`.

## Regra de categorias operacionais

- `team_squads` representa categorias internas do time.
- Uma categoria combina modalidade, categoria etaria e genero.
- Exemplos:
  - Futsal Sub-15 Masculino;
  - Futsal Sub-17 Masculino;
  - Society Adulto Feminino.
- `team_squads` nao cria novo `team`.
- Um jogador que atua no Sub-15 e no Sub-17 continua sendo o mesmo `person` e o mesmo `player`.
- A participacao em multiplas categorias pertence a `team_squad_players`.
- Para atletas, `team_squad_players` so aceita categorias `MALE` ou `FEMALE`, e o genero da pessoa precisa coincidir com o genero da categoria.
- Funcoes internas por categoria, como comissao, diretoria ou presidencia, pertencem a `team_squad_staff_assignments` e nao aplicam validacao de genero da pessoa.
- Presidencia e uma funcao global do time: quando uma pessoa se torna presidente, ela deve aparecer como presidencia em todos os recortes de modalidade, categoria, genero e quadro.
- Para a tela de elenco, essa presenca global da presidencia deve ser materializada em `team_squad_staff_assignments` para todos os `team_squads` ativos do time.
- Diretoria e comissao nao devem ser assumidas como globais por padrao; elas devem ser configuradas caso a caso conforme a modalidade/categoria/genero em que atuam.
- Funcoes da comissao por quadro, como tecnico do 1o ou 2o quadro, pertencem a `team_squad_staff_frame_assignments`.
- `team_squad_staff_frame_assignments` nao substitui `team_squad_staff_assignments`; ele detalha quadro e funcao operacional dentro da categoria.
- O tecnico exibido no elenco por quadro e uma funcao de comissao, atualmente `HEAD_COACH`, e deve ser tratado como staff operacional, nao como atleta.
- A mesma pessoa pode ser atleta e tambem ter funcao operacional quando o fluxo permitir, mas cada camada deve persistir no seu proprio vinculo.
- Times pequenos podem operar sem expor categorias na interface.
- Em fluxos de reivindicacao/merge, funcoes internas do time devem ser consolidadas por `team_members` e `persons`.
- O merge de `player` nao cobre diretoria, comissao, presidencia ou tecnico por quadro; essas responsabilidades dependem de `team_squad_staff_assignments` e `team_squad_staff_frame_assignments`.
- Quando a pessoa operacional tambem for atleta, o merge esportivo deve consolidar separadamente `team_players`, `team_squad_players`, `team_squad_player_frame_assignments` e `team_squad_player_frame_positions`.

## Regra de integrante operacional sem usuario

- Integrantes operacionais sem `public.users` podem existir no elenco.
- Esses integrantes continuam sendo `persons` vinculadas ao time por `team_members`.
- Um integrante operacional sem usuario pode ser atleta, comissao ou diretoria conforme os vinculos criados.
- Presidencia operacional sem usuario continua restrita conforme o fluxo de UI atual.
- Como nao existe conta proprietaria, gestores autorizados podem editar nome, apelido e avatar dessa `person` no contexto do time.
- Se a pessoa possuir `public.users` vinculado, nome, apelido e avatar pertencem ao usuario e nao devem ser alterados pelo gestor no modal de elenco.
- O backend deve bloquear alteracao de identidade operacional quando houver usuario vinculado, mesmo que a UI envie payload indevido.

## Regra de troca de genero de atleta

- `persons.gender` e a fonte canonica para validacao de atleta em categorias masculinas ou femininas.
- Se um atleta ja participa de categorias e o genero for alterado, os vinculos incompatíveis devem ser removidos do rascunho antes do salvamento.
- A UI deve avisar o gestor antes de limpar esses vinculos no rascunho.
- A remocao real so deve acontecer na persistencia final, quando o gestor confirmar o salvamento.
- Depois da troca no rascunho, a UI deve mostrar apenas categorias compativeis com o novo genero.

## Regra de visibilidade: perfil do time

- O perfil do time funciona como vitrine publica por padrao.
- O publico pode ver nome, escudo, cores principais, modalidade principal, localidade macro, bio curta, links publicos, feed publico e composicao publica do time.
- Composicao publica pode incluir jogadores, comissao, diretoria e presidencia.
- O publico nao deve ver dados operacionais de gestao, status de conexoes sociais, preferencias internas, erros de distribuicao ou controles administrativos.

## Regra de solicitacoes e notificacoes internas

- `team_join_requests` nunca sao publicas.
- Notificacoes operacionais do time nunca sao publicas.
- Historico de aprovacao ou rejeicao de solicitacao nao e publico.
- Identidade de quem aprovou ou rejeitou pertence ao contexto interno de gestao.
- A pessoa solicitante pode ver apenas o estado final da propria solicitacao e o resultado correspondente.
- Publico geral e usuarios sem contexto de gestao nao devem ver decisoes internas da diretoria sobre entrada no time.

## Regra de aprovacao de entrada no time

- Antes da aprovacao existir, a entrada no time nasce como solicitacao explicita iniciada pela propria pessoa.
- A pessoa escolhe o time e confirma intencao de entrar.
- O sistema cria uma `team_join_request`, nao o vinculo final.
- O dominio deve bloquear solicitacao `PENDING` duplicada para a mesma pessoa no mesmo time.
- O dominio deve bloquear solicitacao de quem ja faz parte do time.
- Solicitacoes antigas rejeitadas ou canceladas nao bloqueiam nova tentativa por padrao.
- Apos a criacao, o dominio pode disparar `TeamJoinRequestCreated` para notificar a gestao do time.

## Regra de notificacao da gestao

- O time precisa ser avisado de que existe uma nova solicitacao pendente.
- No estado atual do produto, o alvo minimo dessa notificacao sao pessoas com `DIRECTOR` ou `PRESIDENT`.
- `COMMITTEE` nao entra como destinatario operacional por padrao.
- Se uma pessoa da gestao resolver a solicitacao antes das demais, as outras passam a ver apenas o resultado final, sem poder agir novamente.

## Regra de decisao unica da solicitacao

- A `team_join_request` so pode ser resolvida uma unica vez.
- O primeiro `DIRECTOR` ou `PRESIDENT` que concluir uma acao valida consome a pendencia.
- Nao pode existir cenario em que uma pessoa aprove e outra rejeite a mesma solicitacao depois.
- Depois da resolucao:
  - a gestao restante ve somente o estado final;
  - a UI entra em modo somente leitura para aquela solicitacao;
  - o sistema pode informar quem respondeu e qual foi a decisao.
- Cards de notificacao nao devem continuar com indicador de pendencia quando a solicitacao ja nao estiver `PENDING`.

## Regra de notificacao para a pessoa solicitante

- Quando a solicitacao sair de `PENDING`, a pessoa solicitante deve ser notificada.
- Se `APPROVED`, a mensagem pode ser especifica conforme `approved_membership_mode`.
- Se `REJECTED`, a mensagem deve ser neutra e nao deve expor quem rejeitou.
- Em caso de aprovacao, a pessoa solicitante pode saber o resultado final de entrada no time, mas isso nao exige expor o aprovador.

## Funcoes visiveis na aprovacao

- `Atleta`
- `Comissao`
- `Diretoria`
- `Presidencia`

## Regras de persistencia por funcao

- `Atleta`
  - nao cria `user_team_roles`;
  - cria ou reaproveita `team_member`;
  - cria ou reativa vinculo esportivo da pessoa no time;
  - pode criar escopo por categoria em `team_squad_players`.
- `Comissao`
  - cria ou reaproveita `team_member`;
  - cria papel operacional quando aplicavel;
  - nao cria vinculo esportivo por si so;
  - pode criar escopo operacional por categoria em `team_squad_staff_assignments`;
  - pode criar funcao de tecnico por quadro em `team_squad_staff_frame_assignments`.
- `Diretoria`
  - cria ou reaproveita `team_member`;
  - cria `user_team_roles.role = DIRECTOR` quando houver usuario;
  - cria escopo operacional por categoria em `team_squad_staff_assignments` somente nos elencos em que a pessoa atua como diretoria.
- `Presidencia`
  - cria ou reaproveita `team_member`;
  - cria `user_team_roles.role = PRESIDENT` quando houver usuario;
  - representa autoridade global sobre todo o time;
  - deve sincronizar `team_squad_staff_assignments.role = PRESIDENT` em todos os `team_squads` ativos para que a presidencia apareca em todos os filtros da tela de elenco.

## Regra de UX da aprovacao

- A UI pode explicar que a pessoa aprovadora esta configurando a funcao inicial do novo integrante.
- A UI deve deixar claro quando uma combinacao e valida ou invalida.
- A UI nao deve dar a entender que qualquer combinacao marcada sera persistida literalmente no banco.
- Aprovar como comissao sem atleta nao deve exigir configuracao esportiva de jogador.
