-- Hardening lote H2 (diagnostico 2026-12-17, item S2 parte 1): governanca.
--
-- Gestores (DIRECTOR/PRESIDENT) conseguiam escrever direto via REST em user_team_roles,
-- team_presidency_elections e team_presidency_election_votes (autopromocao, votos forjados),
-- e qualquer logado inseria em teams/team_join_requests sem passar pelas RPCs.
--
-- O app usa somente RPCs para esses fluxos (create_team, create_team_join_request,
-- approve/reject/cancel, eleicao). Todas sao SECURITY DEFINER com owner postgres e nao
-- dependem destas policies/grants. Nenhuma funcao SECURITY INVOKER escreve nessas tabelas.
-- teams continua com UPDATE direto (tela de configuracao do time usa .update()).
--
-- Rollback (recria exatamente o estado anterior):
--   create policy "Team managers can manage team roles" on public.user_team_roles as PERMISSIVE for ALL to authenticated using (is_team_manager(team_id)) with check (is_team_manager(team_id));
--   create policy "Team directors can manage team presidency elections" on public.team_presidency_elections as PERMISSIVE for ALL to authenticated using (is_team_manager(team_id)) with check (is_team_manager(team_id));
--   create policy "Team directors can manage team presidency election votes" on public.team_presidency_election_votes as PERMISSIVE for ALL to authenticated using ((EXISTS ( SELECT 1 FROM team_presidency_elections tpe WHERE ((tpe.id = team_presidency_election_votes.election_id) AND is_team_manager(tpe.team_id))))) with check ((EXISTS ( SELECT 1 FROM team_presidency_elections tpe WHERE ((tpe.id = team_presidency_election_votes.election_id) AND is_team_manager(tpe.team_id)))));
--   create policy "Team managers can update join requests" on public.team_join_requests as PERMISSIVE for UPDATE to authenticated using (is_team_manager(team_id)) with check (is_team_manager(team_id));
--   create policy "Users can create their join requests" on public.team_join_requests as PERMISSIVE for INSERT to authenticated with check ((requester_user_id = auth.uid()));
--   create policy "Team creators can insert teams" on public.teams as PERMISSIVE for INSERT to authenticated with check ((created_by_user_id = auth.uid()));
--   grant insert, update, delete on public.user_team_roles to anon, authenticated;
--   grant insert, update, delete on public.team_presidency_elections to anon, authenticated;
--   grant insert, update, delete on public.team_presidency_election_votes to anon, authenticated;
--   grant insert, update, delete on public.team_join_requests to anon, authenticated;
--   grant insert, delete on public.teams to anon, authenticated;

-- 1. Policies de escrita removidas (as policies de SELECT continuam).
drop policy if exists "Team managers can manage team roles" on public.user_team_roles;
drop policy if exists "Team directors can manage team presidency elections" on public.team_presidency_elections;
drop policy if exists "Team directors can manage team presidency election votes" on public.team_presidency_election_votes;
drop policy if exists "Team managers can update join requests" on public.team_join_requests;
drop policy if exists "Users can create their join requests" on public.team_join_requests;
drop policy if exists "Team creators can insert teams" on public.teams;

-- 2. Sem policy de escrita, o grant tambem sai: escrita so por RPC SECURITY DEFINER.
revoke insert, update, delete on public.user_team_roles from anon, authenticated;
revoke insert, update, delete on public.team_presidency_elections from anon, authenticated;
revoke insert, update, delete on public.team_presidency_election_votes from anon, authenticated;
revoke insert, update, delete on public.team_join_requests from anon, authenticated;
revoke insert, delete on public.teams from anon, authenticated;
