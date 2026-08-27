alter table public.person_claim_merges
  alter column target_team_member_id drop not null;

alter table public.person_claim_merges
  drop constraint if exists person_claim_merges_target_player_id_fkey;

alter table public.person_claim_merges
  add constraint person_claim_merges_target_player_id_fkey
  foreign key (target_player_id)
  references public.players(id)
  on update cascade
  on delete set null;

alter table public.person_claim_merges
  drop constraint if exists person_claim_merges_target_team_member_id_fkey;

alter table public.person_claim_merges
  add constraint person_claim_merges_target_team_member_id_fkey
  foreign key (target_team_member_id)
  references public.team_members(id)
  on update cascade
  on delete set null;
