-- Performance lote P-C (diagnostico 2026-12-17, item P4a): RLS initplan.
--
-- auth.uid() e is_app_admin() eram reavaliadas a cada linha. Envolvidas em (select ...),
-- o Postgres avalia uma vez por consulta (initPlan). Mesma semantica: as duas funcoes
-- dependem so da sessao, nao da linha. Expressoes geradas do catalogo, mudando somente
-- essas chamadas. 34 policies (as demais do advisor sairam no H2/H3).
--
-- Rollback (expressoes anteriores):
--   alter policy "App admins can manage app admins" on public.app_admins using (is_app_admin()) with check (is_app_admin());
--   alter policy "App admins can read app admins" on public.app_admins using (is_app_admin());
--   alter policy "Authenticated users can create venues" on public.venues with check (((created_by_user_id = auth.uid()) AND ((owner_team_id IS NULL) OR is_team_manager(owner_team_id))));
--   alter policy "Authenticated users can read visible person social connections" on public.person_social_connections using (((is_visible = true) OR (EXISTS ( SELECT 1 FROM users u WHERE ((u.id = auth.uid()) AND (u.person_id = person_social_connections.person_id))))));
--   alter policy "Claim merge item participants can read" on public.person_claim_merge_items using ((is_app_admin() OR (EXISTS ( SELECT 1 FROM (person_claim_merges pcm LEFT JOIN person_claim_request_notifications pcrn ON (((pcrn.claim_request_id = pcm.claim_request_id) AND (pcrn.recipient_user_id = auth.uid())))) WHERE ((pcm.id = person_claim_merge_items.merge_id) AND ((pcm.requested_by_user_id = auth.uid()) OR (pcm.approved_by_user_id = auth.uid()) OR (pcrn.id IS NOT NULL)))))));
--   alter policy "Claim merge participants can read" on public.person_claim_merges using ((is_app_admin() OR (requested_by_user_id = auth.uid()) OR (approved_by_user_id = auth.uid()) OR (EXISTS ( SELECT 1 FROM person_claim_request_notifications pcrn WHERE ((pcrn.claim_request_id = person_claim_merges.claim_request_id) AND (pcrn.recipient_user_id = auth.uid()))))));
--   alter policy "Claim request recipients can read notification links" on public.person_claim_request_notifications using (((recipient_user_id = auth.uid()) OR is_app_admin()));
--   alter policy "Claim request requester and recipients can read" on public.person_claim_requests using ((is_app_admin() OR (requester_user_id = auth.uid()) OR (EXISTS ( SELECT 1 FROM person_claim_request_notifications pcrn WHERE ((pcrn.claim_request_id = person_claim_requests.id) AND (pcrn.recipient_user_id = auth.uid()))))));
--   alter policy "Users can manage their own player positions" on public.player_positions using ((EXISTS ( SELECT 1 FROM (players p JOIN users u ON ((u.person_id = p.person_id))) WHERE ((p.id = player_positions.player_id) AND (u.id = auth.uid()))))) with check ((EXISTS ( SELECT 1 FROM (players p JOIN users u ON ((u.person_id = p.person_id))) WHERE ((p.id = player_positions.player_id) AND (u.id = auth.uid())))));
--   alter policy "Team managers can update venues" on public.venues using ((((owner_team_id IS NOT NULL) AND is_team_manager(owner_team_id)) OR ((owner_team_id IS NULL) AND (created_by_user_id = auth.uid())))) with check ((((owner_team_id IS NOT NULL) AND is_team_manager(owner_team_id)) OR ((owner_team_id IS NULL) AND (created_by_user_id = auth.uid()))));
--   alter policy "Team members can read roster person avatar media" on public.media_assets using ((EXISTS ( SELECT 1 FROM (((persons roster_person JOIN team_members roster_member ON ((roster_member.person_id = roster_person.id))) JOIN team_members viewer_member ON (((viewer_member.team_id = roster_member.team_id) AND (viewer_member.membership_status = 'ACTIVE'::team_membership_status)))) JOIN users viewer_user ON (((viewer_user.person_id = viewer_member.person_id) AND (viewer_user.id = auth.uid())))) WHERE ((roster_person.avatar_media_id = media_assets.id) AND (roster_member.membership_status = 'ACTIVE'::team_membership_status)))));
--   alter policy "Users can delete their own media assets" on public.media_assets using (((owner_user_id = auth.uid()) OR is_app_admin()));
--   alter policy "Users can insert their own media assets" on public.media_assets with check (((owner_user_id = auth.uid()) OR is_app_admin()));
--   alter policy "Users can insert their preferences" on public.user_preferences with check (((user_id = auth.uid()) OR is_app_admin()));
--   alter policy "Users can insert their push tokens" on public.user_push_tokens with check ((user_id = auth.uid()));
--   alter policy "Users can manage their own player modalities" on public.player_modalities using ((EXISTS ( SELECT 1 FROM (players p JOIN users u ON ((u.person_id = p.person_id))) WHERE ((p.id = player_modalities.player_id) AND (u.id = auth.uid()))))) with check ((EXISTS ( SELECT 1 FROM (players p JOIN users u ON ((u.person_id = p.person_id))) WHERE ((p.id = player_modalities.player_id) AND (u.id = auth.uid())))));
--   alter policy "Users can create their team view preferences" on public.team_view_preferences with check (((user_id = auth.uid()) AND (EXISTS ( SELECT 1 FROM (users u JOIN team_members tm ON ((tm.person_id = u.person_id))) WHERE ((u.id = auth.uid()) AND (tm.team_id = team_view_preferences.team_id) AND (tm.membership_status = 'ACTIVE'::team_membership_status))))));
--   alter policy "Users can delete their team view preferences" on public.team_view_preferences using ((user_id = auth.uid()));
--   alter policy "Users can manage their person social connections" on public.person_social_connections using ((EXISTS ( SELECT 1 FROM users u WHERE ((u.id = auth.uid()) AND (u.person_id = person_social_connections.person_id))))) with check ((EXISTS ( SELECT 1 FROM users u WHERE ((u.id = auth.uid()) AND (u.person_id = person_social_connections.person_id)))));
--   alter policy "Users can read own media assets or public team crests" on public.media_assets using ((is_app_admin() OR (owner_user_id = auth.uid()) OR ((domain = 'TEAM'::text) AND (purpose = 'CREST'::text))));
--   alter policy "Users can read own media assets, public team crests or public p" on public.media_assets using (((owner_user_id = auth.uid()) OR (EXISTS ( SELECT 1 FROM teams t WHERE (t.crest_media_id = media_assets.id))) OR (EXISTS ( SELECT 1 FROM persons p WHERE (p.avatar_media_id = media_assets.id)))));
--   alter policy "Users can read their join requests" on public.team_join_requests using (((requester_user_id = auth.uid()) OR is_team_manager(team_id)));
--   alter policy "Users can read their notifications" on public.notifications using (((recipient_user_id = auth.uid()) OR is_app_admin()));
--   alter policy "Users can read their preferences" on public.user_preferences using (((user_id = auth.uid()) OR is_app_admin()));
--   alter policy "Users can read their push tokens" on public.user_push_tokens using ((user_id = auth.uid()));
--   alter policy "Users can read their team roles" on public.user_team_roles using (((user_id = auth.uid()) OR is_team_manager(team_id)));
--   alter policy "Users can read themselves" on public.users using (((id = auth.uid()) OR is_app_admin()));
--   alter policy "Users can update their notifications" on public.notifications using (((recipient_user_id = auth.uid()) OR is_app_admin())) with check (((recipient_user_id = auth.uid()) OR is_app_admin()));
--   alter policy "Users can update their own media assets" on public.media_assets using (((owner_user_id = auth.uid()) OR is_app_admin())) with check (((owner_user_id = auth.uid()) OR is_app_admin()));
--   alter policy "Users can update their preferences" on public.user_preferences using (((user_id = auth.uid()) OR is_app_admin())) with check (((user_id = auth.uid()) OR is_app_admin()));
--   alter policy "Users can update their push tokens" on public.user_push_tokens using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
--   alter policy "Users can update themselves" on public.users using (((id = auth.uid()) OR is_app_admin())) with check (((id = auth.uid()) OR is_app_admin()));
--   alter policy "Users can read their team view preferences" on public.team_view_preferences using ((user_id = auth.uid()));
--   alter policy "Users can update their team view preferences" on public.team_view_preferences using ((user_id = auth.uid())) with check ((user_id = auth.uid()));

alter policy "App admins can manage app admins" on public.app_admins
  using ((select is_app_admin()))
  with check ((select is_app_admin()));
alter policy "App admins can read app admins" on public.app_admins
  using ((select is_app_admin()));
alter policy "Authenticated users can create venues" on public.venues
  with check (((created_by_user_id = (select auth.uid())) AND ((owner_team_id IS NULL) OR is_team_manager(owner_team_id))));
alter policy "Authenticated users can read visible person social connections" on public.person_social_connections
  using (((is_visible = true) OR (EXISTS ( SELECT 1 FROM users u WHERE ((u.id = (select auth.uid())) AND (u.person_id = person_social_connections.person_id))))));
alter policy "Claim merge item participants can read" on public.person_claim_merge_items
  using (((select is_app_admin()) OR (EXISTS ( SELECT 1 FROM (person_claim_merges pcm LEFT JOIN person_claim_request_notifications pcrn ON (((pcrn.claim_request_id = pcm.claim_request_id) AND (pcrn.recipient_user_id = (select auth.uid()))))) WHERE ((pcm.id = person_claim_merge_items.merge_id) AND ((pcm.requested_by_user_id = (select auth.uid())) OR (pcm.approved_by_user_id = (select auth.uid())) OR (pcrn.id IS NOT NULL)))))));
alter policy "Claim merge participants can read" on public.person_claim_merges
  using (((select is_app_admin()) OR (requested_by_user_id = (select auth.uid())) OR (approved_by_user_id = (select auth.uid())) OR (EXISTS ( SELECT 1 FROM person_claim_request_notifications pcrn WHERE ((pcrn.claim_request_id = person_claim_merges.claim_request_id) AND (pcrn.recipient_user_id = (select auth.uid())))))));
alter policy "Claim request recipients can read notification links" on public.person_claim_request_notifications
  using (((recipient_user_id = (select auth.uid())) OR (select is_app_admin())));
alter policy "Claim request requester and recipients can read" on public.person_claim_requests
  using (((select is_app_admin()) OR (requester_user_id = (select auth.uid())) OR (EXISTS ( SELECT 1 FROM person_claim_request_notifications pcrn WHERE ((pcrn.claim_request_id = person_claim_requests.id) AND (pcrn.recipient_user_id = (select auth.uid())))))));
alter policy "Users can manage their own player positions" on public.player_positions
  using ((EXISTS ( SELECT 1 FROM (players p JOIN users u ON ((u.person_id = p.person_id))) WHERE ((p.id = player_positions.player_id) AND (u.id = (select auth.uid()))))))
  with check ((EXISTS ( SELECT 1 FROM (players p JOIN users u ON ((u.person_id = p.person_id))) WHERE ((p.id = player_positions.player_id) AND (u.id = (select auth.uid()))))));
alter policy "Team managers can update venues" on public.venues
  using ((((owner_team_id IS NOT NULL) AND is_team_manager(owner_team_id)) OR ((owner_team_id IS NULL) AND (created_by_user_id = (select auth.uid())))))
  with check ((((owner_team_id IS NOT NULL) AND is_team_manager(owner_team_id)) OR ((owner_team_id IS NULL) AND (created_by_user_id = (select auth.uid())))));
alter policy "Team members can read roster person avatar media" on public.media_assets
  using ((EXISTS ( SELECT 1 FROM (((persons roster_person JOIN team_members roster_member ON ((roster_member.person_id = roster_person.id))) JOIN team_members viewer_member ON (((viewer_member.team_id = roster_member.team_id) AND (viewer_member.membership_status = 'ACTIVE'::team_membership_status)))) JOIN users viewer_user ON (((viewer_user.person_id = viewer_member.person_id) AND (viewer_user.id = (select auth.uid()))))) WHERE ((roster_person.avatar_media_id = media_assets.id) AND (roster_member.membership_status = 'ACTIVE'::team_membership_status)))));
alter policy "Users can delete their own media assets" on public.media_assets
  using (((owner_user_id = (select auth.uid())) OR (select is_app_admin())));
alter policy "Users can insert their own media assets" on public.media_assets
  with check (((owner_user_id = (select auth.uid())) OR (select is_app_admin())));
alter policy "Users can insert their preferences" on public.user_preferences
  with check (((user_id = (select auth.uid())) OR (select is_app_admin())));
alter policy "Users can insert their push tokens" on public.user_push_tokens
  with check ((user_id = (select auth.uid())));
alter policy "Users can manage their own player modalities" on public.player_modalities
  using ((EXISTS ( SELECT 1 FROM (players p JOIN users u ON ((u.person_id = p.person_id))) WHERE ((p.id = player_modalities.player_id) AND (u.id = (select auth.uid()))))))
  with check ((EXISTS ( SELECT 1 FROM (players p JOIN users u ON ((u.person_id = p.person_id))) WHERE ((p.id = player_modalities.player_id) AND (u.id = (select auth.uid()))))));
alter policy "Users can create their team view preferences" on public.team_view_preferences
  with check (((user_id = (select auth.uid())) AND (EXISTS ( SELECT 1 FROM (users u JOIN team_members tm ON ((tm.person_id = u.person_id))) WHERE ((u.id = (select auth.uid())) AND (tm.team_id = team_view_preferences.team_id) AND (tm.membership_status = 'ACTIVE'::team_membership_status))))));
alter policy "Users can delete their team view preferences" on public.team_view_preferences
  using ((user_id = (select auth.uid())));
alter policy "Users can manage their person social connections" on public.person_social_connections
  using ((EXISTS ( SELECT 1 FROM users u WHERE ((u.id = (select auth.uid())) AND (u.person_id = person_social_connections.person_id)))))
  with check ((EXISTS ( SELECT 1 FROM users u WHERE ((u.id = (select auth.uid())) AND (u.person_id = person_social_connections.person_id)))));
alter policy "Users can read own media assets or public team crests" on public.media_assets
  using (((select is_app_admin()) OR (owner_user_id = (select auth.uid())) OR ((domain = 'TEAM'::text) AND (purpose = 'CREST'::text))));
alter policy "Users can read own media assets, public team crests or public p" on public.media_assets
  using (((owner_user_id = (select auth.uid())) OR (EXISTS ( SELECT 1 FROM teams t WHERE (t.crest_media_id = media_assets.id))) OR (EXISTS ( SELECT 1 FROM persons p WHERE (p.avatar_media_id = media_assets.id)))));
alter policy "Users can read their join requests" on public.team_join_requests
  using (((requester_user_id = (select auth.uid())) OR is_team_manager(team_id)));
alter policy "Users can read their notifications" on public.notifications
  using (((recipient_user_id = (select auth.uid())) OR (select is_app_admin())));
alter policy "Users can read their preferences" on public.user_preferences
  using (((user_id = (select auth.uid())) OR (select is_app_admin())));
alter policy "Users can read their push tokens" on public.user_push_tokens
  using ((user_id = (select auth.uid())));
alter policy "Users can read their team roles" on public.user_team_roles
  using (((user_id = (select auth.uid())) OR is_team_manager(team_id)));
alter policy "Users can read themselves" on public.users
  using (((id = (select auth.uid())) OR (select is_app_admin())));
alter policy "Users can update their notifications" on public.notifications
  using (((recipient_user_id = (select auth.uid())) OR (select is_app_admin())))
  with check (((recipient_user_id = (select auth.uid())) OR (select is_app_admin())));
alter policy "Users can update their own media assets" on public.media_assets
  using (((owner_user_id = (select auth.uid())) OR (select is_app_admin())))
  with check (((owner_user_id = (select auth.uid())) OR (select is_app_admin())));
alter policy "Users can update their preferences" on public.user_preferences
  using (((user_id = (select auth.uid())) OR (select is_app_admin())))
  with check (((user_id = (select auth.uid())) OR (select is_app_admin())));
alter policy "Users can update their push tokens" on public.user_push_tokens
  using ((user_id = (select auth.uid())))
  with check ((user_id = (select auth.uid())));
alter policy "Users can update themselves" on public.users
  using (((id = (select auth.uid())) OR (select is_app_admin())))
  with check (((id = (select auth.uid())) OR (select is_app_admin())));
alter policy "Users can read their team view preferences" on public.team_view_preferences
  using ((user_id = (select auth.uid())));
alter policy "Users can update their team view preferences" on public.team_view_preferences
  using ((user_id = (select auth.uid())))
  with check ((user_id = (select auth.uid())));
