---
title: Phase 6 Regression Checklist
status: Completed
version: 1.1.0
owner: Product Architecture
last_update: 2026-08-01
related_documents:
  - ../Release_1_0/Current_Project_Status.md
  - ../Release_1_0/Handoff_Guide.md
  - ../Release_1_0/Open_Issues.md
---

# Phase 6 Regression Checklist

## Scope

Regression checklist for the phase 6 block covering people, roster, notifications, history consolidation, rollback, account navigation, and global admin behavior.

## Automated Local Checks

- `npm.cmd run typecheck` in `apps/mobile` must pass.
- Search must not find active temporary rollback fallback from `TEAM_PERSON_CLAIM_REQUEST_CANCELLED` to `TEAM_PERSON_CLAIM_MERGE_REVERTED`.
- Account screens must render `AppBottomBar` even when `activeTeam` is null.
- `AppRoot` must route account search to `join-team` when there is no active team and to `person-player-search` when there is an active team.

## Manual Regression

Status em 2026-08-01: os itens manuais abaixo foram confirmados como funcionando nos perfis alvo da fase 6.

### Account Navigation

- User without team opens profile and sees the bottom menu.
- User without team taps Home and returns to start path.
- User without team taps Search and opens join team flow.
- User with active team taps Home and returns to team profile.
- User with active team taps Search and opens person/player search.
- Profile, user settings, my requests, and history consolidation screens all keep the bottom menu visible.

### Roster And Member Profile

- Roster loads real team members.
- Player categories, frames, positions, jersey numbers, dominant foot, and avatar summary render correctly.
- Committee, director, president, and head coach contexts render correctly.
- Current member permissions still gate edits as expected.
- Global admin can edit members without being blocked by local membership checks.
- Member profile modal remains acceptable for the current complexity.

### Join Requests And Notifications

- Pending join request appears in notifications.
- Approving a join request updates the notification state locally.
- Rejecting a join request updates the notification state locally.
- Approved join request notification is created for the requester as `TEAM_JOIN_REQUEST_APPROVED`.
- Profile notification badge reflects pending action state.

### History Consolidation

- User starts the flow from Profile > Settings > Consolidar historico.
- Flow selects a team first, then searches a person inside that team.
- Global bottom search does not start history consolidation.
- Duplicate pending request for the same requester/team/source is blocked.
- User can view own requests and cancel pending requests.
- Receiver can approve or reject pending requests.
- Claim notification modal shows requester/source comparison.
- Approved consolidation preserves canonical target profile data.

### Admin Consolidation And Rollback

- Team settings opens history consolidations area.
- Applied, rejected, pending, and reverted states render correctly when present.
- Rollback requires a non-empty reason.
- Rollback restores active source links.
- Rollback creates requester notification as `TEAM_PERSON_CLAIM_MERGE_REVERTED`.
- Reverted consolidation no longer depends on the old cancellation fallback.
- Global admin can access and operate consolidation review/rollback without direct team membership.

## Remaining Phase 6 Gates

- Completed in 2026-08-01: run this checklist once on a user without team, once on a regular team member, once on a president/director account, and once on global admin.
- Completed in 2026-08-01: review Supabase advisors, RLS, and sensitive RPC grants as an initial hardening pass.
- Reconcile remote/local migration history separately. Do not run `supabase db push` or `supabase migration repair` without an explicit plan.
