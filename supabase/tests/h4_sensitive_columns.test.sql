-- pgTAP: lotes H4 e H4b (colunas sensiveis, TO authenticated, TRUNCATE, anon).
-- Rodar com `supabase test db` em ambiente local/staging com H4 e H4b aplicados.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(21);

create function pg_temp.act_as(p_user uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
$$;

-- Colunas sensiveis ---------------------------------------------------------
select ok(not has_column_privilege('authenticated', 'public.players', 'height_cm', 'SELECT'), 'players.height_cm oculto');
select ok(not has_column_privilege('authenticated', 'public.players', 'birth_date', 'SELECT'), 'players.birth_date oculto');
select ok(has_column_privilege('authenticated', 'public.players', 'dominant_foot', 'SELECT'), 'players.dominant_foot visivel (elenco)');
select ok(not has_column_privilege('authenticated', 'public.team_social_connections', 'access_token_ref', 'SELECT'), 'token ref de time oculto');
select ok(not has_column_privilege('authenticated', 'public.team_social_connections', 'access_token_ref', 'INSERT'), 'token ref de time so gravado pelo service_role');
select ok(not has_column_privilege('authenticated', 'public.person_social_connections', 'refresh_token_ref', 'SELECT'), 'token ref de pessoa oculto');
select ok(not has_table_privilege('authenticated', 'public.social_connection_secrets', 'SELECT'), 'secrets fora de authenticated');
select ok(not has_table_privilege('anon', 'public.social_connection_secrets', 'SELECT'), 'secrets fora de anon');
-- H4b
select ok(not has_column_privilege('authenticated', 'public.persons', 'birth_date', 'SELECT'), 'persons.birth_date oculto (H4b)');
select ok(has_column_privilege('authenticated', 'public.persons', 'full_name', 'SELECT'), 'persons.full_name visivel (busca/elenco)');

-- Superficie geral ----------------------------------------------------------
select is(
  (select count(*)::int from pg_class c
   where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p')
     and (has_table_privilege('anon', c.oid, 'TRUNCATE') or has_table_privilege('authenticated', c.oid, 'TRUNCATE'))),
  0, 'nenhuma tabela truncavel por anon/authenticated');

select is(
  (select count(*)::int from pg_class c
   where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p')
     and (has_table_privilege('anon', c.oid, 'INSERT') or has_table_privilege('anon', c.oid, 'UPDATE')
          or has_table_privilege('anon', c.oid, 'DELETE'))),
  0, 'anon nao escreve em nenhuma tabela');

select is(
  (select count(*)::int from pg_policies where schemaname = 'public' and 'public' = any (roles)),
  0, 'nenhuma policy TO public');

-- Comportamento ---------------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-a000-00000000f001', 'h4-president@test.local', '{"username":"h4pres"}'),
  ('00000000-0000-4000-a000-00000000f002', 'h4-outsider@test.local', '{"username":"h4out"}');

set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-a000-00000000f001');
select public.bootstrap_current_user();
select set_config('h.team', public.create_team('{"name":"H4 Teste FC"}'::jsonb) -> 'team' ->> 'id', true);

reset role;
update public.persons set birth_date = '1990-05-20'
where id = (select person_id from public.users where id = '00000000-0000-4000-a000-00000000f001');
set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-a000-00000000f001');

select is(
  (select birth_date from public.get_my_person_profile()),
  '1990-05-20'::date, 'get_my_person_profile devolve a propria data de nascimento');

-- Upsert no formato do PostgREST (SET de todas as colunas do payload), sem token:
-- e o que o app e a Edge Function fazem com a sessao do gestor.
select lives_ok(
  $$insert into public.team_social_connections
      (team_id, platform, handle, connection_status, created_by_user_id)
    values (current_setting('h.team')::uuid, 'INSTAGRAM', '@h4', 'CONNECTED',
            '00000000-0000-4000-a000-00000000f001')
    on conflict (team_id, platform) do update
      set team_id = excluded.team_id, platform = excluded.platform, handle = excluded.handle,
          connection_status = excluded.connection_status, created_by_user_id = excluded.created_by_user_id$$,
  'gestor cria conexao via upsert (sem token)');

select lives_ok(
  $$insert into public.team_social_connections
      (team_id, platform, handle, connection_status, created_by_user_id)
    values (current_setting('h.team')::uuid, 'INSTAGRAM', '@h4b', 'CONNECTED',
            '00000000-0000-4000-a000-00000000f001')
    on conflict (team_id, platform) do update
      set team_id = excluded.team_id, platform = excluded.platform, handle = excluded.handle,
          connection_status = excluded.connection_status, created_by_user_id = excluded.created_by_user_id$$,
  'gestor atualiza conexao via upsert em conflito (sem token)');

select throws_ok(
  $$update public.team_social_connections set access_token_ref = null
    where team_id = current_setting('h.team')::uuid$$,
  '42501', null, 'gestor NAO grava token ref com a propria sessao');

select pg_temp.act_as('00000000-0000-4000-a000-00000000f002');
select public.bootstrap_current_user();

select throws_ok(
  $$select access_token_ref from public.team_social_connections$$,
  '42501', null, 'outro usuario NAO le token ref');

select is(
  (select handle from public.team_social_connections where team_id = current_setting('h.team')::uuid),
  '@h4b', 'outro usuario ainda le o handle publico');

select throws_ok(
  $$select birth_date from public.persons$$,
  '42501', null, 'outro usuario NAO enumera datas de nascimento');

select throws_ok(
  $$select height_cm from public.players$$,
  '42501', null, 'outro usuario NAO le dados fisicos');

reset role;
select * from finish();
rollback;
