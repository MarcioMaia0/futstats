---
title: Notification Strategy
status: Draft
version: 1.0.0
owner: Product Architecture
last_update: 2026-07-09
---

# Notification Strategy


## Objetivo

Definir a estratégia de notificações do FUTSTATS.

## Tipos de notificação

- convite para time;
- jogo agendado;
- resultado publicado;
- comentário recebido;
- avaliação liberada;
- card gerado;
- scout pendente;
- alerta de adversário com histórico ruim;
- lembrete de jogo.

## Regras

1. Notificações sociais podem aumentar retenção.
2. Notificações operacionais devem ajudar o jogo a acontecer.
3. Usuário deve controlar preferências.
4. Notificação não deve parecer spam.
5. Times podem configurar lembretes padrão.

## Implementacao push atual

Atualizado em 2026-08-03:

- O canal in-app continua sendo a fonte canonica em `public.notifications`.
- O canal push usa `user_push_tokens`, `notification_push_outbox` e a Edge Function `process-notification-push`.
- O app mobile registra token Expo com `upsert_my_push_token` depois do login.
- `create_notification(...)` enfileira push de forma idempotente.
- A Edge Function processa a outbox com service role, envia para Expo Push API usando `sound: default` e desativa tokens rejeitados como `DeviceNotRegistered`.
- Push e efeito derivado: falha de Expo, rede ou token nao deve desfazer o fluxo principal.
- A execucao automatica da Edge Function deve ser feita por Cron/Scheduled Function ou chamada server-side autorizada usando `PUSH_PROCESSOR_SECRET`.

## Canais

- Push.
- E-mail.
- WhatsApp futuramente.
- Notificações internas.

## Observação futura: cobrança de presença por WhatsApp

- O fluxo principal de confirmação de presença deve acontecer dentro do app.
- No futuro, a gestão do time pode ganhar uma ação opcional de cobrança de presença por WhatsApp.
- A ideia é disparar mensagem individual, e não depender inicialmente de grupo do WhatsApp.
- Essa mensagem pode conter:
  - arte/card do jogo, quando existir;
  - link profundo para abrir o app diretamente na tela de confirmação de presença.
- O uso desse canal deve ser tratado como recurso opcional e potencialmente pago, por depender de fornecedor externo e custo por mensagem.
- O estado atual do produto não deve depender desse canal para que o fluxo de presença funcione.
