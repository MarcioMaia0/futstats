---
title: Database Tables
status: Draft
version: 0.8.0
owner: Product Architecture
last_update: 2026-07-30
related_documents: []
---

# Database Tables

## Objetivo

Listar as principais tabelas previstas para o FUTSTATS e sua finalidade.

> As colunas detalhadas de cada tabela estao em `../Implementation/Database/Table_Spec_*.md`. Este documento e um mapa de alto nivel.

## Identity

### accounts

Camada conceitual de autenticacao. Na implementacao atual, corresponde a `auth.users` do Supabase, nao a uma tabela propria em `public`.

### users

Representa a presenca autenticada da pessoa dentro da plataforma.

### app_admins

Representa administradores globais do app. Usuarios ativos nesta tabela podem atravessar restricoes normais de time para operacoes sensiveis previstas, como leitura de claims, aprovacao/rejeicao de consolidacoes e rollback administrativo.

### persons

Representa a identidade canonica da pessoa, com ou sem conta no app. Inclui dados base como nome, apelido, avatar, genero e data de nascimento.

Gestores podem editar nome, apelido e avatar de integrantes operacionais sem `public.users` vinculado via RPC de configuracao do integrante. Pessoas com usuario vinculado permanecem sob controle da propria conta.

### person_social_connections

Representa os links sociais publicos da pessoa canonica, reutilizaveis por atleta, dirigente, comissao, tecnico e outros papeis.

### person_claim_requests

Representa solicitacoes manuais de reivindicacao de uma pessoa operacional criada por um time.

### person_claim_request_notifications

Relaciona uma solicitacao de reivindicacao com as notificacoes individuais enviadas aos aprovadores.

### person_claim_merges

Representa uma consolidacao aplicada entre `source_person_id` e `target_person_id`, com subcaso esportivo opcional entre `source_player_id` e `target_player_id`.

### person_claim_merge_items

Guarda a trilha auditavel de itens alterados durante um merge, permitindo rollback administrativo futuro.

### user_preferences

Preferencias da experiencia da pessoa no app, incluindo tema-base, overrides pessoais de tema, privacidade e exibicao de nome.

### user_team_roles

Papeis contextuais de gestao ou participacao interna do usuario autenticado no time.

### roles

Reserva conceitual para futura evolucao de papeis customizaveis, alem do enum atual do produto.

## Teams

### teams

Representa um time.

### team_members

Representa o pertencimento-base entre pessoa e time.

### team_modalities

Representa as modalidades preferenciais declaradas pelo time, sem limitar partidas futuras em outras modalidades.

### team_players

Representa o vinculo esportivo oficial entre integrante-atleta e time.

### team_player_frame_defaults

Pre-configuracao logistica de quadro por modalidade para leitura de presenca e organizacao do elenco.

### team_staff_defaults

Configuracao padrao de staff do time, hoje focada em tecnico por modalidade.

### team_squads

Representa categorias operacionais internas do time por modalidade, idade e genero.

### team_squad_players

Representa o vinculo de atletas com categorias operacionais do time.

### team_squad_player_frame_assignments

Representa em quais quadros um atleta atua dentro de uma categoria operacional do time.

Tambem guarda o numero de camisa padrao daquele atleta naquele quadro.

### team_squad_player_frame_positions

Representa as posicoes do atleta em cada quadro de uma categoria operacional.

### team_squad_staff_assignments

Representa o vinculo de comissao, diretoria ou presidencia com categorias operacionais do time.

### team_squad_staff_frame_assignments

Representa funcoes da comissao por categoria e quadro, como tecnico do 1o ou 2o quadro.

A UI atual usa `HEAD_COACH` para exibir tecnico por quadro no elenco.

### team_settings

Configuracoes operacionais e de experiencia do time.

### team_social_connections

Conexoes sociais do time com plataformas externas.

### team_join_requests

Solicitacoes para entrar em um time.

### team_blocks

Bloqueios de interacao aplicados por gestores do time.

## Players

### players

Representa o perfil esportivo canonico do atleta.

### player_modalities

Modalidades declaradas do atleta.

### player_positions

Posicoes declaradas do atleta por modalidade.

### player_match_statistics

Projecao do desempenho factual do atleta por partida.

### player_profile_summary

Resumo principal pronto para o topo do perfil do atleta.

### player_statistics_summary

Agregacao geral do atleta.

### player_statistics_by_modality

Agregacao do atleta por modalidade.

### player_statistics_by_team_modality

Agregacao do atleta por time e modalidade.

### player_timeline_items

Timeline narrativa pronta do atleta.

### player_gallery_items

Itens da galeria social do atleta.

### player_gallery_group_counters

Contadores rapidos da galeria do atleta.

### player_performance_series

Serie temporal pronta para graficos do atleta.

### player_style_inference

Inferencia contextual do estilo de jogo do atleta.

## Scheduled Matches

### scheduled_matches

Representa o compromisso futuro de jogo antes da partida operacional.

### match_attendance_responses

Respostas de presenca ao compromisso agendado, por integrante do time.

## Matches

### matches

Representa a partida operacional. No estado atual, cada `match` ja representa um quadro especifico.

### match_players

Atletas relacionados a partida por time, inclusive avulsos.

### match_players_positions

Posicoes realmente usadas pelo atleta no contexto daquela partida.

### match_staff

Staff efetivo da partida, como tecnico.

### match_operator_assignments

Distribuicao de responsabilidades operacionais da partida entre usuarios autenticados.

### match_events

Linha fina de acontecimentos e scout contextual da partida.

### match_substitutions

Substituicoes detalhadas da partida.

### match_goals

Camada operacional sensivel de gols e leitura de placar.

### match_opponent_players

Elenco adversario contextual daquela partida.

### match_ratings

Notas sociais e contextuais da partida para jogadores e tecnico, separando `PEER` e `GENERAL`.

### match_cards

Cards compartilhaveis gerados a partir da partida.

### match_status_history

Possivel evolucao futura para trilha de estados da partida. Nao e tabela canonica do estado atual.

### match_links

Possivel evolucao futura para relacionar partidas entre si. Nao e tabela canonica do estado atual.

## Venues and Opponents

### venues

Locais, quadras e campos.

### local_opponents

Adversarios privados por time.

### local_opponent_players

Jogadores adversarios privados, reutilizaveis, ligados a um `local_opponent`.

## Referees

### referees

Cadastro mestre de arbitros formais.

### match_referees

Arbitragem efetiva vinculada a partida, podendo ser formal, ad-hoc ou externa nao identificada.

### referee_reviews

Avaliacoes da atuacao da arbitragem na partida.

## Social

### posts

Publicacoes.

### comments

Comentarios.

### reactions

Reacoes.

### follows

Relacoes de seguir entre usuarios, times e atletas.

### media_assets

Imagens e videos persistidos.

### notifications

Notificacoes da plataforma.

### post_distribution_attempts

Persistencia operacional das tentativas de distribuicao externa de posts.

## Statistics

### metric_definitions

Define metricas e semanticas analiticas.

### statistics_snapshots

Snapshots agregados prontos para leitura mais rapida.
