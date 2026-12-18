-- pgTAP: lote H3 (operacao). Rodar com `supabase test db` em ambiente local/staging.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(9);

create function pg_temp.act_as(p_user uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
$$;

-- Nenhuma tabela operacional pode ter escrita direta para authenticated/anon.
select is(
  (select count(*)::int
   from unnest(array['team_members','team_players','team_player_frame_defaults',
     'team_squad_player_frame_assignments','team_squad_player_frame_positions',
     'team_squad_staff_assignments','team_squad_staff_frame_assignments','scheduled_matches',
     'match_attendance_responses','matches','match_players','match_players_positions',
     'match_staff','match_events','match_opponent_players','local_opponents',
     'team_contacts','team_contact_squads']) t,
     unnest(array['INSERT','UPDATE','DELETE']) p
   where has_table_privilege('authenticated', 'public.' || t, p)),
  0, 'nenhuma escrita direta em tabelas operacionais');

select is(
  (select count(*)::int from pg_policies
   where schemaname = 'public' and cmd <> 'SELECT'
     and tablename in ('team_members','team_players','scheduled_matches','matches','team_contacts')),
  0, 'policies de escrita removidas');

select is(
  (select count(*)::int from pg_policies
   where schemaname = 'public' and cmd = 'SELECT'
     and tablename in ('team_members','team_players','scheduled_matches','matches','team_contacts')),
  5, 'policies de leitura preservadas');

-- Fixture via RPC.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-a000-00000000e001', 'h3-president@test.local', '{"username":"h3pres"}');

set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-a000-00000000e001');
select public.bootstrap_current_user();
select set_config('h.team', public.create_team('{"name":"H3 Teste FC"}'::jsonb) -> 'team' ->> 'id', true);

select ok(
  (select count(*) from public.team_members where team_id = current_setting('h.team')::uuid) > 0,
  'presidente continua lendo os membros do time');

select throws_ok(
  $$update public.team_members set membership_status = 'INACTIVE'
    where team_id = current_setting('h.team')::uuid$$,
  '42501', null, 'gestor NAO altera team_members direto');

select throws_ok(
  $$delete from public.team_members where team_id = current_setting('h.team')::uuid$$,
  '42501', null, 'gestor NAO remove membros direto');

select throws_ok(
  $$insert into public.team_contacts (team_id, display_name, contact_phone, status)
    values (current_setting('h.team')::uuid, 'Contato', '11999999999', 'ACTIVE')$$,
  '42501', null, 'gestor NAO insere contato direto');

select throws_ok(
  $$delete from public.scheduled_matches where team_id = current_setting('h.team')::uuid$$,
  '42501', null, 'gestor NAO apaga agenda direto');

select throws_ok(
  $$update public.match_attendance_responses set response_status = 'GOING'$$,
  '42501', null, 'ninguem altera presenca direto (somente respond_scheduled_match_attendance)');

reset role;
select * from finish();
rollback;
