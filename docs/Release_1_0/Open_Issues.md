---
title: Open Issues
status: Review
version: 1.7.0
owner: Product Architecture
last_update: 2026-08-25
related_documents:
  - ./Current_Project_Status.md
  - ./Launch_Snapshot_Build_Sequence.md
  - ../QA/Phase_6_Regression_Checklist.md
  - ../Operations/Supabase_Hardening_Phase_6.md
---

# Open Issues

## Objetivo

Registrar decisoes e lacunas ainda abertas no estado atual do projeto.

## Decisoes ja fechadas

- Stack atual: React Native + Expo no mobile.
- Backend atual: Supabase remoto.
- Autenticacao atual: Supabase Auth com e-mail/senha e Google OAuth.
- Login por identificador: e-mail, username ou telefone de contato resolvido por RPC.
- Storage inicial: Supabase Storage.
- Avatares de usuario: bucket publico `user-avatars` com URL persistida em `public.users.avatar_url`.
- Modalidades do time: `team_modalities`.
- Quantidade padrao de quadros por modalidade: `team_modalities.default_match_frame_count`.
- Categorias operacionais: `team_squads`.
- Vinculos esportivos por categoria/quadro: `team_squad_players`, `team_squad_player_frame_assignments` e `team_squad_player_frame_positions`.
- Vinculos operacionais por categoria/quadro: `team_squad_staff_assignments` e `team_squad_staff_frame_assignments`.
- Consolidacao de historico: fluxo de solicitacao, aprovacao, rejeicao, notificacoes, area administrativa e rollback estao funcionando.
- Perfil do integrante: manter como modal por enquanto; evoluir para tela dedicada apenas se a complexidade voltar a crescer.
- Regressao manual da fase 6: validada nos perfis alvo informados em 2026-08-01.
- Hardening inicial de grants/search_path da fase 6: aplicado remotamente via Supabase MCP em 2026-08-01.
- Fundacao de banco para agenda + partida operacional: aplicada remotamente via Supabase MCP em 2026-08-01, em cinco migrations MCP `create_schedule_match_foundation_*`.
- Agenda: a tela deve concentrar proximo jogo, respostas de presenca, detalhes do compromisso e acoes de gestao.
- Agenda: o menu rapido fixo de gestores foi removido; criacao/agendamento fica no header e as acoes operacionais ficam no card/modal do compromisso.
- Agenda: o card de proximo jogo nao deve ter acao generica de agendar; deve oferecer responder/confirmar, detalhes e cobranca de presenca para gestores.
- Agenda: o ponto de entrada anterior ao apito inicial chama `Pre-jogo`, nao `Iniciar partida`.
- Pre-jogo: a pre-selecao e a escalacao de titulares ja usam componentes reutilizaveis de quadra e atleta.
- Operacao ao vivo: `TeamMatchLiveScreen` existe como prototipo visual local, ainda sem persistencia real de eventos.
- Localidade de time: nao usar `Zona/regiao` como campo principal; usar estado, cidade e bairro. Quando houver quadra principal com localizacao confiavel, ela deve ser a referencia preferencial para busca por raio.
- Supabase MCP: nao usar `oauth_resource` neste projeto, pois pode gerar erro OAuth `resource: Invalid input: expected string, received array`.

## Produto

- Definir branding final.
- Definir nomes comerciais dos planos.
- Definir limites do plano gratuito.
- Definir se havera verificacao de times no recorte inicial.
- Definir politica de conteudo publico.
- Definir o nivel de exposicao publica do elenco, comissao, diretoria e presidencia em times abertos.

## Desenvolvimento ativo

- Preparar lotes separados para indices de FKs faltantes, RLS initplan e consolidacao de policies permissivas.
- Reconciliar o historico remoto/local de migrations sem `supabase db push` cego e sem `migration repair` sem plano explicito.
- Conectar o fluxo real de `Pre-jogo` a persistencia de `matches`, `match_players`, `match_players_positions` e `match_staff`.
- Substituir dados fakes das telas de pre-jogo/jogo ao vivo por leituras reais.
- Montar payload fake de eventos aderente ao contrato de `match_events` para validar a timeline antes de criar migration.
- Persistir as acoes restantes da Agenda: editar e cancelar compromisso.
- Substituir placeholders de ultima publicacao, elenco em destaque e agenda por leituras reais.

## UX

- Continuar a troca gradual de texto por icones nas telas principais.
- Consolidar a tela `Icon Preview` como referencia de icones e evitar divergencia entre telas.
- Validar a solucao atual de rolagem sticky do perfil do time em aparelhos pequenos e orientacao horizontal.
- Consolidar o contrato de padding/responsividade das telas com shell de time para evitar divergencia entre Perfil do time, Elenco e Agenda.
- Validar a tela Agenda em larguras compactas, web mobile e orientacao horizontal, especialmente o grid de botoes do card e o modal de detalhes.
- Revisar contraste e legibilidade com temas de time, evitando cores mockadas em telas configuraveis.

## Dados e seguranca

- Revisar `social_connection_secrets`: decidir se RLS sem policies e intencional para manter a tabela inacessivel por API.
- Preparar testes automatizados ou checklist recorrente para:
  - login por identificador;
  - criacao de conta com telefone;
  - criacao de time;
  - settings de time;
  - criacao rapida de jogador;
  - aprovacao de solicitacao;
  - avatar do provider social;
  - elenco por modalidade e quadro;
  - consolidacao de historico;
  - rollback administrativo;
  - admin global sem membership direto.
- Verificar comportamento de usuarios antigos que ainda tenham `avatar_url` apontando diretamente para provider externo.
- Validar remotamente o estado da migration/localidade/geolocalizacao antes de assumir que a busca por raio esta pronta para dados reais.
- Ajustar a busca de bairro para priorizar bairros/localidades e evitar sugestoes de rua como resultado principal.
- Rodar lint SQL local quando a stack local do Supabase estiver operacional.
