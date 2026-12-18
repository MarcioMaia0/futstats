---
title: Supabase Hardening - Lotes de 2026-12-17 (runbook de aplicacao)
status: Applied in production (H1-P-F, M, S7, H5, limpeza e A em 2026-12-18; H4b pendente)
version: 1.2.0
owner: Product Architecture
last_update: 2026-12-18
related_documents:
  - ./Supabase_Diagnostico_2026-12-17.md
  - ./Supabase_Hardening_Phase_6.md
---

# Supabase Hardening - Lotes de 2026-12-17

Implementa os lotes H1-H4b e P-A-P-F do diagnostico de 2026-12-17. Lotes M, A, R e Config
ficaram fora (sao projetos proprios ou acao no Dashboard).

## Validacao feita

Ambiente local montado a partir de um dump de schema do remoto (`supabase db dump --linked`,
somente leitura), em `~/futstats-local` no WSL `Ubuntu-ROA`, separado do repositorio.
Motivo: as migrations do repositorio nao reproduzem o remoto (a `20260717163000` falha em
`team_join_requests.reviewed_at`, coluna que nenhum arquivo cria - ver lote R).

- pgTAP: 80 testes em `supabase/tests/` (H1, H2, H3, H4/H4b e P-*), todos passando.
  O teste do H1 tambem foi rodado contra o estado anterior: 10 de 12 falham (detecta a brecha).
- P-E: comando do cron executado numa transacao revertida: outbox vazia -> 0 chamadas HTTP;
  1 item pendente -> 1 chamada.
- App web (Expo) contra o banco local: cadastro, bootstrap, caminho inicial, criacao de time
  com modalidade/categoria/Instagram, configuracoes do time (teams, team_settings,
  team_modalities, team_squads), desconectar Instagram (upsert em team_social_connections),
  perfil (get_my_person_profile com birth_date), edicao de perfil, agenda. Nenhuma resposta
  4xx/5xx. Chamadas REST diretas maliciosas (trocar person_id, deleted_at, username) -> 403.
- `tsc --noEmit` do app sem erros. Edge Function nao foi checada com Deno (nao instalado).

Nao validado localmente: login Google/Apple (sincronizacao de avatar), conexao real com o
Instagram (Edge Function), envio real de push.

## Arquivos

| Ordem | Arquivo | Lote | Pre-requisito |
|---|---|---|---|
| 1 | `20261217120000_harden_users_update_grants_h1.sql` | H1 | - |
| 2 | `20261217121000_harden_governance_write_policies_h2.sql` | H2 | - |
| 3 | `20261217122000_harden_operational_write_policies_h3.sql` | H3 | - |
| 4 | `20261217123000_harden_sensitive_columns_h4.sql` | H4 | - (ver nota da Edge Function abaixo) |
| 5 | `20261217125000_add_priority_fk_indexes_pa.sql` | P-A | - |
| 6 | `20261217130000_drop_redundant_indexes_pb.sql` | P-B | - |
| 7 | `20261217131000_rls_initplan_pc.sql` | P-C | - |
| 8 | `20261217132000_split_overlapping_policies_pd.sql` | P-D | P-C aplicado |
| 9 | `20261217133000_push_cron_only_when_pending_pe.sql` | P-E | - |
| 10 | `20261217134000_optimize_boot_and_schedule_rpcs_pf.sql` | P-F | - |
| 11 | `20261217140000_harden_persons_birth_date_h4b.sql` | H4b | **Versao do app com `get_my_person_profile` em uso** |

O H4b e aplicado por ultimo e separado, quando a nova versao do app estiver publicada.
Ate la ele aparece como "local only" no `migration list`.

## Mudancas fora do banco (precisam ir junto)

1. `supabase/functions/team-social-instagram/index.ts`: referencias de token
   (`access_token_ref`, `refresh_token_ref`) lidas e gravadas com o service role. A gravacao
   publica continua com a sessao do usuario (a RLS continua decidindo quem e gestor).
   Em 2026-12-17 a funcao **nao estava publicada** em producao (so `process-notification-push`),
   entao o H4 nao depende de deploy. Quando a integracao for publicada, usar esta versao: a
   antiga receberia 42501 ao gravar o token.
2. `apps/mobile/src/features/profile/services/userProfileService.ts`: o proprio perfil
   (com `birth_date`) vem de `get_my_person_profile()` (criada no H4). Entra no proximo build
   do app; o H4b so depois que esse build estiver em uso.

## Como aplicar em producao

**Nao usar `supabase db push`.** O historico remoto diverge do local (diagnostico secao 6):
o push tentaria aplicar migrations antigas que so existem no repositorio. Aplicar arquivo por
arquivo, na ordem da tabela, registrando com o **mesmo nome do arquivo** (regra do documento de
hardening): `apply_migration` do MCP com `read_only=false` numa sessao dedicada, ou o SQL editor
seguido do registro em `supabase_migrations.schema_migrations`.

Antes de comecar:
- Rodar os advisors (security e performance) e guardar o resultado.
- Confirmar que nao houve mudanca de schema no remoto desde o dump de 2026-12-17
  (os arquivos P-B, P-C e P-D foram gerados a partir do catalogo dessa data).
- Guardar `pg_get_functiondef` de `bootstrap_current_user` e `get_team_scheduled_matches`
  (rollback do P-F) e o `command` do job 1 do cron (rollback do P-E, tambem no arquivo).

Depois de cada lote: advisors e a regressao focada da tabela abaixo.

| Lote | Regressao focada no app |
|---|---|
| H1 | Login (inclusive Google/Apple), troca de avatar, edicao de perfil |
| H2 | Criar time, pedir entrada, aprovar/rejeitar, eleicao de presidente |
| H3 | Agenda (criar, responder presenca, cobrar), pre-jogo, escalacao, contatos |
| H4 | Conectar/validar/desconectar Instagram, perfil, elenco, busca de pessoas |
| P-A/P-B | Nenhuma funcional |
| P-C/P-D | Notificacoes, tema pessoal, configuracoes do time, categorias, avatares/crest |
| P-E | Push de lembrete de presenca e de aprovacao chegam em ate 1 minuto |
| P-F | Abrir o app (boot), Agenda e card de proximo jogo |
| H4b | Tela de perfil e configuracoes (data de nascimento) |

## Rollback

Cada arquivo traz no cabecalho o SQL de reversao (policies originais, grants, indices).

## Achados durante a execucao

Resolvidos em 2026-12-18 (ver registro abaixo): sobrecarga de `approve_team_join_request`,
grants de escrita sem policy (H5) e handle do Instagram vazio. Continuam em aberto so os itens
de produto do P-F.


- `approve_team_join_request(uuid, approved_membership_mode)` (2 parametros) convive com a
  versao de 3 parametros com `p_payload default '{}'`: qualquer chamada com 2 argumentos e
  ambigua. O app sempre envia `p_payload`, entao a versao de 2 parametros e codigo morto.
  Remover num lote de limpeza.
- 25 tabelas ainda tem grant de escrita para `authenticated` protegido apenas por RLS sem
  policy de escrita (ex.: `persons`, `players`, `notification_push_outbox`, `person_claim_*`).
  Candidato a lote H5 (mesma tecnica do H2/H3).
- Configuracoes do time: o campo de handle do Instagram aparece vazio na primeira renderizacao
  apesar de a API devolver o valor (UI, nao banco).
- P-F nao inclui janela de datas/limite em `get_team_scheduled_matches` (decisao de produto)
  nem o reaproveitamento do retorno do bootstrap no app (o app sincroniza o avatar do provedor
  entre o bootstrap e o `get_me`, entao o retorno do bootstrap pode estar desatualizado).

## Registro da aplicacao em producao (2026-12-18)

Aplicados H1, H2, H3, H4, P-A, P-B, P-C, P-D, P-E e P-F, um arquivo por vez, cada um num
bloco `DO` atomico que confere o md5 do conteudo, recusa versao ja registrada, executa o
arquivo e grava `supabase_migrations.schema_migrations` com a versao e o nome do arquivo.
Backup pre-aplicacao (schema, comando do cron, advisors): WSL
`~/futstats-local/backups/prod_2026-12-17_pre_hardening`.

| Advisor | Antes | Depois |
|---|---|---|
| auth_rls_initplan | 35 | 0 |
| multiple_permissive_policies | 45 | 0 |
| unindexed_foreign_keys | 38 | 26 (todas `*_by_user_id`, de proposito) |
| unused_index | 103 | 104 (inclui os 12 indices novos do P-A, ainda sem uso) |
| authenticated_security_definer_function_executable | 64 | 65 (`get_my_person_profile`, intencional) |

Conferido depois: 93 policies, nenhuma `FOR ALL`, nenhuma tabela com escrita para `anon`,
`authenticated` so atualiza `users.avatar_url`, cron de push com o filtro de outbox
(execucao seguinte: 0 chamadas HTTP com a outbox vazia).

Pendente: H4b (`20261217140000`), apos a publicacao da versao do app com
`get_my_person_profile`.

## Registro da segunda aplicacao (2026-12-18, tarde)

Mesmo metodo (bloco `DO` com md5 e guarda de versao). Antes: `create_team` do remoto
conferido por md5 contra a base usada no lote M; backup das definicoes anteriores em WSL
`~/futstats-local/backups/prod_2026-12-18_pre_m_s7_h5`.

| Versao | Arquivo | Efeito |
|---|---|---|
| 20261218120000 | `team_geolocation_search_m` | M1: colunas de geolocalizacao em `teams`, `create_team` (definicao atual do remoto + coordenadas) e `search_teams_by_location`. Substitui `20260801200000`, que nunca foi aplicado e agora traz aviso no topo |
| 20261218121000 | `harden_search_path_pg_temp_s7` | S7: `pg_temp` no fim do `search_path` das 82 funcoes `SECURITY DEFINER` |
| 20261218122000 | `revoke_unpoliced_write_grants_h5` | H5: revoga INSERT/UPDATE/DELETE de `authenticated` onde nenhuma policy permitia o comando (10 tabelas) |
| 20261218123000 | `drop_legacy_approve_join_request_overload` | Remove `approve_team_join_request(uuid, approved_membership_mode)` |

Conferido depois: 0 funcoes `SECURITY DEFINER` sem `pg_temp`; 1 `approve_team_join_request`;
`search_teams_by_location` executavel so por `authenticated`; nenhum (tabela, comando) com
grant de escrita sem policy. Advisors de seguranca: sem achado novo
(`authenticated_security_definer_function_executable` segue 65: saiu a sobrecarga, entrou a
busca por raio). Testes: 100 pgTAP passando no local.

Observacao do M: os 2 times existentes ficam sem coordenadas ate serem editados/geocodificados,
entao a busca por raio comeca vazia. Times novos criados pelo app (que ja envia latitude e
longitude da quadra) passam a aparecer.

## Lote R - reconciliacao do historico (2026-12-18)

- Snapshot do schema remoto apos a segunda aplicacao: `remote_schema_snapshot_2026-12-18.sql`
  (so schema, sem dados; conferido sem segredos).
- Ambiente local: baseline (dump do remoto) + migrations do repositorio reproduz o remoto; o diff
  do schema local x remoto tem como unica diferenca o H4b (pendente). Para isso o baseline local
  ganhou um ajuste so-local de grants de funcao (`20260101000001_baseline_function_acl_fix.sql`
  no WSL): o dump nao registra revogacoes relativas aos default privileges do Supabase.
- Arquivos recuperados de `schema_migrations.statements`, com a versao do remoto:
  `20260719041544_create_quick_team_roster_person_rpc_v2`,
  `20260728140545_revoke_internal_team_roster_member_config_core` e
  `20260731221741_notify_join_approval_and_claim_rollback_enum`.
- Nao recriado de proposito: `20260715153618` (`delete from public.teams`, limpeza destrutiva
  de dados). Fica so documentado aqui.
- Equivalencias por nome (o conteudo existe nos dois lados, com versao diferente):

| Remoto | Local |
|---|---|
| 20260728212815 `sync_staff_management_assignments_to_user_team_roles` | `20260728173500_sync_staff_assignments_to_user_team_roles` |
| 20260801185825 a 20260801190043 `create_schedule_match_foundation_*` (5) | `20260801190000_create_schedule_match_foundation` |

- Aplicados no remoto sem registro: `20260717190000`, `20260718112000`, `20260718123000`,
  `20260730180616`, `20260821120000`, `20260821133000` e `20260821134000` (objetos conferidos no
  diagnostico).
- Nao feito: `supabase migration repair` para alinhar os registros. Pela regra da Fase 6 ele so
  roda com aprovacao explicita e plano escrito; como `db push` continua proibido, o
  desalinhamento de nomes nao tem efeito pratico. Se um dia for necessario, o plano e:
  `migration repair --status applied` para as 7 versoes locais sem registro e
  `--status reverted` para as 6 versoes so-remotas que tem equivalente local. Os 3 arquivos
  recuperados ja tem a mesma versao do registro remoto e nao precisam de nada.

## Lote A - midias no Storage (2026-12-18)

Migration `20261218130000_media_assets_storage_a` + Edge Function `media-storage-migrate`
(verify_jwt desligado: so processa registros ainda em base64, sem entrada do chamador) +
segredo de Vault `project_base_url` (URL publica do projeto, nao e segredo).

- Bucket publico `media-assets` (5 MB; jpeg/png/webp). Upload so em `<auth.uid()>/`; sem
  UPDATE/DELETE para usuarios. Escolha consciente: quem tem a URL ve a imagem (como no
  `user-avatars`); os caminhos tem UUID aleatorio.
- Trigger valida o que o app grava: URL nao-data so de objeto do proprio usuario no bucket.
  Data URIs (versoes antigas do app) continuam aceitos e sao convertidos automaticamente via
  pg_net -> Edge Function.
- Migracao do legado: 73 de 73 registros convertidos; os 73 arquivos conferidos byte a byte
  contra o backup (`~/futstats-local/backups/prod_2026-12-18_pre_lote_a`, WSL). 12 substituicoes em notificacoes
  (avatar copiado trocado pela URL); nenhuma notificacao ficou com base64.
- Efeito: maior `public_url` caiu de 186 KB para 156 bytes; payloads de notificacao somam 29 kB
  (antes ~1,2 MB); a Agenda do time 556697f3 caiu de ~2,7 MB para 12 kB por compromisso.
- App (precisa de build novo por causa do `expo-image`): upload direto ao Storage
  (`temporaryUploadService`), `RemoteImage` com cache em memoria/disco, sem fade, e pedido da
  imagem no tamanho exibido x densidade da tela pela transformacao do Storage (mesmo
  enquadramento, formato original, qualidade 90; o original nunca e ampliado). Aplicado em
  AngledImage (Agenda, confronto, escalacao), barra inferior, resumo de pessoa, busca de
  pessoa, configuracoes do usuario, perfil do time e busca de times. Nao alterados por estarem
  em edicao: `CourtPlayerToken` e as telas de jogo ao vivo/pre-jogo (usam AngledImage, que ja
  foi coberto).
- Custo: a transformacao de imagens do Supabase e cobrada por imagem de origem distinta por
  mes (acima da cota do plano).
- Pendente: arquivos orfaos no Storage quando uma midia e apagada (nao ha limpeza automatica).
