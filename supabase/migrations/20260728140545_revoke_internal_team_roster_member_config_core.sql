-- Recuperado de supabase_migrations.schema_migrations.statements (versao 20260728140545) em 2026-12-18
-- (lote R). JA APLICADO NO REMOTO com esta versao; o arquivo existe para o historico local
-- ser reproduzivel. Conteudo identico ao registrado no remoto.

revoke execute on function public.save_team_roster_member_config_core_20260728_frame_jersey(uuid, jsonb)
from public, anon, authenticated;
