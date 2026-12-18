-- Lote A (diagnostico 2026-12-17, item P1): midias no Storage em vez de base64 no banco.
--
-- Hoje media_assets.public_url guarda a imagem inteira como data URI (media 71 KB, max 186 KB)
-- e as RPCs de lista repetem esse texto para cada membro/compromisso. Depois deste lote:
--   - o app novo envia o arquivo original (mesmos bytes, sem recompressao) para o bucket
--     publico media-assets, em <auth.uid()>/<uuid>.<ext>, e grava em public_url so a URL;
--   - registros com data URI (os 73 existentes e os criados por versoes antigas do app) sao
--     convertidos pela Edge Function media-storage-migrate, disparada por trigger via pg_net;
--   - as RPCs continuam devolvendo public_url, agora com ~120 bytes: versoes antigas do app
--     seguem funcionando sem mudanca.
--
-- Privacidade: o bucket e publico (como o user-avatars ja existente). Quem tem a URL ve a
-- imagem; os caminhos usam UUID aleatorio e so sao entregues pelas RPCs/policies atuais.
--
-- Configuracao por ambiente (fora do arquivo, nao e segredo):
--   select vault.create_secret('<URL do projeto>', 'project_base_url');
--   ex.: https://<ref>.supabase.co (producao) ou http://127.0.0.1:54321 (local).
--   Sem ela o app novo nao consegue registrar midia (MEDIA_STORAGE_NOT_CONFIGURED) e a
--   conversao automatica nao e disparada.
--
-- Rollback:
--   drop trigger if exists trg_media_assets_enqueue_storage_migration on public.media_assets;
--   drop trigger if exists trg_media_assets_validate_storage_url on public.media_assets;
--   drop function if exists public.media_assets_enqueue_storage_migration();
--   drop function if exists public.media_assets_validate_storage_url();
--   drop function if exists public.media_storage_is_own_object_url(text, text, text);
--   drop function if exists public.media_storage_complete_migration(uuid, text, text, text);
--   drop function if exists public.media_storage_project_base_url();
--   drop policy if exists "Users upload media assets to own folder" on storage.objects;
--   (o bucket e os objetos ficam; as URLs ja gravadas continuam validas)

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media-assets', 'media-assets', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Upload so na propria pasta. Sem UPDATE/DELETE para usuarios: cada arquivo tem caminho unico
-- e e imutavel (o app troca a midia criando outra). Leitura e pela URL publica do bucket.
drop policy if exists "Users upload media assets to own folder" on storage.objects;
create policy "Users upload media assets to own folder"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'media-assets'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create or replace function public.media_storage_project_base_url()
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select rtrim(decrypted_secret, '/')
  from vault.decrypted_secrets
  where name = 'project_base_url'
  limit 1;
$$;

revoke all on function public.media_storage_project_base_url() from public, anon, authenticated;

-- Valida o que o app grava: URL nao-data so pode apontar para um objeto do proprio usuario no
-- bucket media-assets deste projeto. O trigger roda como quem escreve (SECURITY INVOKER), entao
-- current_user distingue o app (authenticated) de escritas internas (RPCs com owner postgres,
-- service role da Edge Function), que nao passam pela validacao. A checagem que precisa ler
-- vault e storage.objects fica numa funcao SECURITY DEFINER restrita a pasta do proprio usuario.
create or replace function public.media_storage_is_own_object_url(p_bucket text, p_path text, p_url text)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  base_url text := public.media_storage_project_base_url();
begin
  if base_url is null then
    raise exception 'MEDIA_STORAGE_NOT_CONFIGURED' using errcode = '55000';
  end if;

  return p_bucket = 'media-assets'
    and p_path is not null
    and split_part(p_path, '/', 1) = (select auth.uid())::text
    and p_url = base_url || '/storage/v1/object/public/media-assets/' || p_path
    and exists (
      select 1 from storage.objects o
      where o.bucket_id = 'media-assets' and o.name = p_path
    );
end;
$$;

revoke all on function public.media_storage_is_own_object_url(text, text, text) from public, anon;
grant execute on function public.media_storage_is_own_object_url(text, text, text) to authenticated;

create or replace function public.media_assets_validate_storage_url()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if current_user <> 'authenticated'
     or new.public_url is null
     or new.public_url like 'data:%'
     or (tg_op = 'UPDATE'
         and new.public_url is not distinct from old.public_url
         and new.storage_bucket is not distinct from old.storage_bucket
         and new.storage_path is not distinct from old.storage_path) then
    return new;
  end if;

  if not coalesce(public.media_storage_is_own_object_url(new.storage_bucket, new.storage_path, new.public_url), false) then
    raise exception 'MEDIA_STORAGE_URL_INVALID' using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_media_assets_validate_storage_url on public.media_assets;
create trigger trg_media_assets_validate_storage_url
before insert or update of public_url, storage_bucket, storage_path on public.media_assets
for each row execute function public.media_assets_validate_storage_url();

-- Dispara a conversao (assincrona, via pg_net) quando entra um data URI. Nunca falha a escrita:
-- sem configuracao ou com erro no pg_net, o registro fica como esta e a proxima chamada
-- (ou a migracao manual) converte.
create or replace function public.media_assets_enqueue_storage_migration()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  base_url text;
begin
  base_url := public.media_storage_project_base_url();
  if base_url is not null then
    begin
      perform net.http_post(
        url := base_url || '/functions/v1/media-storage-migrate',
        body := jsonb_build_object('limit', 10),
        headers := jsonb_build_object('Content-Type', 'application/json')
      );
    exception when others then
      raise warning 'media-storage-migrate nao disparado: %', sqlerrm;
    end;
  end if;

  return null;
end;
$$;

revoke all on function public.media_assets_enqueue_storage_migration() from public, anon, authenticated;

drop trigger if exists trg_media_assets_enqueue_storage_migration on public.media_assets;
create trigger trg_media_assets_enqueue_storage_migration
after insert or update of public_url on public.media_assets
for each row
when (new.public_url like 'data:%')
execute function public.media_assets_enqueue_storage_migration();

-- Chamada pela Edge Function (service role) depois de enviar o arquivo ao Storage: troca o
-- data URI pela URL e substitui a mesma imagem copiada em notifications.payload. A comparacao
-- e feita dentro do banco, sem trafegar o data URI de novo.
create or replace function public.media_storage_complete_migration(
  p_media_id uuid,
  p_bucket text,
  p_path text,
  p_public_url text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  old_url text;
  notifications_updated integer := 0;
begin
  select public_url into old_url
  from public.media_assets
  where id = p_media_id
  for update;

  if old_url is null or old_url not like 'data:%' then
    return jsonb_build_object('media_id', p_media_id, 'migrated', false);
  end if;

  update public.media_assets
  set public_url = p_public_url,
      storage_bucket = p_bucket,
      storage_path = p_path,
      metadata = coalesce(metadata, '{}'::jsonb)
        || jsonb_build_object('migrated_from_data_url_at', now())
  where id = p_media_id;

  update public.notifications
  set payload = replace(payload::text, old_url, p_public_url)::jsonb
  where strpos(payload::text, old_url) > 0;
  get diagnostics notifications_updated = row_count;

  return jsonb_build_object(
    'media_id', p_media_id,
    'migrated', true,
    'notifications_updated', notifications_updated
  );
end;
$$;

revoke all on function public.media_storage_complete_migration(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.media_storage_complete_migration(uuid, text, text, text) to service_role;
