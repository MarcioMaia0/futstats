---
title: Frontend Documentation
status: Review
version: 1.1.0
owner: Product Architecture
last_update: 2026-07-20
related_documents:
  - Frontend_Architecture.md
  - Components.md
  - Reusable_Building_Blocks.md
  - Screens/Team_Roster.md
  - Screens/Person_Player_Search.md
  - Screens/Icon_Preview.md
  - Screens/Notifications.md
---

# Frontend Documentation

## Objetivo

Documentar decisões de frontend.

## Princípios

- Mobile first.
- Componentização.
- Design system.
- Tema dinâmico.
- Internacionalização.
- Modo casual antes de modo avançado.

## Fonte de reutilização

Antes de definir novo componente, fluxo ou hook, consultar `Reusable_Building_Blocks.md`.

## Telas em desenvolvimento ativo

- `Screens/Login.md`
- `Screens/Sign_Up.md`
- `Screens/Create_Team_Wizard.md`
- `Screens/Team_Profile.md`
- `Screens/Team_Settings.md`
- `Screens/Team_Roster.md`
- `Screens/Person_Player_Search.md`
- `Screens/Notifications.md`
- `Screens/Icon_Preview.md`

Essas telas refletem o estado atual do app mobile com Supabase, elenco real, quadros por modalidade, solicitações e padronização visual por ícones.

## Próxima evolução estrutural

O app passará a suportar categorias operacionais do time por `team_squads`, combinando modalidade, idade e gênero.

Essa evolução deve começar por:

- documentação e migrations;
- Team Settings para cadastro de categorias;
- Team Roster para leitura filtrada por categoria;
- configuração de integrante para vincular o mesmo `player` a uma ou mais categorias.
