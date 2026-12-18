-- Performance lote P-E (diagnostico 2026-12-17, item P2): cron do push so quando ha trabalho.
--
-- O job "process-notification-push-every-minute" chamava a Edge Function a cada minuto,
-- mesmo com a outbox vazia: ~73% de todo o tempo de execucao do banco (http_post, claim,
-- limpeza de net._http_response). Agora o http_post so acontece quando existe item que
-- claim_notification_push_outbox pegaria (mesmo filtro: status PENDING/FAILED,
-- next_attempt_at vencido, attempts < 5). Latencia de entrega inalterada (1 minuto).
--
-- URL e token continuam vindo do Vault (nenhum segredo neste arquivo).
-- Em ambientes sem o job (local/branch) o bloco nao faz nada.
--
-- Rollback:
--   select cron.alter_job(
--     job_id := (select jobid from cron.job where jobname = 'process-notification-push-every-minute'),
--     command := $cmd$
--   select net.http_post(
--     url := (select decrypted_secret from vault.decrypted_secrets where name = 'push_processor_url' limit 1),
--     headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' ||
--       (select decrypted_secret from vault.decrypted_secrets where name = 'push_processor_secret' limit 1)),
--     body := jsonb_build_object('limit', 50)
--   );
--   $cmd$);

do $do$
declare
  v_job_id bigint;
begin
  if to_regclass('cron.job') is null then
    raise notice 'pg_cron ausente: P-E ignorado neste ambiente.';
    return;
  end if;

  select jobid into v_job_id
  from cron.job
  where jobname = 'process-notification-push-every-minute';

  if v_job_id is null then
    raise notice 'Job process-notification-push-every-minute nao existe: P-E ignorado neste ambiente.';
    return;
  end if;

  perform cron.alter_job(
    job_id := v_job_id,
    command := $cmd$
  select net.http_post(
    url := (
      select decrypted_secret
      from vault.decrypted_secrets
      where name = 'push_processor_url'
      limit 1
    ),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (
        select decrypted_secret
        from vault.decrypted_secrets
        where name = 'push_processor_secret'
        limit 1
      )
    ),
    body := jsonb_build_object('limit', 50)
  )
  where exists (
    select 1
    from public.notification_push_outbox npo
    where npo.status in ('PENDING', 'FAILED')
      and npo.next_attempt_at <= now()
      and npo.attempts < 5
  );
  $cmd$
  );
end
$do$;
