---
title: Screen: Theme Settings
status: Draft
version: 0.9.0
owner: Product Architecture
last_update: 2026-07-30
related_documents:
  - Settings.md
  - ../../Domain/Experience.md
  - ../../Implementation/Database/Table_Spec_user_preferences.md
  - ../../Implementation/Database/Table_Spec_themes.md
  - ../../Implementation/Database/Table_Spec_team_settings.md
---

# Screen: Theme Settings

## Objetivo

Permitir que a pessoa escolha como a interface deve ser colorida e de onde vem o tema visual principal.

## Elementos

- Seletor de tema: Claro / Escuro / Tema do time quando aplicavel.
- Preview resumido do tema selecionado.
- Bloco informativo quando o tema do time estiver indisponivel.
- Link opcional para o perfil do time quando o tema vier do time.

## Campos

- `preferred_theme_id` - nullable. Origem: `user_preferences.preferred_theme_id`.
- `theme_source_team_id` - nullable. Origem: `user_preferences.theme_source_team_id`.
- Overrides pessoais de tema:
  - `ui_surface_base_color`
  - `ui_surface_card_color`
  - `ui_text_primary_color`
  - `ui_text_muted_color`
  - `ui_accent_primary_color`
  - `ui_accent_on_primary_color`
  - `ui_border_default_color`

## Regras de UX

- Priorizar clareza e simplicidade.
- Exibir apenas as tres escolhas principais no estado atual do produto.
- `Tema do time` so deve aparecer quando a pessoa estiver vinculada a pelo menos um time com tema padrao configurado.
- Se a pessoa estiver em mais de um time, usar o time em contexto atual; na ausencia de contexto, usar o ultimo time ativo.
- Quando o time nao tiver tema configurado, mostrar fallback para Claro ou Escuro sem erro visual.
- Preview deve refletir cores principais antes de salvar, sem exigir navegação adicional.
- Textos via i18n; tokens de tema e cores canonicas.
- A configuracao do usuario usa o componente global `AppThemeEditorModal`.
- A tela de configuracao do usuario pode buscar um time e copiar as cores do tema desse time como ponto de partida.
- Copiar tema de um time nao vincula o usuario ao time e nao altera permissoes; apenas persiste as cores em `user_preferences`.
- Dentro da experiencia de time, o tema do time continua prevalecendo sobre o tema pessoal para preservar a identidade visual do time.

## Estados

- loading;
- error;
- success;
- offline quando aplicavel.

## Eventos

- carregar temas disponiveis para a pessoa;
- atualizar `user_preferences.preferred_theme_id`;
- atualizar overrides pessoais `ui_*` em `user_preferences`;
- atualizar `user_preferences.theme_source_team_id` quando o tema for copiado de um time;
- salvar via `PATCH /api/v1/me/preferences`;
- reidratar o tema ativo da sessao apos salvar.

## Estado implementado em 2026-07-30

- A configuracao de tema do usuario esta dentro de `UserSettingsScreen`.
- A edicao usa o componente global `AppThemeEditorModal`.
- O usuario pode buscar um time e copiar as cores do tema desse time como ponto de partida.
- Copiar tema nao vincula o usuario ao time e nao altera permissoes.
- Migration `20260729190000_add_user_theme_overrides.sql` foi aplicada remotamente.
- `user_preferences` persiste `theme_source_team_id` e overrides pessoais `ui_*`.
- `userPreferencesService` le e salva `themeOverrides` e `themeSourceTeamId`.
- A persistencia dos overrides pessoais usa a RPC `save_current_user_theme_overrides(p_payload jsonb)`, que garante criacao/atualizacao da linha em `user_preferences`.
- `AppRoot` hidrata as preferencias pessoais e reidrata a experiencia apos salvar.
- Dentro da experiencia de time, o tema do time continua prevalecendo sobre o tema pessoal.
