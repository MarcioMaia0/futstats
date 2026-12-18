-- Limpeza (achado da execucao dos lotes de 2026-12-17): sobrecarga legada de
-- approve_team_join_request.
--
-- Existem approve_team_join_request(uuid, approved_membership_mode) e
-- approve_team_join_request(uuid, approved_membership_mode, jsonb default '{}'). Qualquer
-- chamada com 2 argumentos e ambigua (erro 42725), entao a versao de 2 parametros nao pode ser
-- chamada pela API. O app sempre envia p_payload (notificationsService.ts) e nenhuma outra
-- funcao chama a versao de 2 parametros.
--
-- Rollback: recriar a funcao com a definicao do backup pre-aplicacao
-- (pg_get_functiondef('public.approve_team_join_request(uuid, public.approved_membership_mode)'::regprocedure)).

drop function if exists public.approve_team_join_request(uuid, public.approved_membership_mode);
