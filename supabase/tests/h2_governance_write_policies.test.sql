-- pgTAP: lote H2 (governanca). Rodar com `supabase test db` em ambiente local/staging.
-- Os dados sao criados pelas proprias RPCs do app, entao o teste tambem prova que os
-- fluxos oficiais continuam funcionando sem as policies/grants de escrita direta.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(16);

create function pg_temp.act_as(p_user uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
$$;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-a000-00000000d001', 'h2-president@test.local', '{"username":"h2pres"}'),
  ('00000000-0000-4000-a000-00000000d002', 'h2-requester@test.local', '{"username":"h2req"}');

-- Privilegios ---------------------------------------------------------------
select ok(not has_table_privilege('authenticated', 'public.user_team_roles', 'INSERT'), 'user_team_roles sem INSERT direto');
select ok(not has_table_privilege('authenticated', 'public.user_team_roles', 'UPDATE'), 'user_team_roles sem UPDATE direto');
select ok(not has_table_privilege('authenticated', 'public.team_presidency_election_votes', 'INSERT'), 'votos sem INSERT direto');
select ok(not has_table_privilege('authenticated', 'public.team_presidency_elections', 'UPDATE'), 'eleicoes sem UPDATE direto');
select ok(not has_table_privilege('authenticated', 'public.team_join_requests', 'INSERT'), 'join requests sem INSERT direto');
select ok(not has_table_privilege('authenticated', 'public.teams', 'INSERT'), 'teams sem INSERT direto');
select ok(has_table_privilege('authenticated', 'public.teams', 'UPDATE'), 'teams mantem UPDATE (configuracao do time)');

-- Fluxos oficiais (RPC) -----------------------------------------------------
set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-a000-00000000d001');
select lives_ok($$select public.bootstrap_current_user()$$, 'presidente: bootstrap');
select set_config('h.team', public.create_team('{"name":"H2 Teste FC"}'::jsonb) -> 'team' ->> 'id', true);
select isnt(current_setting('h.team', true), null, 'create_team (RPC) continua funcionando');

select pg_temp.act_as('00000000-0000-4000-a000-00000000d002');
select public.bootstrap_current_user();
select set_config('h.req',
  public.create_team_join_request(current_setting('h.team')::uuid, 'TEAM_PROFILE') -> 'join_request' ->> 'id', true);
select isnt(current_setting('h.req', true), null, 'create_team_join_request (RPC) continua funcionando');

-- Escrita direta bloqueada ---------------------------------------------------
select throws_ok(
  $$insert into public.team_join_requests (team_id, requester_user_id, status)
    values (current_setting('h.team')::uuid, '00000000-0000-4000-a000-00000000d002', 'APPROVED')$$,
  '42501', null, 'solicitante NAO insere join request aprovado direto');

select throws_ok(
  $$insert into public.teams (name, slug, created_by_user_id)
    values ('Time Fantasma', 'time-fantasma', '00000000-0000-4000-a000-00000000d002')$$,
  '42501', null, 'usuario NAO cria time sem a RPC');

select pg_temp.act_as('00000000-0000-4000-a000-00000000d001');

select throws_ok(
  $$insert into public.user_team_roles (user_id, team_id, role)
    values ('00000000-0000-4000-a000-00000000d002', current_setting('h.team')::uuid, 'PRESIDENT')$$,
  '42501', null, 'gestor NAO concede papel direto em user_team_roles');

select throws_ok(
  $$update public.team_join_requests set status = 'APPROVED'
    where id = current_setting('h.req')::uuid$$,
  '42501', null, 'gestor NAO aprova solicitacao fora da RPC');

-- Regra de negocio da aprovacao como jogador: a pessoa precisa ter genero.
reset role;
update public.persons set gender = 'MALE'
where id = (select person_id from public.users where id = '00000000-0000-4000-a000-00000000d002');
set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-a000-00000000d001');

select lives_ok(
  $$select public.approve_team_join_request(current_setting('h.req')::uuid, 'PLAYER'::public.approved_membership_mode, '{}'::jsonb)$$,
  'gestor aprova pela RPC approve_team_join_request');

select lives_ok(
  $$update public.teams set name = 'H2 Teste FC Renomeado' where id = current_setting('h.team')::uuid$$,
  'gestor ainda atualiza o proprio time direto');

reset role;
select * from finish();
rollback;
