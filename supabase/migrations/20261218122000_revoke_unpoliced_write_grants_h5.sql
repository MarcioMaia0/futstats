-- Hardening H5 (diagnostico 2026-12-17): grants de escrita sem policy correspondente.
--
-- authenticated tinha INSERT/UPDATE/DELETE nestas tabelas, mas nenhuma policy permite o
-- comando: a RLS ja nega toda escrita direta pela API. Revogar nao muda comportamento do app
-- (as escritas passam por RPCs SECURITY DEFINER com owner postgres); so deixa a protecao de
-- depender de duas camadas em vez de uma. Lista gerada do catalogo: (tabela, comando) com
-- privilegio para authenticated e sem policy do comando ou ALL para authenticated/public.
-- Tabelas com policy de escrita (ex.: notifications UPDATE, user_preferences INSERT/UPDATE)
-- mantem o grant do comando coberto.
--
-- Rollback:
--   grant delete, insert, update on public.modality_positions to authenticated;
--   grant delete, insert on public.notifications to authenticated;
--   grant delete, insert, update on public.person_claim_merge_items to authenticated;
--   grant delete, insert, update on public.person_claim_merges to authenticated;
--   grant delete, insert, update on public.person_claim_request_notifications to authenticated;
--   grant delete, insert, update on public.person_claim_requests to authenticated;
--   grant delete, insert, update on public.persons to authenticated;
--   grant delete, insert, update on public.players to authenticated;
--   grant delete on public.user_preferences to authenticated;
--   grant delete on public.user_push_tokens to authenticated;

revoke delete, insert, update on public.modality_positions from authenticated;
revoke delete, insert on public.notifications from authenticated;
revoke delete, insert, update on public.person_claim_merge_items from authenticated;
revoke delete, insert, update on public.person_claim_merges from authenticated;
revoke delete, insert, update on public.person_claim_request_notifications from authenticated;
revoke delete, insert, update on public.person_claim_requests from authenticated;
revoke delete, insert, update on public.persons from authenticated;
revoke delete, insert, update on public.players from authenticated;
revoke delete on public.user_preferences from authenticated;
revoke delete on public.user_push_tokens from authenticated;
