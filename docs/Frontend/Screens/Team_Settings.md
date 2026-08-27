---
title: Screen: Team Settings
status: Draft
version: 1.7.0
owner: Product Architecture
last_update: 2026-08-05
related_documents:
  - ../../Implementation/Database/Table_Spec_team_settings.md
  - ../../Implementation/Database/Table_Spec_team_contacts.md
  - ../../Implementation/Database/Table_Spec_team_contact_squads.md
  - ../../Implementation/Database/Table_Spec_team_social_connections.md
  - ../../Implementation/Database/Table_Spec_team_squads.md
  - ../../Implementation/Database/Table_Spec_team_squad_players.md
  - ../../API/Teams_API.md
  - Team_Profile.md
  - ../../Implementation/Services/Instagram_Team_Connection_Status.md
---

# Screen: Team Settings

## Objetivo

Permitir que pessoas com gestão do time configurem comportamento, identidade complementar e integrações sociais do time.

## Regra de fronteira com o perfil público

- Esta tela controla configurações internas e operacionais.
- O perfil público do time pode exibir links públicos e identidade visual.
- Esta tela não representa, por padrão, conteúdo público do time.
- Status de conexão, preferência de publicação e ações administrativas pertencem apenas ao contexto de gestão.

## Seções iniciais

- identidade complementar do time;
- aparência do app com as cores do time;
- modalidades e quantidade padrão de quadros por modalidade;
- categorias operacionais do time;
- contato do time;
- quadra principal;
- quadras do time;
- comentários e reações;
- redes sociais conectadas;
- preferências de publicação de eventos.

## Seção: Modalidades

### Objetivo

Permitir que a gestão configure quais modalidades o time pratica e a quantidade padrão de quadros usada em cada modalidade.

### Campos

- `modalities`
- `default_match_frame_count` por modalidade

### Regras

- opções visuais devem respeitar as cores do tema ativo do time;
- não usar cores mockadas nesta tela;
- cada modalidade selecionada deve exibir controles de quantidade de quadros;
- valores aceitos: `1` ou `2`;
- o botão `Salvar alterações` deve persistir a coleção final em `team_modalities`;
- `default_match_frame_count` deve ser gravado em `team_modalities.default_match_frame_count`;
- remover uma modalidade deve remover ou inativar sua configuração operacional, conforme contrato final do serviço.

## Seção: Categorias operacionais

### Objetivo

Permitir que times maiores organizem elencos por modalidade, idade e gênero.

### Exemplos

- Futsal Sub-15 Masculino
- Futsal Sub-17 Masculino
- Society Adulto Feminino
- Campo Sub-12 Misto

### Regras

- categorias são registros de `team_squads`;
- categoria não é outro time;
- times pequenos podem operar sem exibir essa seção como obrigatória;
- uma categoria deve ter modalidade;
- categoria etária e gênero devem ser configuráveis;
- a UI deve esconder filtros de categoria quando existir apenas uma categoria relevante;
- vincular jogadores a categorias pertence à tela de integrantes/elenco, não necessariamente à criação da categoria.

### Status atual

Estado em 2026-07-20:

- a tela carrega categorias ativas de `team_squads`;
- a gestão pode criar, editar e inativar categorias;
- categorias são agrupadas visualmente por modalidade configurada no time;
- a tela respeita as cores do tema do time;
- salvar modalidades sincroniza categorias gerais padrão para modalidades ativas.

Estado em 2026-08-05:

- o container de categorias da secao Modalidades deve exibir o recorte completo por categoria e genero quando uma mesma categoria existir em mais de um genero;
- exemplo esperado: `Sub-20 Masculino` e `Sub-20 Feminino`, em vez de apenas `Sub-20`.

## Seção: Contato do time

### Objetivo

Permitir que a gestão cadastre pessoas responsáveis por contato operacional de jogo por contexto real do time.

O contato pode ser:

- pessoa/user já vinculado ao app;
- pessoa operacional do time sem user;
- contato externo/manual, sem `person_id` nem `user_id`.

### Campos

- nome do contato;
- telefone/WhatsApp, obrigatório;
- e-mail, opcional;
- contextos de responsabilidade, persistidos por `team_squad_id`.

### Regras de busca

- O campo `Nome do contato` busca dentro da base do time.
- A busca deve considerar nome completo, apelido, `persons.search_name`, username e display name do usuário.
- Sugestões aparecem em container absoluto abaixo do campo.
- Ao selecionar uma sugestão:
  - se houver `user_id`, o front preenche telefone/e-mail disponíveis e permite edição;
  - se não houver `user_id`, o front preenche nome/person;
  - se nenhuma sugestão for selecionada, o cadastro permanece manual.

### Regras de contexto inteligente

O modal de contato usa a mesma logica conceitual da configuracao de tecnico, sem a parte de quadro:

- os contextos sao derivados de `team_squads` ativos;
- a UI apresenta botoes por contexto real do time, agrupados por modalidade quando necessario;
- cada escolha corresponde diretamente a um ou mais `team_squad_id`;
- nao gravar modalidade/categoria/genero como texto livre;
- a selecao de squads e independente de quadro, porque contato responde pelo contexto do time, nao pela escala do jogo.

O campo de telefone usa a mesma mascara/padrao da tela de criacao de login.

### Card de listagem

O card `Contato do time` em configurações:

- lista contatos com `PersonAvatarSummary`;
- mostra badges inteligentes de contexto;
- usa `Todos os contextos` quando o contato cobre todos os squads ativos;
- mostra apenas a modalidade quando o contato cobre todos os squads daquela modalidade;
- mostra modalidade + categoria quando cobre todos os gêneros daquela categoria;
- mostra modalidade + categoria + gênero apenas quando precisa diferenciar.

### Status atual em 2026-08-05

- O front local foi implementado em `TeamSettingsScreen`.
- O service local `teamContactsService.ts` foi criado.
- A migration `20260803207000_create_team_contacts.sql` foi aplicada remotamente via Supabase MCP.
- O modal salva contatos reais por `save_team_contact`.
- A busca visual usa `search_team_contact_candidates`.
- A lista usa `get_team_contacts`.
- Os botões circulares de adicionar da tela foram padronizados com componente local `AddCircleButton`.

## Seção: Aparência do app com as cores do time

### Objetivo

Permitir que a gestão escolha como as cores oficiais do time serão aplicadas visualmente no app, sem alterar a ordem oficial dessas cores.

### Contexto

- As cores oficiais do time ficam em `teams` como:
  - `first_color`
  - `second_color`
  - `third_color`
- Esta seção não muda a identidade oficial do time.
- Esta seção define apenas a aplicação visual dessas cores em superfícies do app.

### Campos sugeridos

- `ui_primary_color_source`
- `ui_secondary_color_source`
- `ui_background_color_source`

### Regras

- cada campo escolhe como o app mapeia visualmente:
  - `FIRST_COLOR`
  - `SECOND_COLOR`
  - `THIRD_COLOR`
- a pessoa gestora deve ver preview da composição antes de salvar;
- o preview deve deixar claro, por exemplo, qual cor ficará em:
  - destaque principal;
  - elementos secundários;
  - fundo ou superfície dominante;
- essa configuração existe porque a melhor ordem visual para a interface nem sempre é idêntica à ordem oficial das cores do time;
- a UI deve preservar a linguagem da várzea ao mostrar as cores oficiais como:
  - primeira cor
  - segunda cor
  - terceira cor

## Seção: Redes sociais conectadas

### Objetivo

Permitir cadastrar e vincular as contas oficiais do time em plataformas externas.

### Plataformas iniciais

- YouTube
- Instagram
- TikTok

### Campos e elementos esperados

- handle ou URL pública de cada plataforma;
- status da conexão;
- ação `Conectar` ou `Reconectar`;
- ação `Desconectar`, quando aplicável;
- toggle `Publicar eventos do time nesta rede`;
- informação de última validação da conexão, quando existir.

### Regras

- cadastro de handle público pode existir antes da conexão completa;
- publicação simultânea só é permitida quando a conexão estiver válida;
- a pessoa gestora deve poder desligar publicação automática por plataforma;
- a decisão final de publicar ou não um evento ainda pertence ao fluxo do evento;
- a configuração aqui define capacidade e preferência padrão, não obrigação.

### Tratamento de falha na UI

Se o problema for estrutural da conexão, esta é a tela principal para correção.

Estados esperados por plataforma:

- `Conectado`
- `Conexão pendente`
- `Conexão expirada`
- `Reconexão necessária`
- `Falha de publicação`
- `Publicação desativada`

### Ações corretivas

- `Conectar`
- `Reconectar`
- `Validar novamente`
- `Desconectar`
- `Ativar publicação`
- `Desativar publicação`

### Relação com retry manual de posts

- Quando a falha do evento apontar problema estrutural da conta ou da permissão, a pessoa gestora deve ser trazida para esta tela.
- Esta tela não executa retry do post diretamente.
- O retry do post pertence ao contexto do evento/post.
- Esta tela corrige capacidade estrutural da conta para que um retry futuro possa acontecer.

### Regra de UX

- falha de rede social não deve parecer falha do evento social em si;
- a tela deve explicar o próximo passo correto;
- a pessoa gestora deve entender se o problema é conexão, permissão, expiração ou falha temporária.

### Contrato esperado com a API

- carregar estado atual:
  - `GET /api/v1/teams/:team_id/social-connections`
- editar handle, URL e preferência:
  - `PATCH /api/v1/teams/:team_id/social-connections/:platform`
- iniciar OAuth:
  - `POST /api/v1/teams/:team_id/social-connections/:platform/connect/start`
- concluir OAuth:
  - `POST /api/v1/teams/:team_id/social-connections/:platform/connect/complete`
- desconectar:
  - `POST /api/v1/teams/:team_id/social-connections/:platform/disconnect`
- validar ou revalidar:
  - `POST /api/v1/teams/:team_id/social-connections/:platform/validate`

### Status atual de implementacao

Estado em 2026-07-16:

- a tela ja carrega e grava os dados publicos em `team_social_connections`;
- Instagram e a primeira plataforma com wiring real iniciado para OAuth;
- o callback web ja pode retornar para `/?screen=team-settings&social_provider=instagram`;
- a conclusao real do fluxo ainda depende de:
  - app configurado na Meta;
  - redirect URI oficial cadastrada;
  - segredos configurados no projeto Supabase;
  - conta Instagram profissional para teste ponta a ponta.

Documento de acompanhamento tecnico:

- `docs/Implementation/Services/Instagram_Team_Connection_Status.md`

## Seção: Preferências de publicação

### Campos sugeridos

- `default_publish_team_events`

### Regras

- esse campo sugere o comportamento padrão para novos eventos do time;
- cada evento ainda pode sobrescrever essa sugestão no momento da publicação.
