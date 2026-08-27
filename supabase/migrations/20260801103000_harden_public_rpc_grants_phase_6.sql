-- Phase 6 hardening: reduce exposed SECURITY DEFINER RPC surface.
--
-- Keep anon access only for RPCs that are intentionally used before login:
-- - resolve_login_identifier(text)
-- - check_username_availability(text)

revoke execute on function public.archive_join_request_operational_notifications(uuid) from public, anon;
grant execute on function public.archive_join_request_operational_notifications(uuid) to authenticated;

revoke execute on function public.archive_notification(uuid) from public, anon;
grant execute on function public.archive_notification(uuid) to authenticated;

revoke execute on function public.bootstrap_current_user() from public, anon;
grant execute on function public.bootstrap_current_user() to authenticated;

revoke execute on function public.cancel_team_join_request(uuid) from public, anon;
grant execute on function public.cancel_team_join_request(uuid) to authenticated;

revoke execute on function public.complete_my_profile(jsonb) from public, anon;
grant execute on function public.complete_my_profile(jsonb) to authenticated;

revoke execute on function public.complete_start_path_choice(public.start_path_choice) from public, anon;
grant execute on function public.complete_start_path_choice(public.start_path_choice) to authenticated;

revoke execute on function public.create_team(jsonb) from public, anon;
grant execute on function public.create_team(jsonb) to authenticated;

revoke execute on function public.create_team_join_request(uuid, public.join_request_source) from public, anon;
grant execute on function public.create_team_join_request(uuid, public.join_request_source) to authenticated;

revoke execute on function public.get_me() from public, anon;
grant execute on function public.get_me() to authenticated;

revoke execute on function public.get_my_notifications(boolean) from public, anon;
grant execute on function public.get_my_notifications(boolean) to authenticated;

revoke execute on function public.is_team_manager(uuid) from public, anon;
grant execute on function public.is_team_manager(uuid) to authenticated;

revoke execute on function public.is_team_member(uuid) from public, anon;
grant execute on function public.is_team_member(uuid) to authenticated;

revoke execute on function public.mark_notification_read(uuid) from public, anon;
grant execute on function public.mark_notification_read(uuid) to authenticated;

revoke execute on function public.reject_team_join_request(uuid, text) from public, anon;
grant execute on function public.reject_team_join_request(uuid, text) to authenticated;

revoke execute on function public.save_current_user_theme_overrides(jsonb) from public, anon;
grant execute on function public.save_current_user_theme_overrides(jsonb) to authenticated;

revoke execute on function public.update_my_player_declared_profile(jsonb) from public, anon;
grant execute on function public.update_my_player_declared_profile(jsonb) to authenticated;

-- Internal/helper functions should not be directly executable through the REST RPC surface.
revoke execute on function public.cleanup_replaced_person_avatar_media_assets() from public, anon, authenticated;
revoke execute on function public.create_notification(uuid, public.notification_type, text, text, text, jsonb) from public, anon, authenticated;
revoke execute on function public.delete_person_dependent_media_assets() from public, anon, authenticated;
revoke execute on function public.delete_team_dependent_media_assets() from public, anon, authenticated;
revoke execute on function public.recalculate_player_profile_completeness(uuid) from public, anon, authenticated;
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
revoke execute on function public.sync_team_player_frame_default_to_assignments() from public, anon, authenticated;
revoke execute on function public.trg_recalculate_player_profile_completeness() from public, anon, authenticated;
revoke execute on function public.trg_recalculate_player_profile_completeness_from_players() from public, anon, authenticated;

-- Trigger/helper functions with mutable search_path advisor warnings.
alter function public.touch_updated_at() set search_path = public, pg_temp;
alter function public.normalize_search_text(text) set search_path = public, pg_temp;
alter function public.make_slug(text) set search_path = public, pg_temp;
alter function public.ensure_team_player_person_consistency() set search_path = public, pg_temp;
alter function public.is_reserved_username(text) set search_path = public, pg_temp;
alter function public.prevent_invalid_active_role_conflicts() set search_path = public, pg_temp;

-- Trigger-only helpers should not be called directly by app roles.
revoke execute on function public.touch_updated_at() from public, anon, authenticated;
revoke execute on function public.ensure_team_player_person_consistency() from public, anon, authenticated;
revoke execute on function public.prevent_invalid_active_role_conflicts() from public, anon, authenticated;
