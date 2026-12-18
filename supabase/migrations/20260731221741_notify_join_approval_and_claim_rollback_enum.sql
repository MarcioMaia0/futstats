-- Recuperado de supabase_migrations.schema_migrations.statements (versao 20260731221741) em 2026-12-18
-- (lote R). JA APLICADO NO REMOTO com esta versao; o arquivo existe para o historico local
-- ser reproduzivel. Conteudo identico ao registrado no remoto.

-- O arquivo 20260731161000_notify_join_approval_and_claim_rollback.sql ja contem este valor;
-- no remoto a parte do enum foi aplicada separada. Idempotente.

alter type public.notification_type add value if not exists 'TEAM_PERSON_CLAIM_MERGE_REVERTED';
