-- Hardening lote H1 (diagnostico 2026-12-17, item S1).
--
-- Problema: authenticated (e anon) tinham UPDATE/INSERT/DELETE/TRUNCATE na tabela
-- public.users inteira. A policy "Users can update themselves" nao restringe colunas,
-- entao um usuario logado podia trocar o proprio person_id (assumindo uma pessoa
-- operacional sem passar pelo claim), alem de deleted_at, username, terms_accepted_at.
-- TRUNCATE nao passa por RLS.
--
-- O app so escreve direto em users.avatar_url (identityService.ts). Todo o resto
-- passa por RPCs SECURITY DEFINER (owner postgres), que nao dependem destes grants:
-- bootstrap_current_user, complete_my_profile, complete_start_path_choice,
-- save_current_user_profile_settings.
--
-- Nao mexe em SELECT (as policies de leitura continuam iguais).
--
-- Rollback (somente se algum fluxo quebrar):
--   drop trigger if exists trg_users_guard_identity_columns on public.users;
--   drop function if exists public.guard_users_identity_columns();
--   grant insert, update, delete, truncate on public.users to authenticated, anon;

-- 1. Privilegios de escrita: somente avatar_url para authenticated; nada para anon.
revoke insert, update, delete, truncate on public.users from anon, authenticated;
grant update (avatar_url) on public.users to authenticated;

-- 2. Defesa em profundidade: se um grant amplo voltar por engano (ex.: default
--    privileges ou migration futura), colunas de identidade continuam bloqueadas
--    para chamadas diretas da API. RPCs SECURITY DEFINER rodam como postgres e
--    nao sao afetadas.
create or replace function public.guard_users_identity_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') and (
       new.id is distinct from old.id
    or new.person_id is distinct from old.person_id
    or new.username is distinct from old.username
    or new.deleted_at is distinct from old.deleted_at
    or new.terms_accepted_at is distinct from old.terms_accepted_at
    or new.created_at is distinct from old.created_at
  ) then
    raise exception 'users identity columns can only be changed through RPCs'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke execute on function public.guard_users_identity_columns() from public, anon, authenticated;

drop trigger if exists trg_users_guard_identity_columns on public.users;
create trigger trg_users_guard_identity_columns
  before update on public.users
  for each row
  execute function public.guard_users_identity_columns();
