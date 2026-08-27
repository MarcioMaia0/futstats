---
title: Tela Perfil do Usuario
status: em desenvolvimento
updated_at: 2026-07-30
---

# Tela Perfil do Usuario

## Objetivo

Centralizar a area da pessoa logada no app.

A tela e acessada pelo botao `team-experience-bottom-bar-button-profile` da barra inferior das telas do time.

A barra inferior compartilhada do app e renderizada pelo componente `AppBottomBar`.
O menu rapido `account-menu-card` pertence ao `AppBottomBar`, pois e acionado pelo item Perfil da barra inferior. O `AppRoot` continua responsavel apenas por controlar estado aberto/fechado e executar as acoes globais de abrir perfil e sair do app.

## Entrada pela barra inferior

O botao `team-experience-bottom-bar-button-profile` nao abre a tela diretamente.

Ele abre um menu rapido de conta com:

- `Perfil`
  - navega para `UserProfileScreen`.
- `Sair do app`
  - executa logout pelo fluxo existente de auth e retorna para login pelo listener de sessao.

## Estrutura da tela

- `Perfil`
  - tela completa do usuario, com dados visiveis sobre a pessoa logada.
- `Minhas solicitacoes`
  - acessada pelo menu superior de acao rapida.
  - tambem acessada por card proprio dentro de `UserSettingsScreen`.
  - usa a tela dedicada `UserRequestsScreen`.
  - deve funcionar como historico geral de solicitacoes do usuario, nao apenas consolidacao de historico.
  - estado implementado atual: lista solicitacoes de reivindicacao/consolidacao de historico abertas pelo usuario autenticado via `get_my_person_claim_requests(true)`.
  - solicitacoes pendentes podem ser canceladas via `cancel_person_claim_request`.
  - quando aberta pelo perfil, o botao voltar retorna para `UserProfileScreen`.
  - quando aberta pelas configuracoes, o botao voltar retorna para `UserSettingsScreen`.
- `Configuracoes`
  - acessada pelo item `Configurar` do menu superior de acao rapida.
  - tela dedicada `UserSettingsScreen`.
  - permite editar foto, nome completo, apelido, usuario, genero, data de nascimento e telefone.
  - salva identidade/contato via RPC `save_current_user_profile_settings(jsonb)`.
  - o email e exibido como campo bloqueado porque pertence ao Supabase Auth.
- `Publicar`
  - ja existe no menu superior de acao rapida como placeholder para futuros fluxos sociais.

## Comportamento responsivo

- A tela usa o mesmo padrao de header da tela do time:
  - botao voltar à esquerda;
  - icones à direita;
  - menu superior de acao rapida abaixo do header.
- A rolagem usa dois estagios via `TeamProfileCollapsibleLayout`:
  - primeiro o header superior recolhe;
  - depois o conteudo rola sob o menu de acao rapida.

## Hooks principais

- `user-profile-container-main`
- `user-profile-container-header`
- `user-profile-button-back`
- `user-profile-text-header`
- `user-profile-button-settings`
- `user-profile-button-logout`
- `user-profile-container-fixed-quick-actions`
- `user-profile-container-quick-actions`
- `user-profile-button-quick-action-my-requests`
- `user-profile-button-quick-action-publish`
- `user-profile-button-quick-action-settings`
- `user-profile-container-scroll`
- `user-profile-card-summary`
- `user-profile-summary-person`
- `user-profile-card-profile-details`
- `user-profile-card-settings`
- `account-menu-card`
- `account-menu-button-profile`
- `account-menu-button-logout`
- `user-requests-container-main`
- `user-requests-container-header`
- `user-requests-container-scroll`
- `user-requests-card-intro`

## Status

Primeira versao implementada em:

- `apps/mobile/src/features/profile/screens/UserProfileScreen.tsx`
- `apps/mobile/src/features/profile/screens/UserRequestsScreen.tsx`

Configuracoes ja implementadas:

- formulario de identidade com `ImagePreviewCard`;
- mascara de data `00/00/0000`;
- mascara de telefone `(00)00000-0000`;
- persistencia de identidade/contato;
- configuracao de tema do usuario com opcao de copiar tema de time;
- acesso a `Solicitar consolidacao` e `Minhas solicitacoes`.
- card proprio `Minhas solicitacoes`, separado do card `Consolidacoes de historico`;
- card de publicacoes com abas Futstats, Instagram, TikTok e YouTube;
- card reservado para seguidores/seguindo;
- atualizacao imediata do avatar na barra inferior apos salvar.

Ainda pendente:

- persistir preferencias de publicacao do usuario;
- implementar seguidores/seguindo;
- finalizar a tela/fluxo de busca para `Solicitar consolidacao`;
- criar a UI administrativa de rollback/listagem de consolidacoes aplicadas;
- evoluir a tela para receber outras solicitacoes alem de reivindicacao de historico, se necessario.
