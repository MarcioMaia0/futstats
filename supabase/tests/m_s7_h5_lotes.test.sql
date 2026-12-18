-- pgTAP: lote M (geolocalizacao), S7 (pg_temp), H5 (grants sem policy) e remocao da
-- sobrecarga legada de approve_team_join_request.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(20);

create function pg_temp.act_as(p_user uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
$$;

-- M: estrutura -----------------------------------------------------------------
select has_column('public', 'teams', 'latitude', 'M: teams.latitude existe');
select has_column('public', 'teams', 'region_district', 'M: teams.region_district existe');
select has_function('public', 'search_teams_by_location', array['numeric', 'numeric', 'numeric', 'integer'],
  'M: search_teams_by_location existe');
select ok(has_function_privilege('authenticated', 'public.search_teams_by_location(numeric,numeric,numeric,integer)', 'execute'),
  'M: authenticated executa search_teams_by_location');
select ok(not has_function_privilege('anon', 'public.search_teams_by_location(numeric,numeric,numeric,integer)', 'execute'),
  'M: anon nao executa search_teams_by_location');

-- M: comportamento ---------------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-a000-0000000b0001', 'm-pres@test.local', '{"username":"mpres"}'),
  ('00000000-0000-4000-a000-0000000b0002', 'm-busca@test.local', '{"username":"mbusca"}');

set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-a000-0000000b0001');
select public.bootstrap_current_user();
select set_config('m.result', public.create_team(
  '{"name":"Geo Teste FC","region_state":"SP","region_city":"Sao Paulo","region_zone":"Zona Sul",
    "region_district":"Zona Sul","latitude":-23.6,"longitude":-46.7}'::jsonb)::text, true);

reset role;
select has_index('public', 'teams', 'idx_teams_coordinates', 'M: indice de coordenadas existe');
set local role authenticated;
select is(current_setting('m.result')::jsonb #>> '{membership,role}', 'PRESIDENT',
  'M: criador continua PRESIDENT (create_team atual do remoto preservado)');
select is((current_setting('m.result')::jsonb #>> '{team,latitude}')::numeric, -23.6,
  'M: create_team devolve a latitude');
select is((current_setting('m.result')::jsonb #>> '{team,region_zone}'), 'Zona Sul',
  'M: region_zone continua gravada (o app exibe essa coluna)');

reset role;
select is((select geocode_precision from public.teams where name = 'Geo Teste FC'), 'DISTRICT',
  'M: precisao derivada do bairro/zona');
set local role authenticated;

select pg_temp.act_as('00000000-0000-4000-a000-0000000b0002');
select public.bootstrap_current_user();
select is((select count(*)::int from public.search_teams_by_location(-23.61, -46.71, 10, 20) where name = 'Geo Teste FC'),
  1, 'M: outro usuario encontra o time num raio de 10 km');
select is((select count(*)::int from public.search_teams_by_location(-22.9, -43.2, 10, 20) where name = 'Geo Teste FC'),
  0, 'M: time fora do raio nao aparece');

-- H5 -------------------------------------------------------------------------------
select throws_ok(
  $$insert into public.persons (full_name) values ('Pessoa direta')$$,
  '42501', null, 'H5: authenticated nao insere direto em persons');
select throws_ok(
  $$update public.players set dominant_foot = dominant_foot$$,
  '42501', null, 'H5: authenticated nao atualiza direto players');
select throws_ok(
  $$delete from public.user_push_tokens$$,
  '42501', null, 'H5: authenticated nao apaga direto user_push_tokens');
select lives_ok(
  $$update public.user_preferences set user_id = user_id where user_id = '00000000-0000-4000-a000-0000000b0002'$$,
  'H5: UPDATE coberto por policy continua (user_preferences)');

reset role;
select is(
  (with t as (select c.oid, c.relname from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'),
        cmds(cmd) as (values ('INSERT'), ('UPDATE'), ('DELETE'))
   select count(*)::int from t cross join cmds
   where (has_table_privilege('authenticated', t.oid, cmds.cmd)
          or exists (select 1 from pg_attribute a where a.attrelid = t.oid and a.attnum > 0 and not a.attisdropped
                     and cmds.cmd <> 'DELETE' and has_column_privilege('authenticated', t.oid, a.attnum, cmds.cmd)))
     and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = t.relname
                     and p.cmd in (cmds.cmd, 'ALL') and ('authenticated' = any(p.roles) or 'public' = any(p.roles)))),
  0, 'H5: nenhum grant de escrita sem policy correspondente');

-- S7 -------------------------------------------------------------------------------
select is(
  (select count(*)::int from pg_proc p
   where p.pronamespace = 'public'::regnamespace and p.prosecdef
     and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%pg_temp%')),
  0, 'S7: toda funcao SECURITY DEFINER de public tem pg_temp no search_path');

-- Sobrecarga legada ------------------------------------------------------------------
select is((select count(*)::int from pg_proc where proname = 'approve_team_join_request'
           and pronamespace = 'public'::regnamespace),
  1, 'approve_team_join_request: so a versao com p_payload');
select ok(has_function_privilege('authenticated',
  'public.approve_team_join_request(uuid, public.approved_membership_mode, jsonb)', 'execute'),
  'approve_team_join_request(3 args) continua executavel por authenticated');

select * from finish();
rollback;
