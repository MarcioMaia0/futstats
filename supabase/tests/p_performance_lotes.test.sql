-- pgTAP: lotes de performance P-A, P-B, P-C, P-D e P-F.
-- (P-E e testado a parte: o job de cron so existe no remoto.)
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(22);

create function pg_temp.act_as(p_user uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
$$;

-- P-A ------------------------------------------------------------------------
select has_index('public', 'persons', 'idx_persons_avatar_media_id', 'P-A: persons.avatar_media_id indexado');
select has_index('public', 'teams', 'idx_teams_crest_media_id', 'P-A: teams.crest_media_id indexado');
select has_index('public', 'matches', 'idx_matches_venue_id', 'P-A: matches.venue_id indexado');

-- P-B ------------------------------------------------------------------------
select hasnt_index('public', 'users', 'idx_users_username', 'P-B: duplicado de users_username_key removido');
select hasnt_index('public', 'scheduled_matches', 'idx_scheduled_matches_team_id', 'P-B: prefixo redundante removido');
select has_index('public', 'scheduled_matches', 'idx_scheduled_matches_team_id_match_date', 'P-B: indice que cobre continua');

-- P-C ------------------------------------------------------------------------
select is(
  (select count(*)::int from pg_policies
   where schemaname = 'public'
     and (coalesce(qual, '') || ' ' || coalesce(with_check, '')) ~ '(auth\.uid\(\)|is_app_admin\(\))'
     and (regexp_replace(coalesce(qual, '') || ' ' || coalesce(with_check, ''),
            '\(\s*SELECT\s+(auth\.uid|is_app_admin)\(\)\s+AS\s+\w+\)', '', 'gi')
          ~ '(auth\.uid\(\)|is_app_admin\(\))')),
  0, 'P-C: nenhuma policy reavalia auth.uid()/is_app_admin() por linha');

-- P-D ------------------------------------------------------------------------
select is(
  (with p as (
     select tablename, r.role, c.cmd
     from pg_policies pp, unnest(pp.roles) r(role),
          unnest(case when pp.cmd = 'ALL' then array['SELECT','INSERT','UPDATE','DELETE'] else array[pp.cmd] end) c(cmd)
     where schemaname = 'public' and permissive = 'PERMISSIVE')
   select count(*)::int from (select 1 from p group by tablename, role, cmd having count(*) > 1) x),
  0, 'P-D: nenhuma policy permissiva sobreposta');

-- Comportamento (fixtures via RPC) -------------------------------------------
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-a000-0000000a0001', 'p-pres@test.local', '{"username":"ppres","avatar_url":"https://cdn.test/p.png"}'),
  ('00000000-0000-4000-a000-0000000a0002', 'p-out@test.local', '{"username":"pout"}');

set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-a000-0000000a0001');
select public.bootstrap_current_user();
select set_config('h.team', public.create_team('{"name":"P Teste FC"}'::jsonb) -> 'team' ->> 'id', true);

-- P-D: fluxos diretos do app continuam (upsert de team_settings, CRUD de team_squads).
select lives_ok(
  $$insert into public.team_settings (team_id, ui_text_primary_color)
    values (current_setting('h.team')::uuid, '#FFFFFF')
    on conflict (team_id) do update
      set team_id = excluded.team_id, ui_text_primary_color = excluded.ui_text_primary_color$$,
  'P-D: gestor faz upsert de team_settings (configuracao do time)');

select lives_ok(
  $$insert into public.team_squads (team_id, name, modality)
    values (current_setting('h.team')::uuid, 'Principal P', 'FUTSAL')$$,
  'P-D: gestor cria categoria');

select is(
  (select count(*)::int from public.team_squads where team_id = current_setting('h.team')::uuid and name = 'Principal P'),
  1, 'P-D: gestor le a categoria criada');

select lives_ok(
  $$update public.team_squads set name = 'Principal P2' where team_id = current_setting('h.team')::uuid and name = 'Principal P'$$,
  'P-D: gestor atualiza categoria');

select is(
  (select count(*)::int from public.users where id = '00000000-0000-4000-a000-0000000a0001'),
  1, 'P-D: usuario le a si mesmo (policy unificada de users)');

-- P-F: bootstrap repetido nao reescreve a linha do usuario.
reset role;
select set_config('h.ctid', (select ctid::text from public.users where id = '00000000-0000-4000-a000-0000000a0001'), true);
set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-a000-0000000a0001');
select lives_ok($$select public.bootstrap_current_user()$$, 'P-F: bootstrap de usuario existente');
reset role;
select is(
  (select ctid::text from public.users where id = '00000000-0000-4000-a000-0000000a0001'),
  current_setting('h.ctid'), 'P-F: bootstrap sem campo vazio nao gera UPDATE');

-- P-F: bootstrap ainda preenche campo vazio.
update public.users set avatar_url = null where id = '00000000-0000-4000-a000-0000000a0001';
set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-a000-0000000a0001');
select public.bootstrap_current_user();
reset role;
select is(
  (select avatar_url from public.users where id = '00000000-0000-4000-a000-0000000a0001'),
  'https://cdn.test/p.png', 'P-F: bootstrap preenche avatar vazio a partir do provedor');

-- P-F: agenda em plpgsql, mesmo contrato.
select is(
  (select l.lanname::text from pg_proc p join pg_language l on l.oid = p.prolang
   where p.oid = 'public.get_team_scheduled_matches(uuid, boolean)'::regprocedure),
  'plpgsql', 'P-F: get_team_scheduled_matches em plpgsql');

set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-a000-0000000a0001');
select is(
  jsonb_typeof(public.get_team_scheduled_matches(current_setting('h.team')::uuid, false)),
  'array', 'P-F: membro recebe array da agenda');

select pg_temp.act_as('00000000-0000-4000-a000-0000000a0002');
select public.bootstrap_current_user();
select is(
  public.get_team_scheduled_matches(current_setting('h.team')::uuid, false),
  '[]'::jsonb, 'P-F: nao membro recebe agenda vazia');

select throws_ok(
  $$insert into public.team_squads (team_id, name, modality)
    values (current_setting('h.team')::uuid, 'Invasor', 'FUTSAL')$$,
  '42501', null, 'P-D: nao gestor NAO cria categoria');

select is(
  (select count(*)::int from public.team_squads where team_id = current_setting('h.team')::uuid),
  0, 'P-D: nao membro nao le categorias do time');

select is(
  (select count(*)::int from public.users where id = '00000000-0000-4000-a000-0000000a0001'),
  0, 'P-D: nao colega de time nao le o perfil de outro usuario');

reset role;
select * from finish();
rollback;
