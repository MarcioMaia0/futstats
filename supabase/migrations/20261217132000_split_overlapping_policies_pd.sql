-- Performance lote P-D (diagnostico 2026-12-17, item P4b): policies permissivas sobrepostas.
--
-- Aplicar depois do P-C (as expressoes abaixo ja usam (select auth.uid())).
--
-- 1. Policies FOR ALL em tabelas com SELECT proprio: a parte de leitura da ALL ja era
--    coberta pela policy de SELECT (using true, ou membro OR gestor). A ALL vira
--    INSERT/UPDATE/DELETE com as mesmas expressoes, e cada SELECT avalia uma policy so.
-- 2. media_assets e users: policies de SELECT duplicadas unidas por OR. Mesmo resultado:
--    "Team members can read roster person avatar media" ja era coberta por
--    "... or public p" (qualquer avatar de pessoa e legivel).
--
-- Rollback: dropar as policies novas deste arquivo e recriar as originais (mesma
-- semantica; expressoes sem o (select ...) do P-C):
--   create policy "App admins can manage app admins" on public.app_admins as PERMISSIVE for ALL to authenticated using (is_app_admin()) with check (is_app_admin());
--   create policy "Team members can read roster person avatar media" on public.media_assets as PERMISSIVE for SELECT to authenticated using ((EXISTS ( SELECT 1 FROM (((persons roster_person JOIN team_members roster_member ON ((roster_member.person_id = roster_person.id))) JOIN team_members viewer_member ON (((viewer_member.team_id = roster_member.team_id) AND (viewer_member.membership_status = 'ACTIVE'::team_membership_status)))) JOIN users viewer_user ON (((viewer_user.person_id = viewer_member.person_id) AND (viewer_user.id = auth.uid())))) WHERE ((roster_person.avatar_media_id = media_assets.id) AND (roster_member.membership_status = 'ACTIVE'::team_membership_status)))));
--   create policy "Users can read own media assets or public team crests" on public.media_assets as PERMISSIVE for SELECT to authenticated using ((is_app_admin() OR (owner_user_id = auth.uid()) OR ((domain = 'TEAM'::text) AND (purpose = 'CREST'::text))));
--   create policy "Users can read own media assets, public team crests or public p" on public.media_assets as PERMISSIVE for SELECT to authenticated using (((owner_user_id = auth.uid()) OR (EXISTS ( SELECT 1 FROM teams t WHERE (t.crest_media_id = media_assets.id))) OR (EXISTS ( SELECT 1 FROM persons p WHERE (p.avatar_media_id = media_assets.id)))));
--   create policy "Users can manage their person social connections" on public.person_social_connections as PERMISSIVE for ALL to authenticated using ((EXISTS ( SELECT 1 FROM users u WHERE ((u.id = auth.uid()) AND (u.person_id = person_social_connections.person_id))))) with check ((EXISTS ( SELECT 1 FROM users u WHERE ((u.id = auth.uid()) AND (u.person_id = person_social_connections.person_id)))));
--   create policy "Users can manage their own player modalities" on public.player_modalities as PERMISSIVE for ALL to authenticated using ((EXISTS ( SELECT 1 FROM (players p JOIN users u ON ((u.person_id = p.person_id))) WHERE ((p.id = player_modalities.player_id) AND (u.id = auth.uid()))))) with check ((EXISTS ( SELECT 1 FROM (players p JOIN users u ON ((u.person_id = p.person_id))) WHERE ((p.id = player_modalities.player_id) AND (u.id = auth.uid())))));
--   create policy "Users can manage their own player positions" on public.player_positions as PERMISSIVE for ALL to authenticated using ((EXISTS ( SELECT 1 FROM (players p JOIN users u ON ((u.person_id = p.person_id))) WHERE ((p.id = player_positions.player_id) AND (u.id = auth.uid()))))) with check ((EXISTS ( SELECT 1 FROM (players p JOIN users u ON ((u.person_id = p.person_id))) WHERE ((p.id = player_positions.player_id) AND (u.id = auth.uid())))));
--   create policy "Team managers can manage team modalities" on public.team_modalities as PERMISSIVE for ALL to authenticated using (is_team_manager(team_id)) with check (is_team_manager(team_id));
--   create policy "Team managers can manage team settings" on public.team_settings as PERMISSIVE for ALL to authenticated using (is_team_manager(team_id)) with check (is_team_manager(team_id));
--   create policy "Team managers can manage team social connections" on public.team_social_connections as PERMISSIVE for ALL to authenticated using (is_team_manager(team_id)) with check (is_team_manager(team_id));
--   create policy "Team managers can manage team squad players" on public.team_squad_players as PERMISSIVE for ALL to authenticated using ((EXISTS ( SELECT 1 FROM team_squads ts WHERE ((ts.id = team_squad_players.team_squad_id) AND is_team_manager(ts.team_id))))) with check ((EXISTS ( SELECT 1 FROM team_squads ts WHERE ((ts.id = team_squad_players.team_squad_id) AND is_team_manager(ts.team_id)))));
--   create policy "Team managers can manage team squads" on public.team_squads as PERMISSIVE for ALL to authenticated using (is_team_manager(team_id)) with check (is_team_manager(team_id));
--   create policy "Team members can read roster user profiles" on public.users as PERMISSIVE for SELECT to authenticated using (((deleted_at IS NULL) AND (EXISTS ( SELECT 1 FROM team_members target_member WHERE ((target_member.person_id = users.person_id) AND (target_member.membership_status = 'ACTIVE'::team_membership_status) AND (is_team_member(target_member.team_id) OR is_team_manager(target_member.team_id)))))));
--   create policy "Users can read themselves" on public.users as PERMISSIVE for SELECT to authenticated using (((id = auth.uid()) OR is_app_admin()));

-- 1. ALL -> INSERT/UPDATE/DELETE -----------------------------------------------

-- team_squads
drop policy if exists "Team managers can manage team squads" on public.team_squads;
create policy "Team managers can insert team squads" on public.team_squads
  for insert to authenticated with check (is_team_manager(team_id));
create policy "Team managers can update team squads" on public.team_squads
  for update to authenticated using (is_team_manager(team_id)) with check (is_team_manager(team_id));
create policy "Team managers can delete team squads" on public.team_squads
  for delete to authenticated using (is_team_manager(team_id));

-- team_squad_players
drop policy if exists "Team managers can manage team squad players" on public.team_squad_players;
create policy "Team managers can insert team squad players" on public.team_squad_players
  for insert to authenticated
  with check (exists (select 1 from public.team_squads ts
                      where ts.id = team_squad_players.team_squad_id and is_team_manager(ts.team_id)));
create policy "Team managers can update team squad players" on public.team_squad_players
  for update to authenticated
  using (exists (select 1 from public.team_squads ts
                 where ts.id = team_squad_players.team_squad_id and is_team_manager(ts.team_id)))
  with check (exists (select 1 from public.team_squads ts
                      where ts.id = team_squad_players.team_squad_id and is_team_manager(ts.team_id)));
create policy "Team managers can delete team squad players" on public.team_squad_players
  for delete to authenticated
  using (exists (select 1 from public.team_squads ts
                 where ts.id = team_squad_players.team_squad_id and is_team_manager(ts.team_id)));

-- team_modalities
drop policy if exists "Team managers can manage team modalities" on public.team_modalities;
create policy "Team managers can insert team modalities" on public.team_modalities
  for insert to authenticated with check (is_team_manager(team_id));
create policy "Team managers can update team modalities" on public.team_modalities
  for update to authenticated using (is_team_manager(team_id)) with check (is_team_manager(team_id));
create policy "Team managers can delete team modalities" on public.team_modalities
  for delete to authenticated using (is_team_manager(team_id));

-- team_settings
drop policy if exists "Team managers can manage team settings" on public.team_settings;
create policy "Team managers can insert team settings" on public.team_settings
  for insert to authenticated with check (is_team_manager(team_id));
create policy "Team managers can update team settings" on public.team_settings
  for update to authenticated using (is_team_manager(team_id)) with check (is_team_manager(team_id));
create policy "Team managers can delete team settings" on public.team_settings
  for delete to authenticated using (is_team_manager(team_id));

-- team_social_connections
drop policy if exists "Team managers can manage team social connections" on public.team_social_connections;
create policy "Team managers can insert team social connections" on public.team_social_connections
  for insert to authenticated with check (is_team_manager(team_id));
create policy "Team managers can update team social connections" on public.team_social_connections
  for update to authenticated using (is_team_manager(team_id)) with check (is_team_manager(team_id));
create policy "Team managers can delete team social connections" on public.team_social_connections
  for delete to authenticated using (is_team_manager(team_id));

-- app_admins
drop policy if exists "App admins can manage app admins" on public.app_admins;
create policy "App admins can insert app admins" on public.app_admins
  for insert to authenticated with check ((select is_app_admin()));
create policy "App admins can update app admins" on public.app_admins
  for update to authenticated using ((select is_app_admin())) with check ((select is_app_admin()));
create policy "App admins can delete app admins" on public.app_admins
  for delete to authenticated using ((select is_app_admin()));

-- person_social_connections
drop policy if exists "Users can manage their person social connections" on public.person_social_connections;
create policy "Users can insert their person social connections" on public.person_social_connections
  for insert to authenticated
  with check (exists (select 1 from public.users u
                      where u.id = (select auth.uid()) and u.person_id = person_social_connections.person_id));
create policy "Users can update their person social connections" on public.person_social_connections
  for update to authenticated
  using (exists (select 1 from public.users u
                 where u.id = (select auth.uid()) and u.person_id = person_social_connections.person_id))
  with check (exists (select 1 from public.users u
                      where u.id = (select auth.uid()) and u.person_id = person_social_connections.person_id));
create policy "Users can delete their person social connections" on public.person_social_connections
  for delete to authenticated
  using (exists (select 1 from public.users u
                 where u.id = (select auth.uid()) and u.person_id = person_social_connections.person_id));

-- player_modalities
drop policy if exists "Users can manage their own player modalities" on public.player_modalities;
create policy "Users can insert their own player modalities" on public.player_modalities
  for insert to authenticated
  with check (exists (select 1 from public.players p join public.users u on u.person_id = p.person_id
                      where p.id = player_modalities.player_id and u.id = (select auth.uid())));
create policy "Users can update their own player modalities" on public.player_modalities
  for update to authenticated
  using (exists (select 1 from public.players p join public.users u on u.person_id = p.person_id
                 where p.id = player_modalities.player_id and u.id = (select auth.uid())))
  with check (exists (select 1 from public.players p join public.users u on u.person_id = p.person_id
                      where p.id = player_modalities.player_id and u.id = (select auth.uid())));
create policy "Users can delete their own player modalities" on public.player_modalities
  for delete to authenticated
  using (exists (select 1 from public.players p join public.users u on u.person_id = p.person_id
                 where p.id = player_modalities.player_id and u.id = (select auth.uid())));

-- player_positions
drop policy if exists "Users can manage their own player positions" on public.player_positions;
create policy "Users can insert their own player positions" on public.player_positions
  for insert to authenticated
  with check (exists (select 1 from public.players p join public.users u on u.person_id = p.person_id
                      where p.id = player_positions.player_id and u.id = (select auth.uid())));
create policy "Users can update their own player positions" on public.player_positions
  for update to authenticated
  using (exists (select 1 from public.players p join public.users u on u.person_id = p.person_id
                 where p.id = player_positions.player_id and u.id = (select auth.uid())))
  with check (exists (select 1 from public.players p join public.users u on u.person_id = p.person_id
                      where p.id = player_positions.player_id and u.id = (select auth.uid())));
create policy "Users can delete their own player positions" on public.player_positions
  for delete to authenticated
  using (exists (select 1 from public.players p join public.users u on u.person_id = p.person_id
                 where p.id = player_positions.player_id and u.id = (select auth.uid())));

-- 2. SELECT duplicados -> uma policy --------------------------------------------

-- media_assets
drop policy if exists "Team members can read roster person avatar media" on public.media_assets;
drop policy if exists "Users can read own media assets or public team crests" on public.media_assets;
drop policy if exists "Users can read own media assets, public team crests or public p" on public.media_assets;
create policy "Users can read own, crest and person avatar media" on public.media_assets
  for select to authenticated
  using (
    (select is_app_admin())
    or owner_user_id = (select auth.uid())
    or (domain = 'TEAM' and purpose = 'CREST')
    or exists (select 1 from public.teams t where t.crest_media_id = media_assets.id)
    or exists (select 1 from public.persons p where p.avatar_media_id = media_assets.id)
  );

-- users
drop policy if exists "Users can read themselves" on public.users;
drop policy if exists "Team members can read roster user profiles" on public.users;
create policy "Users can read themselves and roster profiles" on public.users
  for select to authenticated
  using (
    id = (select auth.uid())
    or (select is_app_admin())
    or (
      deleted_at is null
      and exists (
        select 1 from public.team_members target_member
        where target_member.person_id = users.person_id
          and target_member.membership_status = 'ACTIVE'
          and (is_team_member(target_member.team_id) or is_team_manager(target_member.team_id))
      )
    )
  );
