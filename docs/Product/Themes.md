---
title: Themes
status: Draft
version: 0.3.0
owner: Product Architecture
last_update: 2026-07-06
related_documents: []
---

# Themes

## Objetivo

Permitir que times e usuários personalizem a experiência visual.

## Regras

1. Máximo de três cores principais.
2. Tema do time e tema do usuário são separados.
3. Modo claro/escuro é independente das cores.
4. Cards compartilháveis devem usar identidade visual do time.
5. Acessibilidade deve prevalecer sobre estética.
6. `preferred_theme_id` define o tema-base do usuário.
7. Overrides pessoais de tema ficam em `user_preferences.ui_*`.
8. O usuário pode copiar o tema de um time como ponto de partida; a origem pode ser registrada em `user_preferences.theme_source_team_id`.
9. Dentro da experiência de um time, o tema do time prevalece sobre o tema pessoal para manter consistência visual do time.

## Cores sugeridas

- Primary color.
- Secondary color.
- Accent color.
