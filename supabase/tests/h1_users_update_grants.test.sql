-- pgTAP: lote H1 (users). Rodar com `supabase test db` em ambiente local/staging.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(12);

-- Privilegios -------------------------------------------------------------
select ok(has_column_privilege('authenticated', 'public.users', 'avatar_url', 'UPDATE'),
  'authenticated pode atualizar avatar_url');
select ok(not has_column_privilege('authenticated', 'public.users', 'person_id', 'UPDATE'),
  'authenticated NAO pode atualizar person_id');
select ok(not has_column_privilege('authenticated', 'public.users', 'deleted_at', 'UPDATE'),
  'authenticated NAO pode atualizar deleted_at');
select ok(not has_column_privilege('authenticated', 'public.users', 'username', 'UPDATE'),
  'authenticated NAO pode atualizar username');
select ok(not has_table_privilege('authenticated', 'public.users', 'INSERT'),
  'authenticated NAO pode inserir em users');
select ok(not has_table_privilege('authenticated', 'public.users', 'DELETE'),
  'authenticated NAO pode deletar users');
select ok(not has_table_privilege('authenticated', 'public.users', 'TRUNCATE'),
  'authenticated NAO pode truncar users');
select ok(not has_column_privilege('anon', 'public.users', 'avatar_url', 'UPDATE'),
  'anon NAO pode atualizar users');

-- Fixture -----------------------------------------------------------------
insert into auth.users (id, email)
values ('00000000-0000-4000-a000-0000000000a1', 'h1-user@test.local');

insert into public.persons (id, nickname, search_name)
values
  ('00000000-0000-4000-a000-0000000000b1', 'H1 Owner', 'h1 owner'),
  ('00000000-0000-4000-a000-0000000000b2', 'H1 Target', 'h1 target');

insert into public.users (id, person_id, username)
values ('00000000-0000-4000-a000-0000000000a1', '00000000-0000-4000-a000-0000000000b1', 'h1user')
on conflict (id) do update set person_id = excluded.person_id;

-- Comportamento como usuario logado ---------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-a000-0000000000a1","role":"authenticated"}', true);

select lives_ok(
  $$update public.users set avatar_url = 'https://cdn.test/a.png'
    where id = '00000000-0000-4000-a000-0000000000a1'$$,
  'usuario atualiza o proprio avatar');

select throws_ok(
  $$update public.users set person_id = '00000000-0000-4000-a000-0000000000b2'
    where id = '00000000-0000-4000-a000-0000000000a1'$$,
  '42501', null,
  'usuario NAO troca o proprio person_id (sequestro de identidade)');

select throws_ok(
  $$update public.users set deleted_at = now()
    where id = '00000000-0000-4000-a000-0000000000a1'$$,
  '42501', null,
  'usuario NAO altera deleted_at direto');

reset role;

-- Trigger cobre o caso de alguem reabrir o grant por engano.
grant update (person_id) on public.users to authenticated;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-a000-0000000000a1","role":"authenticated"}', true);
select throws_ok(
  $$update public.users set person_id = '00000000-0000-4000-a000-0000000000b2'
    where id = '00000000-0000-4000-a000-0000000000a1'$$,
  '42501', 'users identity columns can only be changed through RPCs',
  'trigger bloqueia person_id mesmo com grant reaberto');
reset role;

select * from finish();
rollback;
