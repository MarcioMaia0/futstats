-- Hardening lote H3 (diagnostico 2026-12-17, item S2 parte 2 + P4b): operacao.
--
-- Policies FOR ALL de gestores permitiam escrita direta via REST em elenco, agenda,
-- partidas, presenca e contatos, contornando as validacoes das RPCs. Tambem eram a
-- principal fonte de policies permissivas sobrepostas (ALL + SELECT em todo SELECT).
--
-- O app nao escreve direto em nenhuma destas tabelas; tudo passa por RPCs SECURITY
-- DEFINER (owner postgres). Nenhuma funcao SECURITY INVOKER escreve nelas.
--
-- Rollback (recria exatamente o estado anterior):
--   create policy "Team managers can manage team members" on public.team_members as PERMISSIVE for ALL to authenticated using (is_team_manager(team_id)) with check (is_team_manager(team_id));
--   create policy "Team managers can manage team players" on public.team_players as PERMISSIVE for ALL to authenticated using ((EXISTS ( SELECT 1 FROM team_members tm WHERE ((tm.id = team_players.team_member_id) AND is_team_manager(tm.team_id))))) with check ((EXISTS ( SELECT 1 FROM team_members tm WHERE ((tm.id = team_players.team_member_id) AND is_team_manager(tm.team_id)))));
--   create policy "Team managers can manage player frame defaults" on public.team_player_frame_defaults as PERMISSIVE for ALL to authenticated using (is_team_manager(team_id)) with check (is_team_manager(team_id));
--   create policy "Team managers can manage team squad player frame assignments" on public.team_squad_player_frame_assignments as PERMISSIVE for ALL to authenticated using ((EXISTS ( SELECT 1 FROM team_squads ts WHERE ((ts.id = team_squad_player_frame_assignments.team_squad_id) AND is_team_manager(ts.team_id))))) with check ((EXISTS ( SELECT 1 FROM team_squads ts WHERE ((ts.id = team_squad_player_frame_assignments.team_squad_id) AND is_team_manager(ts.team_id)))));
--   create policy "Team managers can manage team squad player frame positions" on public.team_squad_player_frame_positions as PERMISSIVE for ALL to authenticated using ((EXISTS ( SELECT 1 FROM (team_squad_player_frame_assignments tspfa JOIN team_squads ts ON ((ts.id = tspfa.team_squad_id))) WHERE ((tspfa.id = team_squad_player_frame_positions.team_squad_player_frame_assignment_id) AND is_team_manager(ts.team_id))))) with check ((EXISTS ( SELECT 1 FROM (team_squad_player_frame_assignments tspfa JOIN team_squads ts ON ((ts.id = tspfa.team_squad_id))) WHERE ((tspfa.id = team_squad_player_frame_positions.team_squad_player_frame_assignment_id) AND is_team_manager(ts.team_id)))));
--   create policy "Team managers can manage team squad staff assignments" on public.team_squad_staff_assignments as PERMISSIVE for ALL to authenticated using ((EXISTS ( SELECT 1 FROM team_squads ts WHERE ((ts.id = team_squad_staff_assignments.team_squad_id) AND is_team_manager(ts.team_id))))) with check ((EXISTS ( SELECT 1 FROM team_squads ts WHERE ((ts.id = team_squad_staff_assignments.team_squad_id) AND is_team_manager(ts.team_id)))));
--   create policy "Team managers can manage team squad staff frame assignments" on public.team_squad_staff_frame_assignments as PERMISSIVE for ALL to authenticated using ((EXISTS ( SELECT 1 FROM team_squads ts WHERE ((ts.id = team_squad_staff_frame_assignments.team_squad_id) AND is_team_manager(ts.team_id))))) with check ((EXISTS ( SELECT 1 FROM team_squads ts WHERE ((ts.id = team_squad_staff_frame_assignments.team_squad_id) AND is_team_manager(ts.team_id)))));
--   create policy "Team managers can manage scheduled matches" on public.scheduled_matches as PERMISSIVE for ALL to authenticated using (is_team_manager(team_id)) with check (is_team_manager(team_id));
--   create policy "Team managers can manage attendance" on public.match_attendance_responses as PERMISSIVE for ALL to authenticated using (is_team_manager(team_id)) with check (is_team_manager(team_id));
--   create policy "Team members can upsert own attendance" on public.match_attendance_responses as PERMISSIVE for ALL to authenticated using ((EXISTS ( SELECT 1 FROM (users u JOIN team_members tm ON ((tm.person_id = u.person_id))) WHERE ((u.id = auth.uid()) AND (tm.id = match_attendance_responses.team_member_id) AND (tm.team_id = match_attendance_responses.team_id) AND (tm.membership_status = 'ACTIVE'::team_membership_status))))) with check ((EXISTS ( SELECT 1 FROM (users u JOIN team_members tm ON ((tm.person_id = u.person_id))) WHERE ((u.id = auth.uid()) AND (tm.id = match_attendance_responses.team_member_id) AND (tm.team_id = match_attendance_responses.team_id) AND (tm.membership_status = 'ACTIVE'::team_membership_status)))));
--   create policy "Team managers can manage matches" on public.matches as PERMISSIVE for ALL to authenticated using (is_team_manager(team_id)) with check (is_team_manager(team_id));
--   create policy "Team managers can manage match players" on public.match_players as PERMISSIVE for ALL to authenticated using (is_team_manager(team_id)) with check (is_team_manager(team_id));
--   create policy "Team managers can manage match player positions" on public.match_players_positions as PERMISSIVE for ALL to authenticated using ((EXISTS ( SELECT 1 FROM match_players mp WHERE ((mp.id = match_players_positions.match_player_id) AND is_team_manager(mp.team_id))))) with check ((EXISTS ( SELECT 1 FROM match_players mp WHERE ((mp.id = match_players_positions.match_player_id) AND is_team_manager(mp.team_id)))));
--   create policy "Team managers can manage match staff" on public.match_staff as PERMISSIVE for ALL to authenticated using (is_team_manager(team_id)) with check (is_team_manager(team_id));
--   create policy "Team managers can manage match events" on public.match_events as PERMISSIVE for ALL to authenticated using ((EXISTS ( SELECT 1 FROM matches m WHERE ((m.id = match_events.match_id) AND is_team_manager(m.team_id))))) with check ((EXISTS ( SELECT 1 FROM matches m WHERE ((m.id = match_events.match_id) AND is_team_manager(m.team_id)))));
--   create policy "Team managers can manage match opponent players" on public.match_opponent_players as PERMISSIVE for ALL to authenticated using ((EXISTS ( SELECT 1 FROM matches m WHERE ((m.id = match_opponent_players.match_id) AND is_team_manager(m.team_id))))) with check ((EXISTS ( SELECT 1 FROM matches m WHERE ((m.id = match_opponent_players.match_id) AND is_team_manager(m.team_id)))));
--   create policy "Team managers can manage local opponents" on public.local_opponents as PERMISSIVE for ALL to authenticated using (is_team_manager(team_id)) with check (is_team_manager(team_id));
--   create policy "Team managers can manage team contacts" on public.team_contacts as PERMISSIVE for ALL to public using (is_team_manager(team_id)) with check (is_team_manager(team_id));
--   create policy "Team managers can manage team contact squads" on public.team_contact_squads as PERMISSIVE for ALL to public using ((EXISTS ( SELECT 1 FROM team_contacts tc WHERE ((tc.id = team_contact_squads.team_contact_id) AND is_team_manager(tc.team_id))))) with check ((EXISTS ( SELECT 1 FROM team_contacts tc WHERE ((tc.id = team_contact_squads.team_contact_id) AND is_team_manager(tc.team_id)))));
--   grant insert, update, delete on public.team_members to anon, authenticated;
--   grant insert, update, delete on public.team_players to anon, authenticated;
--   grant insert, update, delete on public.team_player_frame_defaults to anon, authenticated;
--   grant insert, update, delete on public.team_squad_player_frame_assignments to anon, authenticated;
--   grant insert, update, delete on public.team_squad_player_frame_positions to anon, authenticated;
--   grant insert, update, delete on public.team_squad_staff_assignments to anon, authenticated;
--   grant insert, update, delete on public.team_squad_staff_frame_assignments to anon, authenticated;
--   grant insert, update, delete on public.scheduled_matches to anon, authenticated;
--   grant insert, update, delete on public.match_attendance_responses to anon, authenticated;
--   grant insert, update, delete on public.matches to anon, authenticated;
--   grant insert, update, delete on public.match_players to anon, authenticated;
--   grant insert, update, delete on public.match_players_positions to anon, authenticated;
--   grant insert, update, delete on public.match_staff to anon, authenticated;
--   grant insert, update, delete on public.match_events to anon, authenticated;
--   grant insert, update, delete on public.match_opponent_players to anon, authenticated;
--   grant insert, update, delete on public.local_opponents to anon, authenticated;
--   grant insert, update, delete on public.team_contacts to anon, authenticated;
--   grant insert, update, delete on public.team_contact_squads to anon, authenticated;

-- 1. Policies de escrita removidas (as policies de SELECT continuam).
drop policy if exists "Team managers can manage team members" on public.team_members;
drop policy if exists "Team managers can manage team players" on public.team_players;
drop policy if exists "Team managers can manage player frame defaults" on public.team_player_frame_defaults;
drop policy if exists "Team managers can manage team squad player frame assignments" on public.team_squad_player_frame_assignments;
drop policy if exists "Team managers can manage team squad player frame positions" on public.team_squad_player_frame_positions;
drop policy if exists "Team managers can manage team squad staff assignments" on public.team_squad_staff_assignments;
drop policy if exists "Team managers can manage team squad staff frame assignments" on public.team_squad_staff_frame_assignments;
drop policy if exists "Team managers can manage scheduled matches" on public.scheduled_matches;
drop policy if exists "Team managers can manage attendance" on public.match_attendance_responses;
drop policy if exists "Team members can upsert own attendance" on public.match_attendance_responses;
drop policy if exists "Team managers can manage matches" on public.matches;
drop policy if exists "Team managers can manage match players" on public.match_players;
drop policy if exists "Team managers can manage match player positions" on public.match_players_positions;
drop policy if exists "Team managers can manage match staff" on public.match_staff;
drop policy if exists "Team managers can manage match events" on public.match_events;
drop policy if exists "Team managers can manage match opponent players" on public.match_opponent_players;
drop policy if exists "Team managers can manage local opponents" on public.local_opponents;
drop policy if exists "Team managers can manage team contacts" on public.team_contacts;
drop policy if exists "Team managers can manage team contact squads" on public.team_contact_squads;

-- 2. Sem policy de escrita, o grant tambem sai: escrita so por RPC SECURITY DEFINER.
revoke insert, update, delete on public.team_members from anon, authenticated;
revoke insert, update, delete on public.team_players from anon, authenticated;
revoke insert, update, delete on public.team_player_frame_defaults from anon, authenticated;
revoke insert, update, delete on public.team_squad_player_frame_assignments from anon, authenticated;
revoke insert, update, delete on public.team_squad_player_frame_positions from anon, authenticated;
revoke insert, update, delete on public.team_squad_staff_assignments from anon, authenticated;
revoke insert, update, delete on public.team_squad_staff_frame_assignments from anon, authenticated;
revoke insert, update, delete on public.scheduled_matches from anon, authenticated;
revoke insert, update, delete on public.match_attendance_responses from anon, authenticated;
revoke insert, update, delete on public.matches from anon, authenticated;
revoke insert, update, delete on public.match_players from anon, authenticated;
revoke insert, update, delete on public.match_players_positions from anon, authenticated;
revoke insert, update, delete on public.match_staff from anon, authenticated;
revoke insert, update, delete on public.match_events from anon, authenticated;
revoke insert, update, delete on public.match_opponent_players from anon, authenticated;
revoke insert, update, delete on public.local_opponents from anon, authenticated;
revoke insert, update, delete on public.team_contacts from anon, authenticated;
revoke insert, update, delete on public.team_contact_squads from anon, authenticated;
