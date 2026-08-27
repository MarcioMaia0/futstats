create index if not exists idx_person_claim_requests_requester_person_id
  on public.person_claim_requests (requester_person_id);

create index if not exists idx_person_claim_requests_source_player_id
  on public.person_claim_requests (source_player_id)
  where source_player_id is not null;

create index if not exists idx_person_claim_requests_source_team_member_id
  on public.person_claim_requests (source_team_member_id);

create index if not exists idx_person_claim_requests_source_team_player_id
  on public.person_claim_requests (source_team_player_id)
  where source_team_player_id is not null;

create index if not exists idx_person_claim_requests_cancelled_by_user_id
  on public.person_claim_requests (cancelled_by_user_id)
  where cancelled_by_user_id is not null;

create index if not exists idx_person_claim_requests_resolved_by_user_id
  on public.person_claim_requests (resolved_by_user_id)
  where resolved_by_user_id is not null;

create index if not exists idx_person_claim_request_notifications_notification_id
  on public.person_claim_request_notifications (notification_id)
  where notification_id is not null;

create index if not exists idx_person_claim_merges_source_player_id
  on public.person_claim_merges (source_player_id)
  where source_player_id is not null;

create index if not exists idx_person_claim_merges_target_player_id
  on public.person_claim_merges (target_player_id)
  where target_player_id is not null;

create index if not exists idx_person_claim_merges_source_team_member_id
  on public.person_claim_merges (source_team_member_id);

create index if not exists idx_person_claim_merges_target_team_member_id
  on public.person_claim_merges (target_team_member_id);

create index if not exists idx_person_claim_merges_requested_by_user_id
  on public.person_claim_merges (requested_by_user_id);

create index if not exists idx_person_claim_merges_approved_by_user_id
  on public.person_claim_merges (approved_by_user_id);

create index if not exists idx_person_claim_merges_reverted_by_user_id
  on public.person_claim_merges (reverted_by_user_id)
  where reverted_by_user_id is not null;
