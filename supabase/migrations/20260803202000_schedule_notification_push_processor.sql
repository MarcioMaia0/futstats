-- Remote migration applied via Supabase MCP as schedule_notification_push_processor.
-- The remote migration also created/updated Vault secrets:
-- - push_processor_url
-- - push_processor_secret
--
-- The secret value is intentionally not stored in this repository. Before running
-- this file in another environment, create both Vault secrets with environment
-- specific values.

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

do $$
begin
  perform cron.unschedule('process-notification-push-every-minute');
exception
  when others then null;
end $$;

select cron.schedule(
  'process-notification-push-every-minute',
  '* * * * *',
  $$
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
  );
  $$
);
