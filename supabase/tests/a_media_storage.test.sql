-- pgTAP: lote A (midias no Storage).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(14);

create function pg_temp.act_as(p_user uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
$$;

-- Estrutura ------------------------------------------------------------------------
select ok((select public from storage.buckets where id = 'media-assets'), 'A: bucket media-assets e publico');
select ok(exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects'
                  and policyname = 'Users upload media assets to own folder' and cmd = 'INSERT'),
  'A: policy de upload na propria pasta');
select ok(not has_function_privilege('authenticated', 'public.media_storage_complete_migration(uuid,text,text,text)', 'execute'),
  'A: authenticated nao executa media_storage_complete_migration');
select ok(has_function_privilege('service_role', 'public.media_storage_complete_migration(uuid,text,text,text)', 'execute'),
  'A: service_role executa media_storage_complete_migration');
select ok(not has_function_privilege('authenticated', 'public.media_storage_project_base_url()', 'execute'),
  'A: authenticated nao le a configuracao');

-- Fixtures ---------------------------------------------------------------------------
-- O teste usa a propria base URL; o vault do ambiente nao e alterado fora da transacao.
select vault.create_secret('http://test.local', 'project_base_url')
where not exists (select 1 from vault.secrets where name = 'project_base_url');
select set_config('a.base', public.media_storage_project_base_url(), true);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-a000-0000000c0001', 'a-owner@test.local', '{"username":"aowner"}'),
  ('00000000-0000-4000-a000-0000000c0002', 'a-other@test.local', '{"username":"aother"}');

insert into storage.objects (bucket_id, name, owner_id) values
  ('media-assets', '00000000-0000-4000-a000-0000000c0001/ok.jpg', '00000000-0000-4000-a000-0000000c0001'),
  ('media-assets', '00000000-0000-4000-a000-0000000c0002/alheio.jpg', '00000000-0000-4000-a000-0000000c0002');

set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-a000-0000000c0002');
select public.bootstrap_current_user();
select pg_temp.act_as('00000000-0000-4000-a000-0000000c0001');
select public.bootstrap_current_user();

-- Validacao do que o app grava -----------------------------------------------------------
select lives_ok(
  format($$insert into public.media_assets (owner_user_id, domain, purpose, storage_bucket, storage_path, public_url, mime_type, status, is_temporary, upload_token)
           values ('00000000-0000-4000-a000-0000000c0001', 'IDENTITY', 'USER_AVATAR', 'media-assets',
                   '00000000-0000-4000-a000-0000000c0001/ok.jpg', %L, 'image/jpeg', 'UPLOADED', true, 'a-token-ok')$$,
         current_setting('a.base') || '/storage/v1/object/public/media-assets/00000000-0000-4000-a000-0000000c0001/ok.jpg'),
  'A: app grava URL do proprio objeto no bucket');
select throws_ok(
  $$insert into public.media_assets (owner_user_id, domain, purpose, public_url, mime_type, status, is_temporary, upload_token)
    values ('00000000-0000-4000-a000-0000000c0001', 'IDENTITY', 'USER_AVATAR', 'https://evil.example/x.jpg', 'image/jpeg', 'UPLOADED', true, 'a-token-ext')$$,
  '22023', 'MEDIA_STORAGE_URL_INVALID', 'A: URL externa rejeitada');
select throws_ok(
  format($$insert into public.media_assets (owner_user_id, domain, purpose, storage_bucket, storage_path, public_url, mime_type, status, is_temporary, upload_token)
           values ('00000000-0000-4000-a000-0000000c0001', 'IDENTITY', 'USER_AVATAR', 'media-assets',
                   '00000000-0000-4000-a000-0000000c0002/alheio.jpg', %L, 'image/jpeg', 'UPLOADED', true, 'a-token-foreign')$$,
         current_setting('a.base') || '/storage/v1/object/public/media-assets/00000000-0000-4000-a000-0000000c0002/alheio.jpg'),
  '22023', 'MEDIA_STORAGE_URL_INVALID', 'A: objeto de outro usuario rejeitado');
select throws_ok(
  format($$insert into public.media_assets (owner_user_id, domain, purpose, storage_bucket, storage_path, public_url, mime_type, status, is_temporary, upload_token)
           values ('00000000-0000-4000-a000-0000000c0001', 'IDENTITY', 'USER_AVATAR', 'media-assets',
                   '00000000-0000-4000-a000-0000000c0001/nao-existe.jpg', %L, 'image/jpeg', 'UPLOADED', true, 'a-token-missing')$$,
         current_setting('a.base') || '/storage/v1/object/public/media-assets/00000000-0000-4000-a000-0000000c0001/nao-existe.jpg'),
  '22023', 'MEDIA_STORAGE_URL_INVALID', 'A: objeto inexistente rejeitado');
select lives_ok(
  $$insert into public.media_assets (owner_user_id, domain, purpose, public_url, mime_type, status, is_temporary, upload_token)
    values ('00000000-0000-4000-a000-0000000c0001', 'IDENTITY', 'USER_AVATAR', 'data:image/png;base64,iVBORw0KGgo=', 'image/png', 'UPLOADED', true, 'a-token-legacy')$$,
  'A: versao antiga do app (data URI) continua gravando');

-- Conversao (service role) --------------------------------------------------------------
reset role;
insert into public.notifications (recipient_user_id, type, title, payload)
select '00000000-0000-4000-a000-0000000c0002', 'TEAM_JOIN_REQUEST_APPROVED', 'teste',
       jsonb_build_object('avatar_url', 'data:image/png;base64,iVBORw0KGgo=');

set local role service_role;
select is(
  (public.media_storage_complete_migration(
     (select id from public.media_assets where upload_token = 'a-token-legacy'),
     'media-assets', '00000000-0000-4000-a000-0000000c0001/legado.png',
     current_setting('a.base') || '/storage/v1/object/public/media-assets/00000000-0000-4000-a000-0000000c0001/legado.png')
   ->> 'notifications_updated')::int,
  1, 'A: conversao troca a imagem copiada na notificacao');
reset role;

select is((select storage_path from public.media_assets where upload_token = 'a-token-legacy'),
  '00000000-0000-4000-a000-0000000c0001/legado.png', 'A: registro passa a apontar para o arquivo');
select is((select payload ->> 'avatar_url' from public.notifications where title = 'teste'
           and recipient_user_id = '00000000-0000-4000-a000-0000000c0002'),
  current_setting('a.base') || '/storage/v1/object/public/media-assets/00000000-0000-4000-a000-0000000c0001/legado.png',
  'A: payload da notificacao com a URL');

set local role service_role;
select is(
  (public.media_storage_complete_migration(
     (select id from public.media_assets where upload_token = 'a-token-legacy'), 'media-assets', 'x', 'y') ->> 'migrated')::boolean,
  false, 'A: conversao e idempotente');
reset role;

select * from finish();
rollback;
