---
title: Screen: Team Schedule
status: Draft
version: 0.3.0
owner: Product Architecture
last_update: 2026-08-05
related_documents:
  - ../../API/Scheduled_Matches_API.md
  - ../../API/Matches_API.md
  - ../../Implementation/Schedule_Match_Foundation_Package.md
  - ../../Implementation/Database/Table_Spec_scheduled_matches.md
  - ../../Implementation/Database/Table_Spec_match_attendance_responses.md
  - Team_Profile.md
  - Team_Roster.md
---

# Team Schedule

## Objetivo

A tela Agenda concentra o calendario operacional do time. Ela deve mostrar o proximo jogo, permitir respostas de presenca, dar acesso aos detalhes do compromisso e expor acoes de gestao para diretoria e presidencia.

## Estado atual

Estado em 2026-08-05: a tela ja consome `get_team_scheduled_matches` via `teamScheduleService` para hidratar agenda, proximo jogo, resumo de presenca e contato do adversario quando o adversario e um time do app com contato configurado. Confirmacao/resposta de presenca ja persiste via `respond_scheduled_match_attendance` e reidrata a agenda. Ainda faltam edicao/cancelamento persistidos e a abertura real do fluxo de pre-jogo/partida operacional.

## Estrutura de layout

- A tela usa o mesmo padrao visual do perfil do time.
- O header usa o contexto do time e deve manter botao de voltar.
- Os filtros seguem o padrao do elenco:
  - modalidade;
  - categoria;
  - genero.
- A tela nao usa mais menu fixo de acoes rapidas; a acao de criar/agendar permanece no header para gestores.
- A rolagem segue o modelo em dois estagios do perfil do time: header/menu preservam comportamento sticky e o conteudo rola dentro do container principal.
- O conteudo depois do header deve usar o mesmo padding lateral do perfil do time, com largura maxima e padding aplicados no container interno, nao no scroll externo.

## Permissoes de superficie

As acoes de gestao ficam visiveis apenas para gestores do time.

Gestores no front:

- presidencia;
- diretoria.

Referencia atual de front: `isCurrentUserTeamManager(teamId)`.

## Card de proximo jogo

O card de proximo jogo deve mostrar:

- status do compromisso;
- confronto com nome do time, escudo em losango, `x`, escudo do adversario e nome do adversario;
- data, horario e local;
- modalidade, categoria/genero e distancia quando disponivel;
- resumo visual de presencas;
- botoes de acao em grid.

O layout principal do card usa o componente compartilhado de dominio `ScheduledMatchSummary`, que separa:

- confronto;
- data/status/local;
- chips inteligentes de contexto;
- resumo opcional de presenca.

Chips de modalidade, categoria, genero e quadros so devem aparecer quando acrescentarem informacao real ao contexto selecionado.

Botoes:

- `Cobrar presenca`: apenas gestores; cobra presenca daquela partida especifica.
- `Detalhes`: abre detalhes completos do compromisso.
- `Pre-jogo`: ponto de entrada para a etapa anterior ao apito inicial, ainda sem fluxo operacional persistido.
- `Responder`: abre opcoes de resposta diferentes de confirmacao direta.
- `Confirmar`: confirma presenca do usuario no jogo.

Ao confirmar, o botao deve mudar para `Confirmado`. O app nao deve exibir frase adicional abaixo dos botoes apenas para dizer que a presenca foi confirmada.

Ao responder com outra opcao, o botao `Responder` deve assumir o texto, icone e cor da opcao selecionada. O usuario pode alterar a resposta se acontecer algum imprevisto.

## Entrada de pre-jogo

O botao `Pre-jogo` representa preparacao operacional antes do apito inicial, nao inicio cronologico da partida.

Ele deve ser usado para futuros fluxos de:

- formalizacao de quem esta no local;
- separacao por quadro;
- escalacao real;
- abertura controlada da partida operacional em `matches`.

Regra de visibilidade atual:

- admin global do app ve sempre;
- em desenvolvimento, gestores do time e tecnico configurado para o quadro veem sempre;
- em producao, gestores do time e tecnico configurado para o quadro veem apenas no dia do evento.

Implementacao atual:

- `TeamScheduleScreen` calcula a permissao por `canShowMatchOperationEntryPoint`;
- o botao usa hooks:
  - `team-schedule-button-hero-pre-match`;
  - `team-schedule-details-button-pre-match`;
- ao tocar, abre apenas um preview informando que o fluxo de pre-jogo ainda sera desenvolvido.

## Opcoes de presenca

Opcoes previstas para resposta:

- confirmado;
- talvez;
- nao vou;
- pendente;
- lesionado;
- vou, mas nao vou jogar.

Os icones devem reforcar o significado do status e seguir a biblioteca visual ja usada no app.

## Detalhes do compromisso

A tela ou modal de detalhes deve repetir as informacoes principais do card e acrescentar:

- card de contato do time adversario, visivel apenas para gestores;
- lista de integrantes com resposta de presenca, separada por quadro em abas no mesmo padrao da tela de elenco;
- botoes `Responder` e `Confirmar`, visiveis para todos do time;
- acao para editar o agendamento, visivel para gestores;
- acao para cancelar o agendamento, visivel para gestores.

Editar deve ser preferido quando a mudanca for remarcacao ou ajuste de dados. Cancelar deve ser usado quando o compromisso deixou de existir.

### Contato do adversario

Quando o compromisso e contra outro time cadastrado (`opponent_type = APP_TEAM`) e esse time possui contato ativo configurado para o mesmo contexto de modalidade/categoria/genero, `get_team_scheduled_matches` retorna o contato em `opponent_summary.contact`.

O card de detalhes deve:

- aparecer para gestores;
- exibir avatar/nome/telefone/e-mail do contato quando existir;
- mostrar a mensagem `Nao existe um contato configurado para o time.` quando nao houver contato compativel;
- oferecer botao interno de conversa como placeholder desabilitado para o futuro app de mensagens;
- oferecer botao `WhatsApp` que abre `https://wa.me/<telefone>` com mensagem inicial quando o telefone for valido.

Hooks atuais:

- `team-schedule-details-card-opponent-contact`;
- `team-schedule-details-opponent-contact-title-row`;
- `team-schedule-details-opponent-contact-actions`;
- `team-schedule-details-opponent-contact-button-internal`;
- `team-schedule-details-opponent-contact-button-whatsapp`.

## Contrato de dados esperado

- `scheduled_matches` e a agenda oficial.
- Para jogo contra outro time cadastrado, usar `opponent_type = APP_TEAM` e `opponent_team_id`.
- `match_attendance_responses` armazena respostas de presenca.
- `matches` representa a partida operacional quando o jogo passa para execucao.
- A ponte entre agenda e partida operacional deve permanecer explicita.
- `get_team_scheduled_matches` deve retornar `attendance_groups` com membros elegiveis para o contexto do jogo.
- `get_team_scheduled_matches` retorna `attendance_groups` com `response_status` e `frame_types` por membro.
- `get_team_scheduled_matches` retorna `opponent_summary.contact` quando existir contato compativel no time adversario.
- Migrations aplicadas em 2026-08-05:
  - `20260803206000_include_attendance_member_frames_in_schedule_cards.sql`;
  - `20260803207000_create_team_contacts.sql`;
  - `20260805103000_include_opponent_contact_in_schedule_cards.sql`.

## Cobranca de presenca

- A cobranca usa `send_scheduled_match_attendance_reminders`.
- O escopo atual usado pelo front e `PENDING_AND_MAYBE`.
- A cobranca cria notificacoes para usuarios vinculados, nao para pessoas operacionais sem `user_id`.
- O cooldown correto e temporal: uma nova cobranca so deve ser permitida depois de 5 minutos em producao quando o agendamento esta publicado.
- Em dev, o front envia `enforce_rate_limit = false` para facilitar teste.
- A notificacao de cobranca usa o mesmo resumo visual `ScheduledMatchSummary` no modal de detalhes e o botao principal leva para a Agenda.

## Pendencias

- Implementar edicao e cancelamento persistidos.
- Implementar fluxo real de pre-jogo e ponte operacional para `create-match`.
- Validar responsividade da Agenda em larguras compactas, web mobile e orientacao horizontal.
