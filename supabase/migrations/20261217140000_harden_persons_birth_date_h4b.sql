-- Hardening lote H4b (diagnostico 2026-12-17, item S3): persons.birth_date.
--
-- ATENCAO - ORDEM DE APLICACAO: so aplicar em producao depois que a versao do app que
-- le o proprio perfil via get_my_person_profile() (criada no H4) estiver em uso.
-- Versoes antigas leem persons.birth_date direto e a tela de perfil passaria a falhar.
--
-- Qualquer usuario logado conseguia enumerar a data de nascimento de todas as pessoas
-- (policy "Authenticated users can read persons" com using (true)). As demais colunas
-- continuam legiveis: busca de pessoas, elenco e partida usam id/nome/apelido/genero/avatar.
--
-- Rollback:
--   grant select on public.persons to anon, authenticated;

revoke select on public.persons from anon, authenticated;
grant select (id, full_name, nickname, avatar_media_id, search_name, gender, merge_status,
              merged_into_person_id, merged_at, created_at, updated_at)
  on public.persons to authenticated;
