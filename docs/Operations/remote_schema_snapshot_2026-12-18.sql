


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE EXTENSION IF NOT EXISTS "pg_cron" WITH SCHEMA "pg_catalog";






CREATE EXTENSION IF NOT EXISTS "pg_net" WITH SCHEMA "extensions";






COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "unaccent" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE TYPE "public"."approved_membership_mode" AS ENUM (
    'PLAYER',
    'COMMITTEE',
    'DIRECTOR',
    'PRESIDENT',
    'PLAYER_DIRECTOR',
    'PLAYER_PRESIDENT',
    'PLAYER_COMMITTEE'
);


ALTER TYPE "public"."approved_membership_mode" OWNER TO "postgres";


CREATE TYPE "public"."attendance_response_status" AS ENUM (
    'PENDING',
    'GOING',
    'NOT_GOING',
    'MAYBE',
    'GOING_NOT_PLAYING',
    'CONFIRMED_NO_SHOW'
);


ALTER TYPE "public"."attendance_response_status" OWNER TO "postgres";


CREATE TYPE "public"."body_part" AS ENUM (
    'RIGHT_FOOT',
    'LEFT_FOOT',
    'HEAD',
    'OTHER'
);


ALTER TYPE "public"."body_part" OWNER TO "postgres";


CREATE TYPE "public"."default_frame_type" AS ENUM (
    'SECOND_FRAME',
    'FIRST_FRAME',
    'UNASSIGNED'
);


ALTER TYPE "public"."default_frame_type" OWNER TO "postgres";


CREATE TYPE "public"."dominant_foot" AS ENUM (
    'RIGHT',
    'LEFT',
    'AMBIDEXTROUS'
);


ALTER TYPE "public"."dominant_foot" OWNER TO "postgres";


CREATE TYPE "public"."event_completion_stage" AS ENUM (
    'MINIMAL',
    'PARTIAL',
    'DETAILED',
    'REVIEWED'
);


ALTER TYPE "public"."event_completion_stage" OWNER TO "postgres";


CREATE TYPE "public"."event_context_side" AS ENUM (
    'ATTACK',
    'DEFENSE'
);


ALTER TYPE "public"."event_context_side" OWNER TO "postgres";


CREATE TYPE "public"."home_match_capability" AS ENUM (
    'HAS_HOME_VENUE',
    'NO_HOME_VENUE',
    'NOT_DEFINED_YET'
);


ALTER TYPE "public"."home_match_capability" OWNER TO "postgres";


CREATE TYPE "public"."join_request_source" AS ENUM (
    'START_PATH_SELECTION',
    'TEAM_DISCOVERY',
    'TEAM_PROFILE',
    'OTHER'
);


ALTER TYPE "public"."join_request_source" OWNER TO "postgres";


CREATE TYPE "public"."language_mode" AS ENUM (
    'TECHNICAL',
    'VARZEA',
    'RESENHA'
);


ALTER TYPE "public"."language_mode" OWNER TO "postgres";


CREATE TYPE "public"."match_analysis_status" AS ENUM (
    'NOT_STARTED',
    'IN_REVIEW',
    'FINALIZED'
);


ALTER TYPE "public"."match_analysis_status" OWNER TO "postgres";


CREATE TYPE "public"."match_event_time_confidence" AS ENUM (
    'HIGH',
    'MEDIUM',
    'LOW',
    'BLIND_WINDOW_ESTIMATED'
);


ALTER TYPE "public"."match_event_time_confidence" OWNER TO "postgres";


CREATE TYPE "public"."match_event_type" AS ENUM (
    'PERIOD_START',
    'PERIOD_END',
    'CLOCK_PAUSE',
    'CLOCK_RESUME',
    'MATCH_END',
    'SHOT',
    'POSSESSION_CHANGE',
    'GOAL',
    'FOUL',
    'PASS',
    'DRIBBLE',
    'SAVE',
    'BLOCK',
    'CARD',
    'TURNOVER',
    'INTERCEPTION',
    'TACKLE',
    'ASSIST'
);


ALTER TYPE "public"."match_event_type" OWNER TO "postgres";


CREATE TYPE "public"."match_frame_type" AS ENUM (
    'UNIQUE_FRAME',
    'SECOND_FRAME',
    'FIRST_FRAME'
);


ALTER TYPE "public"."match_frame_type" OWNER TO "postgres";


CREATE TYPE "public"."match_operation_phase" AS ENUM (
    'READY_TO_START',
    'FIRST_HALF_LIVE',
    'FIRST_HALF_PAUSED',
    'HALFTIME',
    'SECOND_HALF_LIVE',
    'SECOND_HALF_PAUSED',
    'COMPLETED',
    'CANCELLED'
);


ALTER TYPE "public"."match_operation_phase" OWNER TO "postgres";


CREATE TYPE "public"."match_opponent_type" AS ENUM (
    'APP_TEAM',
    'LOCAL_OPPONENT'
);


ALTER TYPE "public"."match_opponent_type" OWNER TO "postgres";


CREATE TYPE "public"."match_period_phase" AS ENUM (
    'FIRST_HALF',
    'HALFTIME',
    'SECOND_HALF',
    'POST_MATCH'
);


ALTER TYPE "public"."match_period_phase" OWNER TO "postgres";


CREATE TYPE "public"."match_status" AS ENUM (
    'DRAFT',
    'IN_PROGRESS',
    'COMPLETED',
    'CANCELLED'
);


ALTER TYPE "public"."match_status" OWNER TO "postgres";


CREATE TYPE "public"."media_asset_status" AS ENUM (
    'TEMPORARY',
    'UPLOADED',
    'READY',
    'FAILED',
    'DELETED'
);


ALTER TYPE "public"."media_asset_status" OWNER TO "postgres";


CREATE TYPE "public"."name_display" AS ENUM (
    'NAME',
    'NICKNAME',
    'BOTH'
);


ALTER TYPE "public"."name_display" OWNER TO "postgres";


CREATE TYPE "public"."notification_status" AS ENUM (
    'UNREAD',
    'READ',
    'ARCHIVED'
);


ALTER TYPE "public"."notification_status" OWNER TO "postgres";


CREATE TYPE "public"."notification_type" AS ENUM (
    'TEAM_JOIN_REQUEST_CREATED',
    'TEAM_JOIN_REQUEST_APPROVED',
    'TEAM_JOIN_REQUEST_REJECTED',
    'MATCH_REMINDER',
    'SOCIAL_CONNECTION_ATTENTION',
    'PLAYER_WELCOME_PUBLISHED',
    'TEAM_PRESIDENCY_ELECTION_OPENED',
    'TEAM_PRESIDENCY_ELECTION_APPROVED',
    'TEAM_PERSON_CLAIM_REQUEST_CREATED',
    'TEAM_PERSON_CLAIM_REQUEST_APPROVED',
    'TEAM_PERSON_CLAIM_REQUEST_REJECTED',
    'TEAM_PERSON_CLAIM_REQUEST_CANCELLED',
    'TEAM_PERSON_CLAIM_MERGE_REVERTED'
);


ALTER TYPE "public"."notification_type" OWNER TO "postgres";


CREATE TYPE "public"."operational_merge_status" AS ENUM (
    'ACTIVE',
    'MERGED',
    'DISABLED'
);


ALTER TYPE "public"."operational_merge_status" OWNER TO "postgres";


CREATE TYPE "public"."participant_side" AS ENUM (
    'HOME',
    'OPPONENT'
);


ALTER TYPE "public"."participant_side" OWNER TO "postgres";


CREATE TYPE "public"."person_claim_merge_item_operation" AS ENUM (
    'UPDATE',
    'INSERT',
    'DEACTIVATE',
    'DELETE'
);


ALTER TYPE "public"."person_claim_merge_item_operation" OWNER TO "postgres";


CREATE TYPE "public"."person_claim_merge_status" AS ENUM (
    'APPLIED',
    'REVERTED'
);


ALTER TYPE "public"."person_claim_merge_status" OWNER TO "postgres";


CREATE TYPE "public"."person_claim_mode" AS ENUM (
    'CLAIM_PERSON_ONLY',
    'MERGE_OPERATIONAL_PLAYER'
);


ALTER TYPE "public"."person_claim_mode" OWNER TO "postgres";


CREATE TYPE "public"."person_claim_request_status" AS ENUM (
    'PENDING',
    'APPROVED',
    'REJECTED',
    'CANCELLED'
);


ALTER TYPE "public"."person_claim_request_status" OWNER TO "postgres";


CREATE TYPE "public"."person_gender" AS ENUM (
    'MALE',
    'FEMALE',
    'NON_BINARY',
    'NOT_INFORMED'
);


ALTER TYPE "public"."person_gender" OWNER TO "postgres";


CREATE TYPE "public"."player_profile_completeness_status" AS ENUM (
    'INCOMPLETE',
    'BASIC_COMPLETE',
    'ENRICHED'
);


ALTER TYPE "public"."player_profile_completeness_status" OWNER TO "postgres";


CREATE TYPE "public"."profile_visibility" AS ENUM (
    'PUBLIC',
    'FOLLOWERS',
    'TEAM_MEMBERS'
);


ALTER TYPE "public"."profile_visibility" OWNER TO "postgres";


CREATE TYPE "public"."save_difficulty" AS ENUM (
    'EASY',
    'MEDIUM',
    'HARD',
    'MIRACLE'
);


ALTER TYPE "public"."save_difficulty" OWNER TO "postgres";


CREATE TYPE "public"."scheduled_match_age_category" AS ENUM (
    'YOUTH',
    'U17',
    'U20',
    'OPEN',
    'O35',
    'O40',
    'O50',
    'O55'
);


ALTER TYPE "public"."scheduled_match_age_category" OWNER TO "postgres";


CREATE TYPE "public"."scheduled_match_opponent_type" AS ENUM (
    'APP_TEAM',
    'LOCAL_OPPONENT'
);


ALTER TYPE "public"."scheduled_match_opponent_type" OWNER TO "postgres";


CREATE TYPE "public"."scheduled_match_origin_type" AS ENUM (
    'PLANNED',
    'DERIVED_FROM_MATCH'
);


ALTER TYPE "public"."scheduled_match_origin_type" OWNER TO "postgres";


CREATE TYPE "public"."scheduled_match_status" AS ENUM (
    'PLANNED',
    'CONFIRMED_INTERNAL',
    'RELEASED_TO_TEAM',
    'CANCELLED'
);


ALTER TYPE "public"."scheduled_match_status" OWNER TO "postgres";


CREATE TYPE "public"."scheduled_match_type" AS ENUM (
    'FRIENDLY',
    'FESTIVAL',
    'LEAGUE',
    'TOURNAMENT'
);


ALTER TYPE "public"."scheduled_match_type" OWNER TO "postgres";


CREATE TYPE "public"."shot_outcome" AS ENUM (
    'GOAL',
    'SAVED',
    'OFF_TARGET',
    'BLOCKED'
);


ALTER TYPE "public"."shot_outcome" OWNER TO "postgres";


CREATE TYPE "public"."social_connection_status" AS ENUM (
    'PENDING',
    'CONNECTED',
    'EXPIRED',
    'REVOKED',
    'ERROR'
);


ALTER TYPE "public"."social_connection_status" OWNER TO "postgres";


CREATE TYPE "public"."social_platform" AS ENUM (
    'YOUTUBE',
    'INSTAGRAM',
    'TIKTOK'
);


ALTER TYPE "public"."social_platform" OWNER TO "postgres";


CREATE TYPE "public"."social_secret_kind" AS ENUM (
    'ACCESS_TOKEN',
    'REFRESH_TOKEN'
);


ALTER TYPE "public"."social_secret_kind" OWNER TO "postgres";


CREATE TYPE "public"."sport_modality" AS ENUM (
    'FUTSAL',
    'SOCIETY',
    'FIELD'
);


ALTER TYPE "public"."sport_modality" OWNER TO "postgres";


CREATE TYPE "public"."staff_role" AS ENUM (
    'HEAD_COACH'
);


ALTER TYPE "public"."staff_role" OWNER TO "postgres";


CREATE TYPE "public"."start_path_choice" AS ENUM (
    'CREATE_TEAM',
    'JOIN_TEAM',
    'EXPLORE'
);


ALTER TYPE "public"."start_path_choice" OWNER TO "postgres";


CREATE TYPE "public"."team_color_source" AS ENUM (
    'FIRST_COLOR',
    'SECOND_COLOR',
    'THIRD_COLOR'
);


ALTER TYPE "public"."team_color_source" OWNER TO "postgres";


CREATE TYPE "public"."team_join_request_status" AS ENUM (
    'PENDING',
    'APPROVED',
    'REJECTED',
    'CANCELLED'
);


ALTER TYPE "public"."team_join_request_status" OWNER TO "postgres";


CREATE TYPE "public"."team_membership_status" AS ENUM (
    'ACTIVE',
    'INACTIVE',
    'REMOVED'
);


ALTER TYPE "public"."team_membership_status" OWNER TO "postgres";


CREATE TYPE "public"."team_player_status" AS ENUM (
    'ACTIVE',
    'INACTIVE',
    'LEFT',
    'REMOVED'
);


ALTER TYPE "public"."team_player_status" OWNER TO "postgres";


CREATE TYPE "public"."team_presidency_election_status" AS ENUM (
    'PENDING',
    'APPROVED',
    'REJECTED',
    'CANCELLED',
    'EXPIRED'
);


ALTER TYPE "public"."team_presidency_election_status" OWNER TO "postgres";


CREATE TYPE "public"."team_presidency_election_vote" AS ENUM (
    'ACCEPTED',
    'REJECTED'
);


ALTER TYPE "public"."team_presidency_election_vote" OWNER TO "postgres";


CREATE TYPE "public"."team_role" AS ENUM (
    'DIRECTOR',
    'PRESIDENT',
    'COMMITTEE'
);


ALTER TYPE "public"."team_role" OWNER TO "postgres";


CREATE TYPE "public"."team_squad_age_category" AS ENUM (
    'SUB_07',
    'SUB_09',
    'SUB_10',
    'SUB_11',
    'SUB_12',
    'SUB_13',
    'SUB_15',
    'SUB_17',
    'SUB_20',
    'ADULT',
    'OPEN'
);


ALTER TYPE "public"."team_squad_age_category" OWNER TO "postgres";


CREATE TYPE "public"."team_squad_gender_category" AS ENUM (
    'MALE',
    'FEMALE',
    'MIXED',
    'NOT_APPLICABLE'
);


ALTER TYPE "public"."team_squad_gender_category" OWNER TO "postgres";


CREATE TYPE "public"."team_squad_player_status" AS ENUM (
    'ACTIVE',
    'INACTIVE',
    'LEFT',
    'REMOVED'
);


ALTER TYPE "public"."team_squad_player_status" OWNER TO "postgres";


CREATE TYPE "public"."team_squad_staff_assignment_status" AS ENUM (
    'ACTIVE',
    'INACTIVE',
    'LEFT',
    'REMOVED'
);


ALTER TYPE "public"."team_squad_staff_assignment_status" OWNER TO "postgres";


CREATE TYPE "public"."team_squad_staff_function" AS ENUM (
    'HEAD_COACH',
    'ASSISTANT_COACH',
    'PHYSICAL_TRAINER',
    'GOALKEEPER_COACH',
    'ANALYST',
    'MEDICAL',
    'OTHER'
);


ALTER TYPE "public"."team_squad_staff_function" OWNER TO "postgres";


CREATE TYPE "public"."team_squad_status" AS ENUM (
    'ACTIVE',
    'INACTIVE',
    'ARCHIVED'
);


ALTER TYPE "public"."team_squad_status" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."apply_match_operation_command"("p_match_id" "uuid", "p_command" "text", "p_payload" "jsonb" DEFAULT '{}'::"jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  match_row public.matches%rowtype;
  next_operation_phase public.match_operation_phase;
  next_status public.match_status;
  event_type_value public.match_event_type;
  period_phase_value public.match_period_phase;
  clock_second_value integer;
  event_order_value integer;
  metadata_value jsonb;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  select *
    into match_row
  from public.matches
  where id = p_match_id
  for update;

  if not found then
    raise exception 'MATCH_NOT_FOUND'
      using errcode = '23503';
  end if;

  if not public.is_team_manager(match_row.team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED'
      using errcode = '42501';
  end if;

  clock_second_value := greatest(0, coalesce(nullif(p_payload ->> 'clock_second', '')::integer, 0));
  metadata_value := coalesce(p_payload -> 'metadata', '{}'::jsonb)
    || jsonb_build_object('command', p_command);

  case p_command
    when 'START_FIRST_HALF' then
      if match_row.operation_phase <> 'READY_TO_START' then
        raise exception 'INVALID_MATCH_OPERATION_TRANSITION'
          using errcode = '22023';
      end if;

      next_operation_phase := 'FIRST_HALF_LIVE';
      next_status := 'IN_PROGRESS';
      event_type_value := 'PERIOD_START';
      period_phase_value := 'FIRST_HALF';
      clock_second_value := 0;

    when 'TECHNICAL_TIMEOUT' then
      if match_row.operation_phase = 'FIRST_HALF_LIVE' then
        next_operation_phase := 'FIRST_HALF_PAUSED';
        period_phase_value := 'FIRST_HALF';
      elsif match_row.operation_phase = 'SECOND_HALF_LIVE' then
        next_operation_phase := 'SECOND_HALF_PAUSED';
        period_phase_value := 'SECOND_HALF';
      else
        raise exception 'INVALID_MATCH_OPERATION_TRANSITION'
          using errcode = '22023';
      end if;

      next_status := 'IN_PROGRESS';
      event_type_value := 'CLOCK_PAUSE';
      metadata_value := metadata_value || jsonb_build_object('pause_type', 'TECHNICAL_TIMEOUT');

    when 'PAUSE' then
      if match_row.operation_phase = 'FIRST_HALF_LIVE' then
        next_operation_phase := 'FIRST_HALF_PAUSED';
        period_phase_value := 'FIRST_HALF';
      elsif match_row.operation_phase = 'SECOND_HALF_LIVE' then
        next_operation_phase := 'SECOND_HALF_PAUSED';
        period_phase_value := 'SECOND_HALF';
      else
        raise exception 'INVALID_MATCH_OPERATION_TRANSITION'
          using errcode = '22023';
      end if;

      next_status := 'IN_PROGRESS';
      event_type_value := 'CLOCK_PAUSE';
      metadata_value := metadata_value || jsonb_build_object('pause_type', 'GENERIC_PAUSE');

    when 'RESUME' then
      if match_row.operation_phase = 'FIRST_HALF_PAUSED' then
        next_operation_phase := 'FIRST_HALF_LIVE';
        period_phase_value := 'FIRST_HALF';
      elsif match_row.operation_phase = 'SECOND_HALF_PAUSED' then
        next_operation_phase := 'SECOND_HALF_LIVE';
        period_phase_value := 'SECOND_HALF';
      else
        raise exception 'INVALID_MATCH_OPERATION_TRANSITION'
          using errcode = '22023';
      end if;

      next_status := 'IN_PROGRESS';
      event_type_value := 'CLOCK_RESUME';

    when 'FINISH_FIRST_HALF' then
      if match_row.operation_phase not in ('FIRST_HALF_LIVE', 'FIRST_HALF_PAUSED') then
        raise exception 'INVALID_MATCH_OPERATION_TRANSITION'
          using errcode = '22023';
      end if;

      next_operation_phase := 'HALFTIME';
      next_status := 'IN_PROGRESS';
      event_type_value := 'PERIOD_END';
      period_phase_value := 'FIRST_HALF';

    when 'START_SECOND_HALF' then
      if match_row.operation_phase <> 'HALFTIME' then
        raise exception 'INVALID_MATCH_OPERATION_TRANSITION'
          using errcode = '22023';
      end if;

      next_operation_phase := 'SECOND_HALF_LIVE';
      next_status := 'IN_PROGRESS';
      event_type_value := 'PERIOD_START';
      period_phase_value := 'SECOND_HALF';
      clock_second_value := 0;

    when 'FINISH_MATCH' then
      if match_row.operation_phase not in ('FIRST_HALF_LIVE', 'FIRST_HALF_PAUSED', 'HALFTIME', 'SECOND_HALF_LIVE', 'SECOND_HALF_PAUSED') then
        raise exception 'INVALID_MATCH_OPERATION_TRANSITION'
          using errcode = '22023';
      end if;

      next_operation_phase := 'COMPLETED';
      next_status := 'COMPLETED';
      event_type_value := 'MATCH_END';
      period_phase_value := 'POST_MATCH';

    else
      raise exception 'UNKNOWN_MATCH_OPERATION_COMMAND'
        using errcode = '22023';
  end case;

  select coalesce(max(me.event_order), 0) + 1
    into event_order_value
  from public.match_events me
  where me.match_id = p_match_id;

  insert into public.match_events (
    match_id,
    period_phase,
    event_type,
    occurred_at,
    clock_second,
    event_order,
    participant_side,
    time_confidence,
    completion_stage,
    is_quick_mode,
    metadata,
    created_by_user_id
  )
  values (
    p_match_id,
    period_phase_value,
    event_type_value,
    now(),
    clock_second_value,
    event_order_value,
    'HOME',
    'HIGH',
    'MINIMAL',
    true,
    metadata_value,
    auth.uid()
  );

  update public.matches
  set
    status = next_status,
    operation_phase = next_operation_phase,
    started_at = case
      when p_command = 'START_FIRST_HALF' and started_at is null then now()
      else started_at
    end,
    ended_at = case
      when p_command = 'FINISH_MATCH' then now()
      else ended_at
    end
  where id = p_match_id
  returning * into match_row;

  return jsonb_build_object(
    'match', jsonb_build_object(
      'id', match_row.id,
      'status', match_row.status,
      'operation_phase', match_row.operation_phase,
      'home_score', match_row.home_score,
      'opponent_score', match_row.opponent_score,
      'started_at', match_row.started_at,
      'ended_at', match_row.ended_at
    )
  );
end;
$$;


ALTER FUNCTION "public"."apply_match_operation_command"("p_match_id" "uuid", "p_command" "text", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."apply_person_claim_match_history_merge"("p_merge_id" "uuid", "p_source_person_id" "uuid", "p_target_person_id" "uuid", "p_source_player_id" "uuid", "p_target_player_id" "uuid", "p_source_team_member_id" "uuid", "p_target_team_member_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare
  match_player_record record;
  position_record record;
  row_record record;
  moved_match_players integer := 0;
  merged_match_players integer := 0;
  moved_count integer := 0;
  removed_at_exists boolean := false;
begin
  if p_source_team_member_id is not null and p_target_team_member_id is not null then
    if public.person_claim_table_exists('match_attendance_responses')
      and public.person_claim_column_exists('match_attendance_responses', 'team_member_id')
      and public.person_claim_column_exists('match_attendance_responses', 'scheduled_match_id')
      and public.person_claim_column_exists('match_attendance_responses', 'team_id')
    then
      for row_record in execute
        'select source_att.id
         from public.match_attendance_responses source_att
         where source_att.team_member_id = $1
           and not exists (
             select 1
             from public.match_attendance_responses target_att
             where target_att.scheduled_match_id = source_att.scheduled_match_id
               and target_att.team_id = source_att.team_id
               and target_att.team_member_id = $2
           )'
      using p_source_team_member_id, p_target_team_member_id
      loop
        perform public.record_person_claim_merge_item(
          p_merge_id,
          'UPDATE',
          'match_attendance_responses',
          row_record.id,
          'team_member_id',
          to_jsonb(p_source_team_member_id),
          to_jsonb(p_target_team_member_id)
        );
        moved_count := moved_count + 1;
      end loop;

      execute
        'update public.match_attendance_responses source_att
         set team_member_id = $2
         where source_att.team_member_id = $1
           and not exists (
             select 1
             from public.match_attendance_responses target_att
             where target_att.scheduled_match_id = source_att.scheduled_match_id
               and target_att.team_id = source_att.team_id
               and target_att.team_member_id = $2
           )'
      using p_source_team_member_id, p_target_team_member_id;
    end if;
  end if;

  if p_source_person_id is not null and p_target_person_id is not null then
    if public.person_claim_table_exists('match_staff')
      and public.person_claim_column_exists('match_staff', 'person_id')
      and public.person_claim_column_exists('match_staff', 'match_id')
      and public.person_claim_column_exists('match_staff', 'team_id')
      and public.person_claim_column_exists('match_staff', 'staff_role')
    then
      for row_record in execute
        'select source_staff.id
         from public.match_staff source_staff
         where source_staff.person_id = $1
           and not exists (
             select 1
             from public.match_staff target_staff
             where target_staff.match_id = source_staff.match_id
               and target_staff.team_id = source_staff.team_id
               and target_staff.staff_role = source_staff.staff_role
               and target_staff.person_id = $2
           )'
      using p_source_person_id, p_target_person_id
      loop
        perform public.record_person_claim_merge_item(
          p_merge_id,
          'UPDATE',
          'match_staff',
          row_record.id,
          'person_id',
          to_jsonb(p_source_person_id),
          to_jsonb(p_target_person_id)
        );
        moved_count := moved_count + 1;
      end loop;

      execute
        'update public.match_staff source_staff
         set person_id = $2
         where source_staff.person_id = $1
           and not exists (
             select 1
             from public.match_staff target_staff
             where target_staff.match_id = source_staff.match_id
               and target_staff.team_id = source_staff.team_id
               and target_staff.staff_role = source_staff.staff_role
               and target_staff.person_id = $2
           )'
      using p_source_person_id, p_target_person_id;
    end if;
  end if;

  if p_source_player_id is not null and p_target_player_id is not null then
    if public.person_claim_table_exists('match_players')
      and public.person_claim_column_exists('match_players', 'player_id')
      and public.person_claim_column_exists('match_players', 'match_id')
      and public.person_claim_column_exists('match_players', 'team_id')
    then
      removed_at_exists := public.person_claim_column_exists('match_players', 'removed_at');

      for match_player_record in execute
        case
          when removed_at_exists then
            'select source_mp.id as source_match_player_id, target_mp.id as target_match_player_id
             from public.match_players source_mp
             join public.match_players target_mp
               on target_mp.match_id = source_mp.match_id
              and target_mp.team_id = source_mp.team_id
              and target_mp.player_id = $2
              and target_mp.removed_at is null
             where source_mp.player_id = $1
               and source_mp.removed_at is null'
          else
            'select source_mp.id as source_match_player_id, target_mp.id as target_match_player_id
             from public.match_players source_mp
             join public.match_players target_mp
               on target_mp.match_id = source_mp.match_id
              and target_mp.team_id = source_mp.team_id
              and target_mp.player_id = $2
             where source_mp.player_id = $1'
        end
      using p_source_player_id, p_target_player_id
      loop
        if public.person_claim_table_exists('match_players_positions')
          and public.person_claim_column_exists('match_players_positions', 'match_player_id')
          and public.person_claim_column_exists('match_players_positions', 'modality_position_id')
        then
          for position_record in execute
            'select source_pos.id, source_pos.modality_position_id
             from public.match_players_positions source_pos
             where source_pos.match_player_id = $1
               and exists (
                 select 1
                 from public.match_players_positions target_pos
                 where target_pos.match_player_id = $2
                   and target_pos.modality_position_id = source_pos.modality_position_id
               )'
          using match_player_record.source_match_player_id, match_player_record.target_match_player_id
          loop
            perform public.record_person_claim_merge_item(
              p_merge_id,
              'DELETE',
              'match_players_positions',
              position_record.id,
              null,
              jsonb_build_object(
                'match_player_id', match_player_record.source_match_player_id,
                'modality_position_id', position_record.modality_position_id
              ),
              null
            );
          end loop;

          execute
            'delete from public.match_players_positions source_pos
             where source_pos.match_player_id = $1
               and exists (
                 select 1
                 from public.match_players_positions target_pos
                 where target_pos.match_player_id = $2
                   and target_pos.modality_position_id = source_pos.modality_position_id
               )'
          using match_player_record.source_match_player_id, match_player_record.target_match_player_id;

          moved_count := moved_count + public.person_claim_repoint_uuid_column(
            p_merge_id,
            'match_players_positions',
            'match_player_id',
            match_player_record.source_match_player_id,
            match_player_record.target_match_player_id
          );
        end if;

        moved_count := moved_count + public.person_claim_repoint_uuid_column(
          p_merge_id,
          'match_events',
          'primary_match_player_id',
          match_player_record.source_match_player_id,
          match_player_record.target_match_player_id
        );
        moved_count := moved_count + public.person_claim_repoint_uuid_column(
          p_merge_id,
          'match_events',
          'secondary_match_player_id',
          match_player_record.source_match_player_id,
          match_player_record.target_match_player_id
        );
        moved_count := moved_count + public.person_claim_repoint_uuid_column(
          p_merge_id,
          'match_events',
          'marking_failure_match_player_id',
          match_player_record.source_match_player_id,
          match_player_record.target_match_player_id
        );
        moved_count := moved_count + public.person_claim_repoint_uuid_column(
          p_merge_id,
          'match_goals',
          'match_player_id',
          match_player_record.source_match_player_id,
          match_player_record.target_match_player_id
        );
        moved_count := moved_count + public.person_claim_repoint_uuid_column(
          p_merge_id,
          'match_ratings',
          'target_match_player_id',
          match_player_record.source_match_player_id,
          match_player_record.target_match_player_id
        );
        moved_count := moved_count + public.person_claim_repoint_uuid_column(
          p_merge_id,
          'match_substitutions',
          'player_in_match_player_id',
          match_player_record.source_match_player_id,
          match_player_record.target_match_player_id
        );
        moved_count := moved_count + public.person_claim_repoint_uuid_column(
          p_merge_id,
          'match_substitutions',
          'player_out_match_player_id',
          match_player_record.source_match_player_id,
          match_player_record.target_match_player_id
        );

        if removed_at_exists then
          perform public.record_person_claim_merge_item(
            p_merge_id,
            'DEACTIVATE',
            'match_players',
            match_player_record.source_match_player_id,
            'removed_at',
            null,
            to_jsonb(now())
          );

          execute
            'update public.match_players
             set removed_at = now(),
                 removal_reason = coalesce(removal_reason, $2)
             where id = $1
               and removed_at is null'
          using match_player_record.source_match_player_id, 'Consolidado por reivindicacao de historico';
        end if;

        merged_match_players := merged_match_players + 1;
      end loop;

      for row_record in execute
        case
          when removed_at_exists then
            'select source_mp.id
             from public.match_players source_mp
             where source_mp.player_id = $1
               and source_mp.removed_at is null
               and not exists (
                 select 1
                 from public.match_players target_mp
                 where target_mp.match_id = source_mp.match_id
                   and target_mp.team_id = source_mp.team_id
                   and target_mp.player_id = $2
                   and target_mp.removed_at is null
               )'
          else
            'select source_mp.id
             from public.match_players source_mp
             where source_mp.player_id = $1
               and not exists (
                 select 1
                 from public.match_players target_mp
                 where target_mp.match_id = source_mp.match_id
                   and target_mp.team_id = source_mp.team_id
                   and target_mp.player_id = $2
               )'
        end
      using p_source_player_id, p_target_player_id
      loop
        perform public.record_person_claim_merge_item(
          p_merge_id,
          'UPDATE',
          'match_players',
          row_record.id,
          'player_id',
          to_jsonb(p_source_player_id),
          to_jsonb(p_target_player_id)
        );
        moved_match_players := moved_match_players + 1;
      end loop;

      execute
        case
          when removed_at_exists then
            'update public.match_players source_mp
             set player_id = $2
             where source_mp.player_id = $1
               and source_mp.removed_at is null
               and not exists (
                 select 1
                 from public.match_players target_mp
                 where target_mp.match_id = source_mp.match_id
                   and target_mp.team_id = source_mp.team_id
                   and target_mp.player_id = $2
                   and target_mp.removed_at is null
               )'
          else
            'update public.match_players source_mp
             set player_id = $2
             where source_mp.player_id = $1
               and not exists (
                 select 1
                 from public.match_players target_mp
                 where target_mp.match_id = source_mp.match_id
                   and target_mp.team_id = source_mp.team_id
                   and target_mp.player_id = $2
               )'
        end
      using p_source_player_id, p_target_player_id;
    end if;

    moved_count := moved_count + public.person_claim_repoint_uuid_column(
      p_merge_id,
      'match_goals',
      'player_id',
      p_source_player_id,
      p_target_player_id
    );
    moved_count := moved_count + public.person_claim_repoint_uuid_column(
      p_merge_id,
      'match_goals',
      'assist_player_id',
      p_source_player_id,
      p_target_player_id
    );
    moved_count := moved_count + public.person_claim_repoint_uuid_column(
      p_merge_id,
      'match_ratings',
      'target_player_id',
      p_source_player_id,
      p_target_player_id
    );
  end if;

  return jsonb_build_object(
    'moved_count', moved_count,
    'moved_match_players', moved_match_players,
    'merged_match_players', merged_match_players
  );
end;
$_$;


ALTER FUNCTION "public"."apply_person_claim_match_history_merge"("p_merge_id" "uuid", "p_source_person_id" "uuid", "p_target_person_id" "uuid", "p_source_player_id" "uuid", "p_target_player_id" "uuid", "p_source_team_member_id" "uuid", "p_target_team_member_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."apply_person_claim_match_history_merge_from_row"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  if new.status = 'APPLIED' then
    perform public.apply_person_claim_match_history_merge(
      new.id,
      new.source_person_id,
      new.target_person_id,
      new.source_player_id,
      new.target_player_id,
      new.source_team_member_id,
      new.target_team_member_id
    );
  end if;

  return new;
end;
$$;


ALTER FUNCTION "public"."apply_person_claim_match_history_merge_from_row"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."approve_person_claim_request"("p_claim_request_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  claim_request public.person_claim_requests%rowtype;
  source_person public.persons%rowtype;
  target_person public.persons%rowtype;
  source_member public.team_members%rowtype;
  target_member public.team_members%rowtype;
  source_player public.players%rowtype;
  target_player public.players%rowtype;
  source_team_player public.team_players%rowtype;
  target_team_player public.team_players%rowtype;
  merge_row public.person_claim_merges%rowtype;
  team_row public.teams%rowtype;
  source_snapshot jsonb;
  requester_snapshot jsonb;
  row_record record;
  target_assignment_id uuid;
  active_source_count integer;
  moved_count integer := 0;
  deactivated_count integer := 0;
  inserted_count integer := 0;
  created_target_member boolean := false;
  created_target_player boolean := false;
  created_target_team_player boolean := false;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select * into claim_request
  from public.person_claim_requests
  where id = p_claim_request_id
  for update;

  if claim_request.id is null then
    raise exception 'PERSON_CLAIM_REQUEST_NOT_FOUND';
  end if;

  if not exists (
    select 1
    from public.person_claim_request_notifications pcrn
    where pcrn.claim_request_id = claim_request.id
      and pcrn.recipient_user_id = auth.uid()
  ) then
    raise exception 'PERSON_CLAIM_APPROVER_REQUIRED';
  end if;

  if claim_request.status <> 'PENDING' then
    return jsonb_build_object(
      'claim_request', jsonb_build_object(
        'id', claim_request.id,
        'status', claim_request.status,
        'resolved_at', claim_request.resolved_at,
        'resolved_by_user_id', claim_request.resolved_by_user_id
      ),
      'read_only', true
    );
  end if;

  select * into source_person
  from public.persons
  where id = claim_request.source_person_id
  for update;

  select * into target_person
  from public.persons
  where id = claim_request.requester_person_id
  for update;

  select * into source_member
  from public.team_members
  where id = claim_request.source_team_member_id
  for update;

  select * into team_row
  from public.teams
  where id = claim_request.team_id;

  if source_person.id is null or source_person.merge_status <> 'ACTIVE' then
    raise exception 'SOURCE_PERSON_NOT_AVAILABLE';
  end if;

  if target_person.id is null or target_person.merge_status <> 'ACTIVE' then
    raise exception 'TARGET_PERSON_NOT_AVAILABLE';
  end if;

  if source_member.id is null
    or source_member.membership_status <> 'ACTIVE'
    or source_member.merge_status <> 'ACTIVE'
  then
    raise exception 'SOURCE_TEAM_MEMBER_NOT_AVAILABLE';
  end if;

  if source_member.person_id <> source_person.id or source_member.team_id <> claim_request.team_id then
    raise exception 'SOURCE_CONTEXT_MISMATCH';
  end if;

  select * into target_member
  from public.team_members
  where team_id = claim_request.team_id
    and person_id = claim_request.requester_person_id
    and membership_status = 'ACTIVE'
  order by created_at
  limit 1
  for update;

  if target_member.id is null then
    insert into public.team_members (
      team_id,
      person_id,
      membership_status,
      joined_at,
      created_by_user_id,
      notes
    )
    values (
      claim_request.team_id,
      claim_request.requester_person_id,
      'ACTIVE',
      now(),
      auth.uid(),
      'Criado pela aprovacao de reivindicacao de historico.'
    )
    returning * into target_member;

    created_target_member := true;
    inserted_count := inserted_count + 1;
  end if;

  if claim_request.source_player_id is not null then
    select * into source_player
    from public.players
    where id = claim_request.source_player_id
    for update;

    if source_player.id is null or source_player.merge_status <> 'ACTIVE' then
      raise exception 'SOURCE_PLAYER_NOT_AVAILABLE';
    end if;

    if target_person.gender is null and source_person.gender in ('MALE', 'FEMALE') then
      update public.persons
      set gender = source_person.gender,
          updated_at = now()
      where id = target_person.id
      returning * into target_person;
    end if;

    if target_person.gender not in ('MALE', 'FEMALE') then
      raise exception 'TARGET_PERSON_PLAYER_GENDER_REQUIRED';
    end if;

    select * into target_player
    from public.players
    where person_id = claim_request.requester_person_id
    order by created_at
    limit 1
    for update;

    if target_player.id is null then
      insert into public.players (
        person_id,
        dominant_foot,
        birth_date,
        height_cm,
        weight_kg,
        profile_completeness_status
      )
      values (
        claim_request.requester_person_id,
        source_player.dominant_foot,
        source_player.birth_date,
        source_player.height_cm,
        source_player.weight_kg,
        source_player.profile_completeness_status
      )
      returning * into target_player;

      created_target_player := true;
      inserted_count := inserted_count + 1;
    end if;

    select * into source_team_player
    from public.team_players
    where id = claim_request.source_team_player_id
    for update;

    if source_team_player.id is null then
      select * into source_team_player
      from public.team_players
      where team_member_id = source_member.id
        and player_id = source_player.id
        and status = 'ACTIVE'
      order by created_at
      limit 1
      for update;
    end if;

    if source_team_player.id is null or source_team_player.status <> 'ACTIVE' then
      raise exception 'SOURCE_TEAM_PLAYER_NOT_AVAILABLE';
    end if;

    if exists (
      select 1
      from public.team_squad_players tsp
      join public.team_squads ts on ts.id = tsp.team_squad_id
      where tsp.team_player_id = source_team_player.id
        and tsp.status = 'ACTIVE'
        and ts.gender_category::text <> target_person.gender::text
    ) then
      raise exception 'TARGET_PERSON_GENDER_INCOMPATIBLE_WITH_SOURCE_SQUADS';
    end if;

    select * into target_team_player
    from public.team_players
    where team_member_id = target_member.id
      and status = 'ACTIVE'
    order by created_at
    limit 1
    for update;

    if target_team_player.id is not null and target_team_player.player_id <> target_player.id then
      raise exception 'TARGET_TEAM_PLAYER_CONFLICT';
    end if;

    if target_team_player.id is null then
      insert into public.team_players (
        team_member_id,
        player_id,
        status,
        joined_at
      )
      values (
        target_member.id,
        target_player.id,
        'ACTIVE',
        coalesce(source_team_player.joined_at, now())
      )
      returning * into target_team_player;

      created_target_team_player := true;
      inserted_count := inserted_count + 1;
    end if;
  end if;

  insert into public.person_claim_merges (
    claim_request_id,
    team_id,
    source_person_id,
    target_person_id,
    source_player_id,
    target_player_id,
    source_team_member_id,
    target_team_member_id,
    requested_by_user_id,
    approved_by_user_id
  )
  values (
    claim_request.id,
    claim_request.team_id,
    claim_request.source_person_id,
    claim_request.requester_person_id,
    claim_request.source_player_id,
    target_player.id,
    source_member.id,
    target_member.id,
    claim_request.requester_user_id,
    auth.uid()
  )
  returning * into merge_row;

  perform public.record_person_claim_merge_item(
    merge_row.id,
    'INSERT',
    'person_claim_merges',
    merge_row.id,
    null,
    null,
    to_jsonb(merge_row)
  );

  if target_person.gender = source_person.gender and claim_request.source_player_id is not null then
    perform public.record_person_claim_merge_item(
      merge_row.id,
      'UPDATE',
      'persons',
      target_person.id,
      'gender',
      'null'::jsonb,
      to_jsonb(target_person.gender)
    );
  end if;

  if created_target_member then
    perform public.record_person_claim_merge_item(
      merge_row.id,
      'INSERT',
      'team_members',
      target_member.id,
      null,
      null,
      to_jsonb(target_member)
    );
  end if;

  if created_target_player then
    perform public.record_person_claim_merge_item(
      merge_row.id,
      'INSERT',
      'players',
      target_player.id,
      null,
      null,
      to_jsonb(target_player)
    );
  end if;

  if created_target_team_player then
    perform public.record_person_claim_merge_item(
      merge_row.id,
      'INSERT',
      'team_players',
      target_team_player.id,
      null,
      null,
      to_jsonb(target_team_player)
    );
  end if;

  if claim_request.source_player_id is not null then
    for row_record in
      select *
      from public.player_modalities
      where player_id = source_player.id
    loop
      if not exists (
        select 1
        from public.player_modalities pm
        where pm.player_id = target_player.id
          and pm.modality = row_record.modality
      ) then
        insert into public.player_modalities (player_id, modality, created_at)
        values (target_player.id, row_record.modality, row_record.created_at);

        inserted_count := inserted_count + 1;
        perform public.record_person_claim_merge_item(
          merge_row.id,
          'INSERT',
          'player_modalities',
          null,
          null,
          null,
          jsonb_build_object('player_id', target_player.id, 'modality', row_record.modality),
          jsonb_build_object('player_id', target_player.id, 'modality', row_record.modality)
        );
      end if;
    end loop;

    for row_record in
      select *
      from public.player_positions
      where player_id = source_player.id
    loop
      if not exists (
        select 1
        from public.player_positions pp
        where pp.player_id = target_player.id
          and pp.modality_position_id = row_record.modality_position_id
      ) then
        insert into public.player_positions (player_id, modality_position_id, created_at)
        values (target_player.id, row_record.modality_position_id, row_record.created_at);

        inserted_count := inserted_count + 1;
        perform public.record_person_claim_merge_item(
          merge_row.id,
          'INSERT',
          'player_positions',
          null,
          null,
          null,
          jsonb_build_object('player_id', target_player.id, 'modality_position_id', row_record.modality_position_id),
          jsonb_build_object('player_id', target_player.id, 'modality_position_id', row_record.modality_position_id)
        );
      end if;
    end loop;

    for row_record in
      select *
      from public.team_squad_players
      where team_player_id = source_team_player.id
        and status = 'ACTIVE'
      order by created_at
      for update
    loop
      if exists (
        select 1
        from public.team_squad_players tsp
        where tsp.team_squad_id = row_record.team_squad_id
          and tsp.team_player_id = target_team_player.id
          and tsp.status = 'ACTIVE'
      ) then
        update public.team_squad_players
        set status = 'INACTIVE',
            left_at = coalesce(left_at, now()),
            updated_at = now()
        where id = row_record.id;

        deactivated_count := deactivated_count + 1;
        perform public.record_person_claim_merge_item(
          merge_row.id,
          'DEACTIVATE',
          'team_squad_players',
          row_record.id,
          'status',
          to_jsonb(row_record),
          jsonb_build_object('status', 'INACTIVE', 'left_at', now())
        );
      else
        update public.team_squad_players
        set team_player_id = target_team_player.id,
            updated_at = now()
        where id = row_record.id;

        moved_count := moved_count + 1;
        perform public.record_person_claim_merge_item(
          merge_row.id,
          'UPDATE',
          'team_squad_players',
          row_record.id,
          'team_player_id',
          to_jsonb(row_record.team_player_id),
          to_jsonb(target_team_player.id)
        );
      end if;
    end loop;

    for row_record in
      select *
      from public.team_squad_player_frame_assignments
      where team_player_id = source_team_player.id
        and status = 'ACTIVE'
      order by created_at
      for update
    loop
      select id into target_assignment_id
      from public.team_squad_player_frame_assignments tspfa
      where tspfa.team_squad_id = row_record.team_squad_id
        and tspfa.team_player_id = target_team_player.id
        and tspfa.frame_type = row_record.frame_type
        and tspfa.status = 'ACTIVE'
      limit 1;

      if target_assignment_id is not null then
        insert into public.team_squad_player_frame_positions (
          team_squad_player_frame_assignment_id,
          modality_position_id
        )
        select target_assignment_id, tspp.modality_position_id
        from public.team_squad_player_frame_positions tspp
        where tspp.team_squad_player_frame_assignment_id = row_record.id
          and not exists (
            select 1
            from public.team_squad_player_frame_positions existing
            where existing.team_squad_player_frame_assignment_id = target_assignment_id
              and existing.modality_position_id = tspp.modality_position_id
          );

        update public.team_squad_player_frame_assignments
        set status = 'INACTIVE',
            left_at = coalesce(left_at, now()),
            updated_at = now()
        where id = row_record.id;

        deactivated_count := deactivated_count + 1;
        perform public.record_person_claim_merge_item(
          merge_row.id,
          'DEACTIVATE',
          'team_squad_player_frame_assignments',
          row_record.id,
          'status',
          to_jsonb(row_record),
          jsonb_build_object('status', 'INACTIVE', 'left_at', now(), 'merged_into_assignment_id', target_assignment_id)
        );
      else
        update public.team_squad_player_frame_assignments
        set team_player_id = target_team_player.id,
            default_jersey_number = case
              when default_jersey_number is not null
                and exists (
                  select 1
                  from public.team_squad_player_frame_assignments conflict_row
                  where conflict_row.team_squad_id = row_record.team_squad_id
                    and conflict_row.frame_type = row_record.frame_type
                    and conflict_row.default_jersey_number = row_record.default_jersey_number
                    and conflict_row.status = 'ACTIVE'
                    and conflict_row.id <> row_record.id
                )
              then null
              else default_jersey_number
            end,
            updated_at = now()
        where id = row_record.id;

        moved_count := moved_count + 1;
        perform public.record_person_claim_merge_item(
          merge_row.id,
          'UPDATE',
          'team_squad_player_frame_assignments',
          row_record.id,
          'team_player_id',
          to_jsonb(row_record.team_player_id),
          to_jsonb(target_team_player.id)
        );
      end if;
    end loop;

    update public.team_players
    set status = 'INACTIVE',
        left_at = coalesce(left_at, now())
    where id = source_team_player.id
      and status = 'ACTIVE';

    deactivated_count := deactivated_count + 1;
    perform public.record_person_claim_merge_item(
      merge_row.id,
      'DEACTIVATE',
      'team_players',
      source_team_player.id,
      'status',
      to_jsonb(source_team_player),
      jsonb_build_object('status', 'INACTIVE', 'left_at', now())
    );

    update public.players
    set merge_status = 'MERGED',
        merged_into_player_id = target_player.id,
        merged_at = now(),
        updated_at = now()
    where id = source_player.id;

    deactivated_count := deactivated_count + 1;
    perform public.record_person_claim_merge_item(
      merge_row.id,
      'DEACTIVATE',
      'players',
      source_player.id,
      'merge_status',
      to_jsonb(source_player),
      jsonb_build_object('merge_status', 'MERGED', 'merged_into_player_id', target_player.id, 'merged_at', now())
    );
  end if;

  for row_record in
    select *
    from public.team_squad_staff_assignments
    where team_member_id = source_member.id
      and status = 'ACTIVE'
    order by created_at
    for update
  loop
    if exists (
      select 1
      from public.team_squad_staff_assignments tssa
      where tssa.team_squad_id = row_record.team_squad_id
        and tssa.team_member_id = target_member.id
        and tssa.staff_role = row_record.staff_role
        and tssa.status = 'ACTIVE'
    ) then
      update public.team_squad_staff_assignments
      set status = 'INACTIVE',
          left_at = coalesce(left_at, now()),
          updated_at = now()
      where id = row_record.id;

      deactivated_count := deactivated_count + 1;
      perform public.record_person_claim_merge_item(
        merge_row.id,
        'DEACTIVATE',
        'team_squad_staff_assignments',
        row_record.id,
        'status',
        to_jsonb(row_record),
        jsonb_build_object('status', 'INACTIVE', 'left_at', now())
      );
    else
      update public.team_squad_staff_assignments
      set team_member_id = target_member.id,
          updated_at = now()
      where id = row_record.id;

      moved_count := moved_count + 1;
      perform public.record_person_claim_merge_item(
        merge_row.id,
        'UPDATE',
        'team_squad_staff_assignments',
        row_record.id,
        'team_member_id',
        to_jsonb(row_record.team_member_id),
        to_jsonb(target_member.id)
      );
    end if;
  end loop;

  for row_record in
    select *
    from public.team_squad_staff_frame_assignments
    where team_member_id = source_member.id
      and status = 'ACTIVE'
    order by created_at
    for update
  loop
    if exists (
      select 1
      from public.team_squad_staff_frame_assignments tssfa
      where tssfa.team_squad_id = row_record.team_squad_id
        and tssfa.team_member_id = target_member.id
        and tssfa.frame_type = row_record.frame_type
        and tssfa.staff_role = row_record.staff_role
        and tssfa.status = 'ACTIVE'
    ) then
      update public.team_squad_staff_frame_assignments
      set status = 'INACTIVE',
          left_at = coalesce(left_at, now()),
          updated_at = now()
      where id = row_record.id;

      deactivated_count := deactivated_count + 1;
      perform public.record_person_claim_merge_item(
        merge_row.id,
        'DEACTIVATE',
        'team_squad_staff_frame_assignments',
        row_record.id,
        'status',
        to_jsonb(row_record),
        jsonb_build_object('status', 'INACTIVE', 'left_at', now())
      );
    else
      update public.team_squad_staff_frame_assignments
      set team_member_id = target_member.id,
          updated_at = now()
      where id = row_record.id;

      moved_count := moved_count + 1;
      perform public.record_person_claim_merge_item(
        merge_row.id,
        'UPDATE',
        'team_squad_staff_frame_assignments',
        row_record.id,
        'team_member_id',
        to_jsonb(row_record.team_member_id),
        to_jsonb(target_member.id)
      );
    end if;
  end loop;

  update public.team_members
  set membership_status = 'INACTIVE',
      left_at = coalesce(left_at, now()),
      merge_status = 'MERGED',
      merged_into_team_member_id = target_member.id,
      merged_at = now(),
      updated_at = now()
  where id = source_member.id
    and membership_status = 'ACTIVE';

  deactivated_count := deactivated_count + 1;
  perform public.record_person_claim_merge_item(
    merge_row.id,
    'DEACTIVATE',
    'team_members',
    source_member.id,
    'membership_status',
    to_jsonb(source_member),
    jsonb_build_object('membership_status', 'INACTIVE', 'merge_status', 'MERGED', 'merged_into_team_member_id', target_member.id, 'merged_at', now())
  );

  update public.persons
  set merge_status = 'MERGED',
      merged_into_person_id = target_person.id,
      merged_at = now(),
      updated_at = now()
  where id = source_person.id;

  deactivated_count := deactivated_count + 1;
  perform public.record_person_claim_merge_item(
    merge_row.id,
    'DEACTIVATE',
    'persons',
    source_person.id,
    'merge_status',
    to_jsonb(source_person),
    jsonb_build_object('merge_status', 'MERGED', 'merged_into_person_id', target_person.id, 'merged_at', now())
  );

  update public.person_claim_requests
  set status = 'APPROVED',
      resolved_at = now(),
      resolved_by_user_id = auth.uid(),
      updated_at = now()
  where id = claim_request.id
  returning * into claim_request;

  source_snapshot := coalesce(claim_request.source_snapshot, '{}'::jsonb);
  requester_snapshot := coalesce(claim_request.requester_snapshot, '{}'::jsonb);

  perform public.create_notification(
    claim_request.requester_user_id,
    'TEAM_PERSON_CLAIM_REQUEST_APPROVED',
    'Historico vinculado',
    'Sua solicitacao de historico em ' || coalesce(team_row.name, 'um time') || ' foi aprovada.',
    '/notifications?person_claim_request_id=' || claim_request.id::text,
    jsonb_build_object(
      'team_id', claim_request.team_id,
      'team_name', team_row.name,
      'person_claim_request_id', claim_request.id,
      'person_claim_merge_id', merge_row.id,
      'source_person_id', claim_request.source_person_id,
      'target_person_id', claim_request.requester_person_id,
      'source_player_id', claim_request.source_player_id,
      'target_player_id', target_player.id,
      'source_team_member_id', source_member.id,
      'target_team_member_id', target_member.id,
      'source_person', source_snapshot,
      'requester_person', requester_snapshot,
      'resolved_by_user_id', auth.uid(),
      'notification_context', 'TEAM_PERSON_CLAIM_REQUEST_APPROVED'
    )
  );

  update public.notifications n
  set status = case when n.status = 'UNREAD' then 'READ' else n.status end,
      read_at = coalesce(n.read_at, now()),
      payload = coalesce(n.payload, '{}'::jsonb) || jsonb_build_object(
        'person_claim_request_status', claim_request.status,
        'person_claim_request_resolved_at', claim_request.resolved_at,
        'person_claim_request_resolved_by_user_id', claim_request.resolved_by_user_id
      ),
      updated_at = now()
  from public.person_claim_request_notifications pcrn
  where pcrn.claim_request_id = claim_request.id
    and pcrn.notification_id = n.id
    and n.status <> 'ARCHIVED';

  return jsonb_build_object(
    'claim_request', jsonb_build_object(
      'id', claim_request.id,
      'status', claim_request.status,
      'resolved_at', claim_request.resolved_at,
      'resolved_by_user_id', claim_request.resolved_by_user_id
    ),
    'merge', jsonb_build_object(
      'id', merge_row.id,
      'moved_count', moved_count,
      'inserted_count', inserted_count,
      'deactivated_count', deactivated_count
    )
  );
end;
$$;


ALTER FUNCTION "public"."approve_person_claim_request"("p_claim_request_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."approve_person_claim_request_impl"("p_claim_request_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  claim_request public.person_claim_requests%rowtype;
  source_person public.persons%rowtype;
  target_person public.persons%rowtype;
  source_member public.team_members%rowtype;
  target_member public.team_members%rowtype;
  source_player public.players%rowtype;
  target_player public.players%rowtype;
  source_team_player public.team_players%rowtype;
  target_team_player public.team_players%rowtype;
  merge_row public.person_claim_merges%rowtype;
  team_row public.teams%rowtype;
  source_snapshot jsonb;
  requester_snapshot jsonb;
  row_record record;
  target_assignment_id uuid;
  active_source_count integer;
  moved_count integer := 0;
  deactivated_count integer := 0;
  inserted_count integer := 0;
  created_target_member boolean := false;
  created_target_player boolean := false;
  created_target_team_player boolean := false;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select * into claim_request
  from public.person_claim_requests
  where id = p_claim_request_id
  for update;

  if claim_request.id is null then
    raise exception 'PERSON_CLAIM_REQUEST_NOT_FOUND';
  end if;

  if not exists (
    select 1
    from public.person_claim_request_notifications pcrn
    where pcrn.claim_request_id = claim_request.id
      and pcrn.recipient_user_id = auth.uid()
  ) then
    raise exception 'PERSON_CLAIM_APPROVER_REQUIRED';
  end if;

  if claim_request.status <> 'PENDING' then
    return jsonb_build_object(
      'claim_request', jsonb_build_object(
        'id', claim_request.id,
        'status', claim_request.status,
        'resolved_at', claim_request.resolved_at,
        'resolved_by_user_id', claim_request.resolved_by_user_id
      ),
      'read_only', true
    );
  end if;

  select * into source_person
  from public.persons
  where id = claim_request.source_person_id
  for update;

  select * into target_person
  from public.persons
  where id = claim_request.requester_person_id
  for update;

  select * into source_member
  from public.team_members
  where id = claim_request.source_team_member_id
  for update;

  select * into team_row
  from public.teams
  where id = claim_request.team_id;

  if source_person.id is null or source_person.merge_status <> 'ACTIVE' then
    raise exception 'SOURCE_PERSON_NOT_AVAILABLE';
  end if;

  if target_person.id is null or target_person.merge_status <> 'ACTIVE' then
    raise exception 'TARGET_PERSON_NOT_AVAILABLE';
  end if;

  if source_member.id is null
    or source_member.membership_status <> 'ACTIVE'
    or source_member.merge_status <> 'ACTIVE'
  then
    raise exception 'SOURCE_TEAM_MEMBER_NOT_AVAILABLE';
  end if;

  if source_member.person_id <> source_person.id or source_member.team_id <> claim_request.team_id then
    raise exception 'SOURCE_CONTEXT_MISMATCH';
  end if;

  select * into target_member
  from public.team_members
  where team_id = claim_request.team_id
    and person_id = claim_request.requester_person_id
    and membership_status = 'ACTIVE'
  order by created_at
  limit 1
  for update;

  if target_member.id is null then
    insert into public.team_members (
      team_id,
      person_id,
      membership_status,
      joined_at,
      created_by_user_id,
      notes
    )
    values (
      claim_request.team_id,
      claim_request.requester_person_id,
      'ACTIVE',
      now(),
      auth.uid(),
      'Criado pela aprovacao de reivindicacao de historico.'
    )
    returning * into target_member;

    created_target_member := true;
    inserted_count := inserted_count + 1;
  end if;

  if claim_request.source_player_id is not null then
    select * into source_player
    from public.players
    where id = claim_request.source_player_id
    for update;

    if source_player.id is null or source_player.merge_status <> 'ACTIVE' then
      raise exception 'SOURCE_PLAYER_NOT_AVAILABLE';
    end if;

    if target_person.gender not in ('MALE', 'FEMALE') then
      raise exception 'TARGET_PERSON_PLAYER_GENDER_REQUIRED';
    end if;

    select * into target_player
    from public.players
    where person_id = claim_request.requester_person_id
    order by created_at
    limit 1
    for update;

    if target_player.id is null then
      insert into public.players (
        person_id,
        dominant_foot,
        birth_date,
        height_cm,
        weight_kg,
        profile_completeness_status
      )
      values (
        claim_request.requester_person_id,
        source_player.dominant_foot,
        source_player.birth_date,
        source_player.height_cm,
        source_player.weight_kg,
        source_player.profile_completeness_status
      )
      returning * into target_player;

      created_target_player := true;
      inserted_count := inserted_count + 1;
    end if;

    select * into source_team_player
    from public.team_players
    where id = claim_request.source_team_player_id
    for update;

    if source_team_player.id is null then
      select * into source_team_player
      from public.team_players
      where team_member_id = source_member.id
        and player_id = source_player.id
        and status = 'ACTIVE'
      order by created_at
      limit 1
      for update;
    end if;

    if source_team_player.id is null or source_team_player.status <> 'ACTIVE' then
      raise exception 'SOURCE_TEAM_PLAYER_NOT_AVAILABLE';
    end if;

    if exists (
      select 1
      from public.team_squad_players tsp
      join public.team_squads ts on ts.id = tsp.team_squad_id
      where tsp.team_player_id = source_team_player.id
        and tsp.status = 'ACTIVE'
        and ts.gender_category::text <> target_person.gender::text
    ) then
      raise exception 'TARGET_PERSON_GENDER_INCOMPATIBLE_WITH_SOURCE_SQUADS';
    end if;

    select * into target_team_player
    from public.team_players
    where team_member_id = target_member.id
      and status = 'ACTIVE'
    order by created_at
    limit 1
    for update;

    if target_team_player.id is not null and target_team_player.player_id <> target_player.id then
      raise exception 'TARGET_TEAM_PLAYER_CONFLICT';
    end if;

    if target_team_player.id is null then
      insert into public.team_players (
        team_member_id,
        player_id,
        status,
        joined_at
      )
      values (
        target_member.id,
        target_player.id,
        'ACTIVE',
        coalesce(source_team_player.joined_at, now())
      )
      returning * into target_team_player;

      created_target_team_player := true;
      inserted_count := inserted_count + 1;
    end if;
  end if;

  insert into public.person_claim_merges (
    claim_request_id,
    team_id,
    source_person_id,
    target_person_id,
    source_player_id,
    target_player_id,
    source_team_member_id,
    target_team_member_id,
    requested_by_user_id,
    approved_by_user_id
  )
  values (
    claim_request.id,
    claim_request.team_id,
    claim_request.source_person_id,
    claim_request.requester_person_id,
    claim_request.source_player_id,
    target_player.id,
    source_member.id,
    target_member.id,
    claim_request.requester_user_id,
    auth.uid()
  )
  returning * into merge_row;

  perform public.record_person_claim_merge_item(
    merge_row.id,
    'INSERT',
    'person_claim_merges',
    merge_row.id,
    null,
    null,
    to_jsonb(merge_row)
  );

  if created_target_member then
    perform public.record_person_claim_merge_item(
      merge_row.id,
      'INSERT',
      'team_members',
      target_member.id,
      null,
      null,
      to_jsonb(target_member)
    );
  end if;

  if created_target_player then
    perform public.record_person_claim_merge_item(
      merge_row.id,
      'INSERT',
      'players',
      target_player.id,
      null,
      null,
      to_jsonb(target_player)
    );
  end if;

  if created_target_team_player then
    perform public.record_person_claim_merge_item(
      merge_row.id,
      'INSERT',
      'team_players',
      target_team_player.id,
      null,
      null,
      to_jsonb(target_team_player)
    );
  end if;

  if claim_request.source_player_id is not null then
    for row_record in
      select *
      from public.player_modalities
      where player_id = source_player.id
    loop
      if not exists (
        select 1
        from public.player_modalities pm
        where pm.player_id = target_player.id
          and pm.modality = row_record.modality
      ) then
        insert into public.player_modalities (player_id, modality, created_at)
        values (target_player.id, row_record.modality, row_record.created_at);

        inserted_count := inserted_count + 1;
        perform public.record_person_claim_merge_item(
          merge_row.id,
          'INSERT',
          'player_modalities',
          null,
          null,
          null,
          jsonb_build_object('player_id', target_player.id, 'modality', row_record.modality),
          jsonb_build_object('player_id', target_player.id, 'modality', row_record.modality)
        );
      end if;
    end loop;

    for row_record in
      select *
      from public.player_positions
      where player_id = source_player.id
    loop
      if not exists (
        select 1
        from public.player_positions pp
        where pp.player_id = target_player.id
          and pp.modality_position_id = row_record.modality_position_id
      ) then
        insert into public.player_positions (player_id, modality_position_id, created_at)
        values (target_player.id, row_record.modality_position_id, row_record.created_at);

        inserted_count := inserted_count + 1;
        perform public.record_person_claim_merge_item(
          merge_row.id,
          'INSERT',
          'player_positions',
          null,
          null,
          null,
          jsonb_build_object('player_id', target_player.id, 'modality_position_id', row_record.modality_position_id),
          jsonb_build_object('player_id', target_player.id, 'modality_position_id', row_record.modality_position_id)
        );
      end if;
    end loop;

    for row_record in
      select *
      from public.team_squad_players
      where team_player_id = source_team_player.id
        and status = 'ACTIVE'
      order by created_at
      for update
    loop
      if exists (
        select 1
        from public.team_squad_players tsp
        where tsp.team_squad_id = row_record.team_squad_id
          and tsp.team_player_id = target_team_player.id
          and tsp.status = 'ACTIVE'
      ) then
        update public.team_squad_players
        set status = 'INACTIVE',
            left_at = coalesce(left_at, now()),
            updated_at = now()
        where id = row_record.id;

        deactivated_count := deactivated_count + 1;
        perform public.record_person_claim_merge_item(
          merge_row.id,
          'DEACTIVATE',
          'team_squad_players',
          row_record.id,
          'status',
          to_jsonb(row_record),
          jsonb_build_object('status', 'INACTIVE', 'left_at', now())
        );
      else
        update public.team_squad_players
        set team_player_id = target_team_player.id,
            updated_at = now()
        where id = row_record.id;

        moved_count := moved_count + 1;
        perform public.record_person_claim_merge_item(
          merge_row.id,
          'UPDATE',
          'team_squad_players',
          row_record.id,
          'team_player_id',
          to_jsonb(row_record.team_player_id),
          to_jsonb(target_team_player.id)
        );
      end if;
    end loop;

    for row_record in
      select *
      from public.team_squad_player_frame_assignments
      where team_player_id = source_team_player.id
        and status = 'ACTIVE'
      order by created_at
      for update
    loop
      select id into target_assignment_id
      from public.team_squad_player_frame_assignments tspfa
      where tspfa.team_squad_id = row_record.team_squad_id
        and tspfa.team_player_id = target_team_player.id
        and tspfa.frame_type = row_record.frame_type
        and tspfa.status = 'ACTIVE'
      limit 1;

      if target_assignment_id is not null then
        insert into public.team_squad_player_frame_positions (
          team_squad_player_frame_assignment_id,
          modality_position_id
        )
        select target_assignment_id, tspp.modality_position_id
        from public.team_squad_player_frame_positions tspp
        where tspp.team_squad_player_frame_assignment_id = row_record.id
          and not exists (
            select 1
            from public.team_squad_player_frame_positions existing
            where existing.team_squad_player_frame_assignment_id = target_assignment_id
              and existing.modality_position_id = tspp.modality_position_id
          );

        update public.team_squad_player_frame_assignments
        set status = 'INACTIVE',
            left_at = coalesce(left_at, now()),
            updated_at = now()
        where id = row_record.id;

        deactivated_count := deactivated_count + 1;
        perform public.record_person_claim_merge_item(
          merge_row.id,
          'DEACTIVATE',
          'team_squad_player_frame_assignments',
          row_record.id,
          'status',
          to_jsonb(row_record),
          jsonb_build_object('status', 'INACTIVE', 'left_at', now(), 'merged_into_assignment_id', target_assignment_id)
        );
      else
        update public.team_squad_player_frame_assignments
        set team_player_id = target_team_player.id,
            default_jersey_number = case
              when default_jersey_number is not null
                and exists (
                  select 1
                  from public.team_squad_player_frame_assignments conflict_row
                  where conflict_row.team_squad_id = row_record.team_squad_id
                    and conflict_row.frame_type = row_record.frame_type
                    and conflict_row.default_jersey_number = row_record.default_jersey_number
                    and conflict_row.status = 'ACTIVE'
                    and conflict_row.id <> row_record.id
                )
              then null
              else default_jersey_number
            end,
            updated_at = now()
        where id = row_record.id;

        moved_count := moved_count + 1;
        perform public.record_person_claim_merge_item(
          merge_row.id,
          'UPDATE',
          'team_squad_player_frame_assignments',
          row_record.id,
          'team_player_id',
          to_jsonb(row_record),
          jsonb_build_object('team_player_id', target_team_player.id)
        );
      end if;
    end loop;

    update public.team_players
    set status = 'INACTIVE',
        left_at = coalesce(left_at, now()),
        updated_at = now()
    where id = source_team_player.id;

    deactivated_count := deactivated_count + 1;
    perform public.record_person_claim_merge_item(
      merge_row.id,
      'DEACTIVATE',
      'team_players',
      source_team_player.id,
      'status',
      to_jsonb(source_team_player),
      jsonb_build_object('status', 'INACTIVE', 'left_at', now())
    );

    update public.players
    set merge_status = 'MERGED',
        merged_into_player_id = target_player.id,
        merged_at = now(),
        updated_at = now()
    where id = source_player.id;

    perform public.record_person_claim_merge_item(
      merge_row.id,
      'UPDATE',
      'players',
      source_player.id,
      'merge_status',
      to_jsonb(source_player),
      jsonb_build_object('merge_status', 'MERGED', 'merged_into_player_id', target_player.id)
    );
  end if;

  for row_record in
    select *
    from public.team_squad_staff_assignments
    where team_member_id = source_member.id
      and status = 'ACTIVE'
    order by created_at
    for update
  loop
    if exists (
      select 1
      from public.team_squad_staff_assignments tssa
      where tssa.team_squad_id = row_record.team_squad_id
        and tssa.team_member_id = target_member.id
        and tssa.role = row_record.role
        and tssa.status = 'ACTIVE'
    ) then
      update public.team_squad_staff_assignments
      set status = 'INACTIVE',
          ended_at = coalesce(ended_at, now()),
          updated_at = now()
      where id = row_record.id;

      deactivated_count := deactivated_count + 1;
      perform public.record_person_claim_merge_item(
        merge_row.id,
        'DEACTIVATE',
        'team_squad_staff_assignments',
        row_record.id,
        'status',
        to_jsonb(row_record),
        jsonb_build_object('status', 'INACTIVE', 'ended_at', now())
      );
    else
      update public.team_squad_staff_assignments
      set team_member_id = target_member.id,
          updated_at = now()
      where id = row_record.id;

      moved_count := moved_count + 1;
      perform public.record_person_claim_merge_item(
        merge_row.id,
        'UPDATE',
        'team_squad_staff_assignments',
        row_record.id,
        'team_member_id',
        to_jsonb(row_record.team_member_id),
        to_jsonb(target_member.id)
      );
    end if;
  end loop;

  for row_record in
    select *
    from public.team_squad_staff_frame_assignments
    where team_member_id = source_member.id
      and status = 'ACTIVE'
    order by created_at
    for update
  loop
    if exists (
      select 1
      from public.team_squad_staff_frame_assignments tssfa
      where tssfa.team_squad_id = row_record.team_squad_id
        and tssfa.team_member_id = target_member.id
        and tssfa.role = row_record.role
        and tssfa.staff_function = row_record.staff_function
        and tssfa.frame_type = row_record.frame_type
        and tssfa.status = 'ACTIVE'
    ) then
      update public.team_squad_staff_frame_assignments
      set status = 'INACTIVE',
          ended_at = coalesce(ended_at, now()),
          updated_at = now()
      where id = row_record.id;

      deactivated_count := deactivated_count + 1;
      perform public.record_person_claim_merge_item(
        merge_row.id,
        'DEACTIVATE',
        'team_squad_staff_frame_assignments',
        row_record.id,
        'status',
        to_jsonb(row_record),
        jsonb_build_object('status', 'INACTIVE', 'ended_at', now())
      );
    else
      update public.team_squad_staff_frame_assignments
      set team_member_id = target_member.id,
          updated_at = now()
      where id = row_record.id;

      moved_count := moved_count + 1;
      perform public.record_person_claim_merge_item(
        merge_row.id,
        'UPDATE',
        'team_squad_staff_frame_assignments',
        row_record.id,
        'team_member_id',
        to_jsonb(row_record.team_member_id),
        to_jsonb(target_member.id)
      );
    end if;
  end loop;

  update public.team_members
  set membership_status = 'INACTIVE',
      left_at = coalesce(left_at, now()),
      merge_status = 'MERGED',
      merged_into_team_member_id = target_member.id,
      merged_at = now(),
      updated_at = now()
  where id = source_member.id;

  deactivated_count := deactivated_count + 1;
  perform public.record_person_claim_merge_item(
    merge_row.id,
    'DEACTIVATE',
    'team_members',
    source_member.id,
    'merge_status',
    to_jsonb(source_member),
    jsonb_build_object(
      'membership_status', 'INACTIVE',
      'merge_status', 'MERGED',
      'merged_into_team_member_id', target_member.id
    )
  );

  update public.persons
  set merge_status = 'MERGED',
      merged_into_person_id = claim_request.requester_person_id,
      merged_at = now(),
      updated_at = now()
  where id = source_person.id;

  perform public.record_person_claim_merge_item(
    merge_row.id,
    'UPDATE',
    'persons',
    source_person.id,
    'merge_status',
    to_jsonb(source_person),
    jsonb_build_object('merge_status', 'MERGED', 'merged_into_person_id', claim_request.requester_person_id)
  );

  update public.person_claim_requests
  set status = 'APPROVED',
      resolved_at = now(),
      resolved_by_user_id = auth.uid(),
      updated_at = now()
  where id = claim_request.id
  returning * into claim_request;

  update public.notifications n
  set status = case when n.status = 'UNREAD' then 'READ' else n.status end,
      read_at = coalesce(n.read_at, now()),
      updated_at = now()
  from public.person_claim_request_notifications pcrn
  where pcrn.claim_request_id = claim_request.id
    and pcrn.notification_id = n.id
    and n.status <> 'ARCHIVED';

  source_snapshot := coalesce(claim_request.source_snapshot, '{}'::jsonb);
  requester_snapshot := coalesce(claim_request.requester_snapshot, '{}'::jsonb);

  perform public.create_notification(
    claim_request.requester_user_id,
    'TEAM_PERSON_CLAIM_REQUEST_APPROVED',
    'Historico vinculado',
    'Sua solicitacao de historico em ' || coalesce(team_row.name, 'um time') || ' foi aprovada.',
    '/notifications?person_claim_request_id=' || claim_request.id::text,
    jsonb_build_object(
      'team_id', claim_request.team_id,
      'team_name', team_row.name,
      'person_claim_request_id', claim_request.id,
      'person_claim_merge_id', merge_row.id,
      'source_person_id', claim_request.source_person_id,
      'target_person_id', claim_request.requester_person_id,
      'source_player_id', claim_request.source_player_id,
      'target_player_id', target_player.id,
      'source_team_member_id', source_member.id,
      'target_team_member_id', target_member.id,
      'notification_context', 'TEAM_PERSON_CLAIM_REQUEST_APPROVED'
    )
  );

  return jsonb_build_object(
    'claim_request', jsonb_build_object(
      'id', claim_request.id,
      'status', claim_request.status,
      'resolved_at', claim_request.resolved_at,
      'resolved_by_user_id', claim_request.resolved_by_user_id
    ),
    'merge', jsonb_build_object(
      'id', merge_row.id,
      'source_person_id', merge_row.source_person_id,
      'target_person_id', merge_row.target_person_id,
      'source_player_id', merge_row.source_player_id,
      'target_player_id', merge_row.target_player_id,
      'source_team_member_id', merge_row.source_team_member_id,
      'target_team_member_id', merge_row.target_team_member_id
    ),
    'summary', jsonb_build_object(
      'moved_count', moved_count,
      'deactivated_count', deactivated_count,
      'inserted_count', inserted_count
    )
  );
end;
$$;


ALTER FUNCTION "public"."approve_person_claim_request_impl"("p_claim_request_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."approve_team_join_request"("p_request_id" "uuid", "p_approved_membership_mode" "public"."approved_membership_mode", "p_payload" "jsonb" DEFAULT '{}'::"jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare
  result_payload jsonb;
  team_player_id_value uuid;
  context_payload jsonb;
  context_squad_id uuid;
  context_default_frame_type text;
  jersey_number_text text;
  jersey_number smallint;
  frame_assignment_id uuid;
  join_request_row public.team_join_requests%rowtype;
  team_row public.teams%rowtype;
  requester_person public.persons%rowtype;
begin
  result_payload := public.approve_team_join_request_core_20260728_frame_jersey(
    p_request_id,
    p_approved_membership_mode,
    p_payload
  );

  select *
    into join_request_row
  from public.team_join_requests
  where id = p_request_id;

  select *
    into team_row
  from public.teams
  where id = join_request_row.team_id;

  select p.*
    into requester_person
  from public.users u
  join public.persons p on p.id = u.person_id
  where u.id = join_request_row.requester_user_id;

  if join_request_row.status = 'APPROVED' and not exists (
    select 1
    from public.notifications n
    where n.recipient_user_id = join_request_row.requester_user_id
      and n.type = 'TEAM_JOIN_REQUEST_APPROVED'
      and n.payload ->> 'join_request_id' = join_request_row.id::text
      and n.status <> 'ARCHIVED'
  ) then
    perform public.create_notification(
      join_request_row.requester_user_id,
      'TEAM_JOIN_REQUEST_APPROVED',
      'Solicitacao aprovada',
      'Sua solicitacao para entrar em ' || coalesce(team_row.name, 'um time') || ' foi aprovada.',
      '/notifications?join_request_id=' || join_request_row.id::text,
      jsonb_build_object(
        'team_id', join_request_row.team_id,
        'team_name', team_row.name,
        'join_request_id', join_request_row.id,
        'requester_user_id', join_request_row.requester_user_id,
        'requester_display_name', coalesce(requester_person.nickname, requester_person.full_name, 'Solicitante'),
        'approved_membership_mode', join_request_row.approved_membership_mode,
        'responded_at', join_request_row.responded_at,
        'responded_by_user_id', join_request_row.responded_by_user_id,
        'notification_context', 'TEAM_JOIN_REQUEST_APPROVED'
      )
    );
  end if;

  team_player_id_value := nullif(result_payload ->> 'team_player_id', '')::uuid;

  if team_player_id_value is null or jsonb_typeof(p_payload -> 'sport_contexts') <> 'array' then
    return result_payload;
  end if;

  for context_payload in select value from jsonb_array_elements(p_payload -> 'sport_contexts')
  loop
    context_squad_id := nullif(btrim(coalesce(context_payload ->> 'squad_id', '')), '')::uuid;
    context_default_frame_type := coalesce(nullif(btrim(coalesce(context_payload ->> 'default_frame_type', '')), ''), 'UNASSIGNED');
    jersey_number_text := nullif(btrim(coalesce(context_payload ->> 'default_jersey_number', '')), '');
    jersey_number := null;

    if context_squad_id is null or context_default_frame_type not in ('FIRST_FRAME', 'SECOND_FRAME') then
      continue;
    end if;

    if jersey_number_text is not null then
      if jersey_number_text !~ '^[0-9]+$' then
        raise exception 'TEAM_SQUAD_PLAYER_FRAME_JERSEY_NUMBER_INVALID'
          using errcode = '23514';
      end if;

      jersey_number := jersey_number_text::smallint;

      if jersey_number <= 0 or jersey_number > 999 then
        raise exception 'TEAM_SQUAD_PLAYER_FRAME_JERSEY_NUMBER_INVALID'
          using errcode = '23514';
      end if;
    end if;

    if not exists (
      select 1
      from public.team_squad_players tsp
      where tsp.team_squad_id = context_squad_id
        and tsp.team_player_id = team_player_id_value
        and tsp.status = 'ACTIVE'
    ) then
      raise exception 'TEAM_SQUAD_PLAYER_FRAME_REQUIRES_SQUAD_PLAYER'
        using errcode = '23514';
    end if;

    select tspfa.id
      into frame_assignment_id
    from public.team_squad_player_frame_assignments tspfa
    where tspfa.team_squad_id = context_squad_id
      and tspfa.team_player_id = team_player_id_value
      and tspfa.frame_type = context_default_frame_type::public.default_frame_type
      and tspfa.status = 'ACTIVE'
    limit 1;

    if frame_assignment_id is null then
      insert into public.team_squad_player_frame_assignments (
        team_squad_id,
        team_player_id,
        frame_type,
        status,
        joined_at,
        default_jersey_number,
        created_by_user_id
      )
      values (
        context_squad_id,
        team_player_id_value,
        context_default_frame_type::public.default_frame_type,
        'ACTIVE',
        now(),
        jersey_number,
        auth.uid()
      );
    else
      update public.team_squad_player_frame_assignments
      set default_jersey_number = jersey_number,
          updated_at = now()
      where id = frame_assignment_id;
    end if;
  end loop;

  return result_payload;
end;
$_$;


ALTER FUNCTION "public"."approve_team_join_request"("p_request_id" "uuid", "p_approved_membership_mode" "public"."approved_membership_mode", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."approve_team_join_request_core_20260728_frame_jersey"("p_request_id" "uuid", "p_approved_membership_mode" "public"."approved_membership_mode", "p_payload" "jsonb" DEFAULT '{}'::"jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  join_request_row public.team_join_requests%rowtype;
  requester_user public.users%rowtype;
  requester_person public.persons%rowtype;
  team_row public.teams%rowtype;
  team_member_id_value uuid;
  player_id_value uuid;
  team_player_id_value uuid;
  created_team_role public.team_role;
  gender_value text := nullif(btrim(coalesce(p_payload ->> 'gender', '')), '');
  effective_gender_value text;
  context_payload jsonb;
  context_modality text;
  context_default_frame_type text;
  context_squad_id uuid;
  staff_role_payload jsonb;
  staff_squad_ids uuid[] := array[]::uuid[];
  staff_frame_payload jsonb;
  staff_frame_squad_id uuid;
  staff_frame_role text;
  staff_frame_function text;
  staff_frame_type text;
  invalid_staff_squad_count integer := 0;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  perform public.bootstrap_current_user();

  select * into join_request_row
  from public.team_join_requests
  where id = p_request_id;

  if not found then
    raise exception 'TEAM_JOIN_REQUEST_NOT_FOUND';
  end if;

  if not public.is_team_manager(join_request_row.team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED';
  end if;

  if join_request_row.status <> 'PENDING' then
    return jsonb_build_object(
      'join_request', jsonb_build_object(
        'id', join_request_row.id,
        'status', join_request_row.status,
        'approved_membership_mode', join_request_row.approved_membership_mode,
        'responded_at', join_request_row.responded_at,
        'responded_by_user_id', join_request_row.responded_by_user_id
      ),
      'read_only', true
    );
  end if;

  select * into requester_user
  from public.users
  where id = join_request_row.requester_user_id;

  select * into requester_person
  from public.persons
  where id = requester_user.person_id;

  if gender_value is not null and gender_value not in ('MALE', 'FEMALE', 'NON_BINARY', 'NOT_INFORMED') then
    raise exception 'PERSON_GENDER_INVALID'
      using errcode = '23514';
  end if;

  effective_gender_value := coalesce(gender_value, requester_person.gender::text);

  if p_approved_membership_mode in ('PLAYER', 'PLAYER_COMMITTEE', 'PLAYER_DIRECTOR', 'PLAYER_PRESIDENT')
    and (effective_gender_value is null or effective_gender_value not in ('MALE', 'FEMALE')) then
    raise exception 'PLAYER_PERSON_GENDER_REQUIRED'
      using errcode = '23514';
  end if;

  if gender_value is not null and requester_person.gender is distinct from gender_value::public.person_gender then
    update public.persons
    set gender = gender_value::public.person_gender,
        updated_at = now()
    where id = requester_person.id
    returning * into requester_person;
  end if;

  select * into team_row
  from public.teams
  where id = join_request_row.team_id;

  select tm.id into team_member_id_value
  from public.team_members tm
  where tm.team_id = join_request_row.team_id
    and tm.person_id = requester_user.person_id
  order by case when tm.membership_status = 'ACTIVE' then 0 else 1 end, tm.created_at
  limit 1;

  if team_member_id_value is null then
    insert into public.team_members (
      team_id,
      person_id,
      membership_status,
      joined_at,
      created_by_user_id
    )
    values (
      join_request_row.team_id,
      requester_user.person_id,
      'ACTIVE',
      now(),
      auth.uid()
    )
    returning id into team_member_id_value;
  else
    update public.team_members
    set membership_status = 'ACTIVE',
        joined_at = coalesce(joined_at, now()),
        left_at = null,
        updated_at = now()
    where id = team_member_id_value;
  end if;

  if p_approved_membership_mode in ('PLAYER', 'PLAYER_COMMITTEE', 'PLAYER_DIRECTOR', 'PLAYER_PRESIDENT') then
    select pl.id into player_id_value
    from public.players pl
    where pl.person_id = requester_user.person_id;

    if player_id_value is null then
      insert into public.players (person_id, profile_completeness_status)
      values (requester_user.person_id, 'INCOMPLETE')
      returning id into player_id_value;
    end if;

    select tp.id into team_player_id_value
    from public.team_players tp
    where tp.team_member_id = team_member_id_value
    order by case when tp.status = 'ACTIVE' then 0 else 1 end, tp.created_at
    limit 1;

    if team_player_id_value is null then
      insert into public.team_players (
        team_member_id,
        player_id,
        status,
        joined_at
      )
      values (
        team_member_id_value,
        player_id_value,
        'ACTIVE',
        now()
      )
      returning id into team_player_id_value;
    else
      update public.team_players
      set player_id = player_id_value,
          status = 'ACTIVE',
          joined_at = coalesce(joined_at, now()),
          left_at = null,
          updated_at = now()
      where id = team_player_id_value;
    end if;

    if jsonb_typeof(p_payload -> 'sport_contexts') = 'array' then
      for context_payload in select value from jsonb_array_elements(p_payload -> 'sport_contexts')
      loop
        context_modality := nullif(btrim(coalesce(context_payload ->> 'modality', '')), '');
        context_default_frame_type := coalesce(nullif(btrim(coalesce(context_payload ->> 'default_frame_type', '')), ''), 'UNASSIGNED');
        context_squad_id := nullif(btrim(coalesce(context_payload ->> 'squad_id', '')), '')::uuid;

        if context_squad_id is not null then
          select ts.modality::text into context_modality
          from public.team_squads ts
          where ts.id = context_squad_id
            and ts.team_id = join_request_row.team_id
            and ts.status = 'ACTIVE'
            and ts.gender_category in ('MALE', 'FEMALE')
            and ts.gender_category::text = effective_gender_value
            and (context_modality is null or ts.modality::text = context_modality);

          if context_modality is null then
            raise exception 'TEAM_SQUAD_INVALID_FOR_PLAYER_GENDER'
              using errcode = '23514';
          end if;

          insert into public.team_squad_players (
            team_squad_id,
            team_player_id,
            status,
            joined_at,
            created_by_user_id
          )
          select
            context_squad_id,
            team_player_id_value,
            'ACTIVE',
            now(),
            auth.uid()
          where not exists (
            select 1
            from public.team_squad_players tsp
            where tsp.team_squad_id = context_squad_id
              and tsp.team_player_id = team_player_id_value
              and tsp.status = 'ACTIVE'
          );
        end if;

        if context_modality is not null then
          insert into public.team_player_frame_defaults (
            team_id,
            player_id,
            modality,
            default_frame_type,
            created_by_user_id
          )
          values (
            join_request_row.team_id,
            player_id_value,
            context_modality::public.sport_modality,
            context_default_frame_type::public.default_frame_type,
            auth.uid()
          )
          on conflict (team_id, player_id, modality)
          do update set
            default_frame_type = excluded.default_frame_type,
            updated_at = now();
        end if;
      end loop;
    end if;
  end if;

  created_team_role := case p_approved_membership_mode
    when 'COMMITTEE' then 'COMMITTEE'
    when 'DIRECTOR' then 'DIRECTOR'
    when 'PRESIDENT' then 'PRESIDENT'
    when 'PLAYER_COMMITTEE' then 'COMMITTEE'
    when 'PLAYER_DIRECTOR' then 'DIRECTOR'
    when 'PLAYER_PRESIDENT' then 'PRESIDENT'
    else null
  end;

  if created_team_role is not null then
    if not exists (
      select 1
      from public.user_team_roles utr
      where utr.user_id = requester_user.id
        and utr.team_id = join_request_row.team_id
        and utr.role = created_team_role
        and utr.revoked_at is null
    ) then
      insert into public.user_team_roles (
        user_id,
        team_id,
        role,
        granted_by_user_id
      )
      values (
        requester_user.id,
        join_request_row.team_id,
        created_team_role,
        auth.uid()
      );
    end if;

    if jsonb_typeof(p_payload -> 'staff_squad_ids_by_role') = 'object' then
      staff_role_payload := p_payload -> 'staff_squad_ids_by_role' -> created_team_role::text;

      if jsonb_typeof(staff_role_payload) = 'array' then
        select coalesce(array_agg(distinct value::uuid), array[]::uuid[])
          into staff_squad_ids
        from jsonb_array_elements_text(staff_role_payload) as value;

        select count(*)
          into invalid_staff_squad_count
        from unnest(staff_squad_ids) as requested_squad_id
        left join public.team_squads ts
          on ts.id = requested_squad_id
         and ts.team_id = join_request_row.team_id
         and ts.status = 'ACTIVE'
        where ts.id is null;

        if invalid_staff_squad_count > 0 then
          raise exception 'TEAM_SQUAD_INVALID_FOR_STAFF_ASSIGNMENT'
            using errcode = '23514';
        end if;

        insert into public.team_squad_staff_assignments (
          team_squad_id,
          team_member_id,
          role,
          status,
          assigned_at,
          ended_at,
          created_by_user_id
        )
        select
          requested_squad_id,
          team_member_id_value,
          created_team_role,
          'ACTIVE',
          now(),
          null,
          auth.uid()
        from unnest(staff_squad_ids) as requested_squad_id
        where not exists (
          select 1
          from public.team_squad_staff_assignments tssa
          where tssa.team_squad_id = requested_squad_id
            and tssa.team_member_id = team_member_id_value
            and tssa.role = created_team_role
            and tssa.status = 'ACTIVE'
        );
      end if;
    end if;

    if created_team_role = 'COMMITTEE' and jsonb_typeof(p_payload -> 'staff_frame_assignments') = 'array' then
      for staff_frame_payload in select value from jsonb_array_elements(p_payload -> 'staff_frame_assignments')
      loop
        staff_frame_squad_id := nullif(btrim(coalesce(staff_frame_payload ->> 'squad_id', '')), '')::uuid;
        staff_frame_role := coalesce(nullif(btrim(coalesce(staff_frame_payload ->> 'role', '')), ''), 'COMMITTEE');
        staff_frame_function := nullif(btrim(coalesce(staff_frame_payload ->> 'staff_function', '')), '');
        staff_frame_type := nullif(btrim(coalesce(staff_frame_payload ->> 'frame_type', '')), '');

        if staff_frame_squad_id is null
          or staff_frame_role <> 'COMMITTEE'
          or staff_frame_function not in ('HEAD_COACH', 'ASSISTANT_COACH', 'PHYSICAL_TRAINER', 'GOALKEEPER_COACH', 'ANALYST', 'MEDICAL', 'OTHER')
          or staff_frame_type not in ('FIRST_FRAME', 'SECOND_FRAME') then
          raise exception 'TEAM_SQUAD_STAFF_FRAME_ASSIGNMENT_INVALID'
            using errcode = '23514';
        end if;

        if not exists (
          select 1
          from public.team_squads ts
          where ts.id = staff_frame_squad_id
            and ts.team_id = join_request_row.team_id
            and ts.status = 'ACTIVE'
        ) then
          raise exception 'TEAM_SQUAD_INVALID_FOR_STAFF_FRAME_ASSIGNMENT'
            using errcode = '23514';
        end if;

        insert into public.team_squad_staff_frame_assignments (
          team_squad_id,
          team_member_id,
          role,
          staff_function,
          frame_type,
          status,
          assigned_at,
          ended_at,
          created_by_user_id
        )
        select
          staff_frame_squad_id,
          team_member_id_value,
          'COMMITTEE',
          staff_frame_function::public.team_squad_staff_function,
          staff_frame_type::public.default_frame_type,
          'ACTIVE',
          now(),
          null,
          auth.uid()
        where not exists (
          select 1
          from public.team_squad_staff_frame_assignments tssfa
          where tssfa.team_squad_id = staff_frame_squad_id
            and tssfa.team_member_id = team_member_id_value
            and tssfa.role = 'COMMITTEE'
            and tssfa.staff_function = staff_frame_function::public.team_squad_staff_function
            and tssfa.frame_type = staff_frame_type::public.default_frame_type
            and tssfa.status = 'ACTIVE'
        );
      end loop;
    end if;
  end if;

  update public.team_join_requests
  set status = 'APPROVED',
      approved_membership_mode = p_approved_membership_mode,
      responded_at = now(),
      responded_by_user_id = auth.uid(),
      rejection_reason = null,
      cancelled_at = null,
      updated_at = now()
  where id = join_request_row.id
  returning * into join_request_row;

  return jsonb_build_object(
    'join_request', jsonb_build_object(
      'id', join_request_row.id,
      'status', join_request_row.status,
      'approved_membership_mode', join_request_row.approved_membership_mode,
      'responded_at', join_request_row.responded_at,
      'responded_by_user_id', join_request_row.responded_by_user_id
    ),
    'person_gender', requester_person.gender,
    'team_member_id', team_member_id_value,
    'team_player_id', team_player_id_value,
    'team_role', created_team_role,
    'staff_squad_ids', staff_squad_ids
  );
end;
$$;


ALTER FUNCTION "public"."approve_team_join_request_core_20260728_frame_jersey"("p_request_id" "uuid", "p_approved_membership_mode" "public"."approved_membership_mode", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."archive_join_request_operational_notifications"("p_join_request_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  update public.notifications
  set status = 'ARCHIVED',
      archived_at = coalesce(archived_at, now()),
      updated_at = now()
  where type = 'TEAM_JOIN_REQUEST_CREATED'
    and status <> 'ARCHIVED'
    and payload ->> 'join_request_id' = p_join_request_id::text;
end;
$$;


ALTER FUNCTION "public"."archive_join_request_operational_notifications"("p_join_request_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."archive_notification"("p_notification_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  notification_row public.notifications%rowtype;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  update public.notifications
  set status = 'ARCHIVED',
      archived_at = coalesce(archived_at, now()),
      updated_at = now()
  where id = p_notification_id
    and recipient_user_id = auth.uid()
  returning * into notification_row;

  if notification_row.id is null then
    raise exception 'NOTIFICATION_NOT_FOUND';
  end if;

  return jsonb_build_object(
    'id', notification_row.id,
    'status', notification_row.status,
    'read_at', notification_row.read_at,
    'archived_at', notification_row.archived_at
  );
end;
$$;


ALTER FUNCTION "public"."archive_notification"("p_notification_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."archive_team_contact"("p_team_id" "uuid", "p_contact_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  if not public.is_team_manager(p_team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED' using errcode = '42501';
  end if;

  update public.team_contacts
     set status = 'ARCHIVED'
   where id = p_contact_id
     and team_id = p_team_id;
end;
$$;


ALTER FUNCTION "public"."archive_team_contact"("p_team_id" "uuid", "p_contact_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."bootstrap_current_user"() RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'extensions', 'pg_temp'
    AS $$
declare
  auth_user auth.users%rowtype;
  existing_user public.users%rowtype;
  person_id_value uuid;
  display_name_value text;
  nickname_value text;
  avatar_url_value text;
  username_value text;
  contact_phone_value text;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select * into auth_user from auth.users where id = auth.uid();
  if not found then
    raise exception 'AUTH_USER_NOT_FOUND';
  end if;

  display_name_value := nullif(coalesce(
    auth_user.raw_user_meta_data ->> 'display_name',
    auth_user.raw_user_meta_data ->> 'full_name',
    auth_user.raw_user_meta_data ->> 'name',
    split_part(auth_user.email, '@', 1),
    'Pessoa'
  ), '');

  nickname_value := nullif(coalesce(
    auth_user.raw_user_meta_data ->> 'nickname',
    auth_user.raw_user_meta_data ->> 'display_name',
    auth_user.raw_user_meta_data ->> 'name',
    display_name_value
  ), '');

  avatar_url_value := nullif(coalesce(
    auth_user.raw_user_meta_data ->> 'avatar_url',
    auth_user.raw_user_meta_data ->> 'picture'
  ), '');

  username_value := nullif(lower(btrim(auth_user.raw_user_meta_data ->> 'username')), '');
  contact_phone_value := nullif(btrim(auth_user.raw_user_meta_data ->> 'contact_phone'), '');

  select * into existing_user from public.users where id = auth.uid();
  if found then
    update public.users
    set username = coalesce(public.users.username, username_value),
        display_name = coalesce(public.users.display_name, display_name_value),
        avatar_url = coalesce(public.users.avatar_url, avatar_url_value),
        contact_phone = coalesce(public.users.contact_phone, contact_phone_value)
    where id = auth.uid()
      -- So grava quando ha campo vazio a preencher (antes: UPDATE a cada boot,
      -- gerando tupla morta e WAL).
      and (
        (public.users.username is null and username_value is not null)
        or (public.users.display_name is null and display_name_value is not null)
        or (public.users.avatar_url is null and avatar_url_value is not null)
        or (public.users.contact_phone is null and contact_phone_value is not null)
      );

    insert into public.user_preferences (user_id)
    values (existing_user.id)
    on conflict (user_id) do nothing;

    return public.get_me();
  end if;

  insert into public.persons (full_name, nickname, search_name)
  values (
    display_name_value,
    nickname_value,
    public.normalize_search_text(display_name_value || ' ' || nickname_value)
  )
  returning id into person_id_value;

  insert into public.users (
    id,
    person_id,
    username,
    display_name,
    avatar_url,
    contact_phone,
    terms_accepted_at
  )
  values (
    auth.uid(),
    person_id_value,
    username_value,
    display_name_value,
    avatar_url_value,
    contact_phone_value,
    now()
  );

  insert into public.user_preferences (user_id)
  values (auth.uid())
  on conflict (user_id) do nothing;

  return public.get_me();
end;
$$;


ALTER FUNCTION "public"."bootstrap_current_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."build_person_claim_person_snapshot"("p_person_id" "uuid", "p_user_id" "uuid" DEFAULT NULL::"uuid") RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  select jsonb_build_object(
    'person_id', p.id,
    'user_id', u.id,
    'display_name', coalesce(nullif(btrim(coalesce(u.display_name, '')), ''), nullif(btrim(coalesce(p.full_name, '')), ''), p.nickname),
    'full_name', p.full_name,
    'nickname', p.nickname,
    'avatar_url', coalesce(u.avatar_url, ma.public_url),
    'contact_phone', u.contact_phone,
    'email', au.email,
    'birth_date', pl.birth_date,
    'has_user', u.id is not null,
    'has_player', pl.id is not null,
    'player_id', pl.id
  )
  from public.persons p
  left join public.users u
    on u.person_id = p.id
   and (p_user_id is null or u.id = p_user_id)
  left join auth.users au on au.id = u.id
  left join public.players pl on pl.person_id = p.id
  left join public.media_assets ma on ma.id = p.avatar_media_id
  where p.id = p_person_id;
$$;


ALTER FUNCTION "public"."build_person_claim_person_snapshot"("p_person_id" "uuid", "p_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."can_manage_team_history_consolidations"("p_team_id" "uuid", "p_user_id" "uuid" DEFAULT "auth"."uid"()) RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  select coalesce(public.is_app_admin(p_user_id), false)
    or exists (
      select 1
      from public.user_team_roles utr
      where utr.user_id = p_user_id
        and utr.team_id = p_team_id
        and utr.role = 'PRESIDENT'
        and utr.revoked_at is null
    )
    or exists (
      select 1
      from public.users u
      join public.team_members tm on tm.person_id = u.person_id
      join public.team_squad_staff_assignments tssa on tssa.team_member_id = tm.id
      join public.team_squads ts on ts.id = tssa.team_squad_id
      where u.id = p_user_id
        and tm.team_id = p_team_id
        and tm.membership_status = 'ACTIVE'
        and ts.team_id = p_team_id
        and ts.status = 'ACTIVE'
        and tssa.role = 'PRESIDENT'
        and tssa.status = 'ACTIVE'
    );
$$;


ALTER FUNCTION "public"."can_manage_team_history_consolidations"("p_team_id" "uuid", "p_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."cancel_match"("p_match_id" "uuid", "p_reason" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  match_row public.matches%rowtype;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  select * into match_row from public.matches where id = p_match_id for update;
  if not found then raise exception 'MATCH_NOT_FOUND' using errcode = '23503'; end if;
  if not public.is_team_manager(match_row.team_id) then raise exception 'TEAM_MANAGER_REQUIRED' using errcode = '42501'; end if;
  if match_row.status = 'COMPLETED' then raise exception 'MATCH_ALREADY_COMPLETED' using errcode = '23514'; end if;
  if match_row.status = 'CANCELLED' then return jsonb_build_object('match', to_jsonb(match_row)); end if;

  update public.matches
  set status = 'CANCELLED', operation_phase = 'CANCELLED', cancelled_at = now(), cancelled_by_user_id = auth.uid(), notes = coalesce(nullif(btrim(p_reason), ''), notes)
  where id = p_match_id
  returning * into match_row;
  return jsonb_build_object('match', to_jsonb(match_row));
end;
$$;


ALTER FUNCTION "public"."cancel_match"("p_match_id" "uuid", "p_reason" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."cancel_person_claim_request"("p_claim_request_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  claim_request public.person_claim_requests%rowtype;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select * into claim_request
  from public.person_claim_requests
  where id = p_claim_request_id;

  if claim_request.id is null then
    raise exception 'PERSON_CLAIM_REQUEST_NOT_FOUND';
  end if;

  if claim_request.requester_user_id <> auth.uid() then
    raise exception 'PERSON_CLAIM_REQUESTER_REQUIRED';
  end if;

  if claim_request.status <> 'PENDING' then
    return jsonb_build_object(
      'claim_request', jsonb_build_object(
        'id', claim_request.id,
        'status', claim_request.status,
        'resolved_at', claim_request.resolved_at,
        'cancelled_at', claim_request.cancelled_at
      ),
      'read_only', true
    );
  end if;

  update public.person_claim_requests
  set status = 'CANCELLED',
      cancelled_at = now(),
      cancelled_by_user_id = auth.uid(),
      updated_at = now()
  where id = claim_request.id
  returning * into claim_request;

  update public.notifications n
  set status = case when n.status = 'UNREAD' then 'READ' else n.status end,
      read_at = coalesce(n.read_at, now()),
      updated_at = now()
  from public.person_claim_request_notifications pcrn
  where pcrn.claim_request_id = claim_request.id
    and pcrn.notification_id = n.id
    and n.status <> 'ARCHIVED';

  return jsonb_build_object(
    'claim_request', jsonb_build_object(
      'id', claim_request.id,
      'status', claim_request.status,
      'cancelled_at', claim_request.cancelled_at,
      'cancelled_by_user_id', claim_request.cancelled_by_user_id
    )
  );
end;
$$;


ALTER FUNCTION "public"."cancel_person_claim_request"("p_claim_request_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."cancel_scheduled_match"("p_scheduled_match_id" "uuid", "p_reason" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  scheduled_row public.scheduled_matches%rowtype;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  select * into scheduled_row from public.scheduled_matches where id = p_scheduled_match_id for update;
  if not found then raise exception 'SCHEDULED_MATCH_NOT_FOUND' using errcode = '23503'; end if;
  if not public.is_team_manager(scheduled_row.team_id) then raise exception 'TEAM_MANAGER_REQUIRED' using errcode = '42501'; end if;
  if scheduled_row.status <> 'CANCELLED' then
    update public.scheduled_matches
    set status = 'CANCELLED', cancelled_by_user_id = auth.uid(), cancelled_at = now(), notes = coalesce(nullif(btrim(p_reason), ''), notes)
    where id = scheduled_row.id or id = scheduled_row.counterpart_scheduled_match_id;
    select * into scheduled_row from public.scheduled_matches where id = p_scheduled_match_id;
  end if;
  return jsonb_build_object('scheduled_match', to_jsonb(scheduled_row));
end;
$$;


ALTER FUNCTION "public"."cancel_scheduled_match"("p_scheduled_match_id" "uuid", "p_reason" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."cancel_team_join_request"("p_request_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  join_request_row public.team_join_requests%rowtype;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  perform public.bootstrap_current_user();

  select * into join_request_row
  from public.team_join_requests
  where id = p_request_id
    and requester_user_id = auth.uid();

  if not found then
    raise exception 'TEAM_JOIN_REQUEST_NOT_FOUND';
  end if;

  if join_request_row.status <> 'PENDING' then
    return jsonb_build_object(
      'join_request', jsonb_build_object(
        'id', join_request_row.id,
        'status', join_request_row.status,
        'responded_at', join_request_row.responded_at,
        'cancelled_at', join_request_row.cancelled_at
      ),
      'read_only', true
    );
  end if;

  update public.team_join_requests
  set status = 'CANCELLED',
      cancelled_at = now(),
      approved_membership_mode = null,
      rejection_reason = null,
      responded_at = null,
      responded_by_user_id = null,
      updated_at = now()
  where id = join_request_row.id
  returning * into join_request_row;

  perform public.archive_join_request_operational_notifications(join_request_row.id);

  return jsonb_build_object(
    'join_request', jsonb_build_object(
      'id', join_request_row.id,
      'status', join_request_row.status,
      'cancelled_at', join_request_row.cancelled_at
    )
  );
end;
$$;


ALTER FUNCTION "public"."cancel_team_join_request"("p_request_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."check_username_availability"("p_username" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare
  normalized_username text;
  username_count bigint;
  validation_error text;
begin
  normalized_username := lower(btrim(coalesce(p_username, '')));

  if normalized_username = '' then
    validation_error := 'EMPTY';
  elsif char_length(normalized_username) < 3 then
    validation_error := 'TOO_SHORT';
  elsif char_length(normalized_username) > 20 then
    validation_error := 'TOO_LONG';
  elsif normalized_username !~ '^[a-z0-9._]+$' then
    validation_error := 'INVALID_FORMAT';
  elsif public.is_reserved_username(normalized_username) then
    validation_error := 'RESERVED';
  end if;

  if validation_error is not null then
    return jsonb_build_object(
      'username', normalized_username,
      'available', false,
      'error', validation_error
    );
  end if;

  select count(*)
  into username_count
  from public.users
  where username = normalized_username;

  return jsonb_build_object(
    'username', normalized_username,
    'available', username_count = 0,
    'error', case when username_count = 0 then null else 'USERNAME_ALREADY_TAKEN' end
  );
end;
$_$;


ALTER FUNCTION "public"."check_username_availability"("p_username" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."claim_notification_push_outbox"("p_limit" integer DEFAULT 50) RETURNS TABLE("outbox_id" "uuid", "notification_id" "uuid", "recipient_user_id" "uuid", "notification_type" "text", "title" "text", "body" "text", "action_url" "text", "notification_payload" "jsonb", "outbox_payload" "jsonb", "tokens" "jsonb", "attempts" integer)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  return query
  with candidates as (
    select npo.id
    from public.notification_push_outbox npo
    where npo.status in ('PENDING', 'FAILED')
      and npo.next_attempt_at <= now()
      and npo.attempts < 5
    order by npo.created_at
    for update skip locked
    limit greatest(1, least(coalesce(p_limit, 50), 100))
  ),
  claimed as (
    update public.notification_push_outbox npo
    set status = 'PROCESSING',
        attempts = npo.attempts + 1,
        last_attempt_at = now(),
        locked_at = now(),
        updated_at = now()
    from candidates
    where npo.id = candidates.id
    returning npo.*
  )
  select
    claimed.id as outbox_id,
    n.id as notification_id,
    n.recipient_user_id,
    n.type::text as notification_type,
    n.title,
    n.body,
    n.action_url,
    n.payload as notification_payload,
    claimed.payload as outbox_payload,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', upt.id,
            'provider', upt.provider,
            'token', upt.token,
            'platform', upt.platform
          )
          order by upt.last_seen_at desc
        )
        from public.user_push_tokens upt
        where upt.user_id = n.recipient_user_id
          and upt.provider = claimed.provider
          and upt.enabled = true
      ),
      '[]'::jsonb
    ) as tokens,
    claimed.attempts
  from claimed
  join public.notifications n
    on n.id = claimed.notification_id
  order by claimed.created_at;
end;
$$;


ALTER FUNCTION "public"."claim_notification_push_outbox"("p_limit" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."cleanup_replaced_person_avatar_media_assets"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  if old.avatar_media_id is not null
     and old.avatar_media_id is distinct from new.avatar_media_id then
    delete from public.media_assets ma
    where ma.id = old.avatar_media_id
      and ma.purpose = 'USER_AVATAR'
      and not exists (
        select 1
        from public.persons p
        where p.avatar_media_id = ma.id
      );
  end if;

  return new;
end;
$$;


ALTER FUNCTION "public"."cleanup_replaced_person_avatar_media_assets"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."complete_my_profile"("p_payload" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $_$
declare
  app_user public.users%rowtype;
  app_person public.persons%rowtype;
  normalized_username text;
  normalized_display_name text;
  normalized_contact_phone text;
  avatar_upload_token_value text;
  avatar_media_row public.media_assets%rowtype;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  perform public.bootstrap_current_user();

  select *
  into app_user
  from public.users
  where id = auth.uid();

  if not found then
    raise exception 'USER_BOOTSTRAP_REQUIRED';
  end if;

  select *
  into app_person
  from public.persons
  where id = app_user.person_id;

  if not found then
    raise exception 'PERSON_NOT_FOUND';
  end if;

  normalized_username := lower(btrim(coalesce(p_payload ->> 'username', '')));
  normalized_display_name := btrim(coalesce(p_payload ->> 'display_name', ''));
  normalized_contact_phone := nullif(btrim(coalesce(p_payload ->> 'contact_phone', '')), '');
  avatar_upload_token_value := nullif(btrim(coalesce(p_payload ->> 'avatar_upload_token', '')), '');

  if normalized_username = '' then
    raise exception 'USERNAME_REQUIRED';
  end if;

  if char_length(normalized_username) < 3 then
    raise exception 'USERNAME_TOO_SHORT';
  end if;

  if char_length(normalized_username) > 20 then
    raise exception 'USERNAME_TOO_LONG';
  end if;

  if normalized_username !~ '^[a-z0-9._]+$' then
    raise exception 'USERNAME_INVALID_FORMAT';
  end if;

  if public.is_reserved_username(normalized_username) then
    raise exception 'USERNAME_RESERVED';
  end if;

  if normalized_display_name = '' then
    raise exception 'DISPLAY_NAME_REQUIRED';
  end if;

  if exists (
    select 1
    from public.users u
    where u.username = normalized_username
      and u.id <> auth.uid()
  ) then
    raise exception 'USERNAME_ALREADY_TAKEN';
  end if;

  if avatar_upload_token_value is not null then
    select *
    into avatar_media_row
    from public.media_assets
    where owner_user_id = auth.uid()
      and upload_token = avatar_upload_token_value
      and purpose = 'USER_AVATAR'
      and is_temporary = true
      and status = 'UPLOADED'
      and (expires_at is null or expires_at > now())
    order by created_at desc
    limit 1;

    if not found then
      raise exception 'USER_AVATAR_UPLOAD_INVALID';
    end if;

    update public.media_assets
    set is_temporary = false,
        expires_at = null,
        status = 'READY',
        metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object(
          'promoted_for', 'PERSON_AVATAR',
          'promoted_at', now()
        )
    where id = avatar_media_row.id;

    update public.persons
    set avatar_media_id = avatar_media_row.id,
        updated_at = now()
    where id = app_person.id;

    update public.users
    set avatar_url = avatar_media_row.public_url
    where id = app_user.id;
  end if;

  update public.users
  set username = normalized_username,
      display_name = normalized_display_name,
      contact_phone = normalized_contact_phone
  where id = auth.uid();

  return public.get_me();
end;
$_$;


ALTER FUNCTION "public"."complete_my_profile"("p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."complete_notification_push_outbox"("p_outbox_id" "uuid", "p_status" "text", "p_error_code" "text" DEFAULT NULL::"text", "p_error_message" "text" DEFAULT NULL::"text", "p_next_attempt_at" timestamp with time zone DEFAULT NULL::timestamp with time zone) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  normalized_status text := upper(nullif(btrim(coalesce(p_status, '')), ''));
  outbox_row public.notification_push_outbox%rowtype;
begin
  if normalized_status not in ('SENT', 'FAILED', 'SKIPPED') then
    raise exception 'INVALID_PUSH_OUTBOX_STATUS' using errcode = '22023';
  end if;

  update public.notification_push_outbox
  set status = normalized_status,
      sent_at = case when normalized_status = 'SENT' then now() else sent_at end,
      locked_at = null,
      error_code = nullif(btrim(coalesce(p_error_code, '')), ''),
      error_message = nullif(btrim(coalesce(p_error_message, '')), ''),
      next_attempt_at = case
        when normalized_status = 'FAILED' then coalesce(p_next_attempt_at, now() + interval '15 minutes')
        else next_attempt_at
      end,
      updated_at = now()
  where id = p_outbox_id
  returning * into outbox_row;

  if outbox_row.id is null then
    raise exception 'PUSH_OUTBOX_NOT_FOUND' using errcode = '23503';
  end if;

  return jsonb_build_object(
    'outbox_id', outbox_row.id,
    'status', outbox_row.status,
    'attempts', outbox_row.attempts
  );
end;
$$;


ALTER FUNCTION "public"."complete_notification_push_outbox"("p_outbox_id" "uuid", "p_status" "text", "p_error_code" "text", "p_error_message" "text", "p_next_attempt_at" timestamp with time zone) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."complete_start_path_choice"("p_choice" "public"."start_path_choice") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  perform public.bootstrap_current_user();

  update public.users
  set start_path_completed_at = now(),
      last_start_path_choice = p_choice
  where id = auth.uid();

  return public.get_me();
end;
$$;


ALTER FUNCTION "public"."complete_start_path_choice"("p_choice" "public"."start_path_choice") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_direct_match"("p_team_id" "uuid", "p_payload" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  opponent_row record;
  modality_value public.sport_modality;
  match_type_value public.scheduled_match_type := 'FRIENDLY';
  age_category_value public.team_squad_age_category;
  gender_category_value public.team_squad_gender_category;
  frame_count_value integer := 1;
  frame_value public.match_frame_type;
  starters_count_value integer;
  match_date_value date;
  match_time_value time;
  venue_id_value uuid;
  scheduled_row public.scheduled_matches%rowtype;
  match_row public.matches%rowtype;
  derive_schedule_value boolean := true;
  counterpart_id_value uuid;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  if not public.is_team_manager(p_team_id) then raise exception 'TEAM_MANAGER_REQUIRED' using errcode = '42501'; end if;

  match_date_value := nullif(p_payload ->> 'match_date', '')::date;
  match_time_value := nullif(p_payload ->> 'match_time', '')::time;
  modality_value := (p_payload ->> 'modality')::public.sport_modality;
  if p_payload ? 'match_type' and nullif(p_payload ->> 'match_type', '') is not null then match_type_value := (p_payload ->> 'match_type')::public.scheduled_match_type; end if;
  age_category_value := coalesce(public.normalize_schedule_age_category(p_payload ->> 'age_category'), 'ADULT'::public.team_squad_age_category);
  gender_category_value := public.resolve_schedule_gender_category(p_team_id, modality_value, age_category_value, p_payload);
  if p_payload ? 'match_frame_count' then frame_count_value := (p_payload ->> 'match_frame_count')::integer; end if;

  starters_count_value := coalesce(nullif(p_payload ->> 'starters_count', '')::integer, public.get_default_starters_count(modality_value));
  frame_value := public.normalize_match_frame_type(p_payload ->> 'frame_type', frame_count_value);
  if p_payload ? 'derive_schedule' then derive_schedule_value := coalesce((p_payload ->> 'derive_schedule')::boolean, true); end if;

  if nullif(p_payload #>> '{venue,venue_id}', '') is not null then venue_id_value := (p_payload #>> '{venue,venue_id}')::uuid;
  elsif nullif(p_payload ->> 'venue_id', '') is not null then venue_id_value := (p_payload ->> 'venue_id')::uuid; end if;

  select * into opponent_row from public.resolve_schedule_opponent(p_team_id, coalesce(p_payload -> 'opponent', '{}'::jsonb));

  if derive_schedule_value then
    insert into public.scheduled_matches (
      team_id, origin_type, opponent_type, opponent_team_id, local_opponent_id, opponent_name,
      match_date, match_time, modality, match_type, age_category, gender_category, organization_name,
      venue_id, venue_name_snapshot, venue_address_snapshot, home_match_capability_snapshot,
      match_frame_count, starters_count, status, team_visibility_at, created_by_user_id,
      confirmed_by_user_id, confirmed_at, notes
    )
    select p_team_id, 'DERIVED_FROM_MATCH', opponent_row.opponent_type, opponent_row.opponent_team_id,
      opponent_row.local_opponent_id, opponent_row.opponent_name, match_date_value,
      coalesce(match_time_value, now()::time), modality_value, match_type_value, age_category_value,
      gender_category_value, nullif(btrim(coalesce(p_payload ->> 'organization_name', '')), ''),
      venue_id_value,
      nullif(btrim(coalesce(p_payload #>> '{venue,name_snapshot}', p_payload ->> 'venue_name_snapshot', '')), ''),
      nullif(btrim(coalesce(p_payload #>> '{venue,address_snapshot}', p_payload ->> 'venue_address_snapshot', '')), ''),
      t.home_match_capability, frame_count_value, starters_count_value, 'RELEASED_TO_TEAM', now(),
      auth.uid(), auth.uid(), now(), nullif(btrim(coalesce(p_payload ->> 'notes', '')), '')
    from public.teams t where t.id = p_team_id
    returning * into scheduled_row;

    counterpart_id_value := public.sync_scheduled_match_counterpart(scheduled_row.id);
    select * into scheduled_row from public.scheduled_matches where id = scheduled_row.id;
  end if;

  insert into public.matches (
    team_id, scheduled_match_id, opponent_type, opponent_team_id, local_opponent_id, opponent_name_snapshot,
    venue_id, venue_name_snapshot, venue_address_snapshot, match_date, match_time, status, operation_phase,
    analysis_status, match_type, modality, age_category, gender_category, organization_name, starters_count,
    frame_type, home_score, opponent_score, created_by_user_id, notes
  ) values (
    p_team_id, scheduled_row.id, opponent_row.opponent_type::text::public.match_opponent_type,
    opponent_row.opponent_team_id, opponent_row.local_opponent_id, opponent_row.opponent_name,
    venue_id_value, nullif(btrim(coalesce(p_payload #>> '{venue,name_snapshot}', p_payload ->> 'venue_name_snapshot', '')), ''),
    nullif(btrim(coalesce(p_payload #>> '{venue,address_snapshot}', p_payload ->> 'venue_address_snapshot', '')), ''),
    match_date_value, match_time_value, 'DRAFT', 'READY_TO_START', 'NOT_STARTED', match_type_value,
    modality_value, age_category_value, gender_category_value,
    nullif(btrim(coalesce(p_payload ->> 'organization_name', '')), ''), starters_count_value,
    frame_value, coalesce(nullif(p_payload ->> 'home_score', '')::integer, 0),
    coalesce(nullif(p_payload ->> 'opponent_score', '')::integer, 0), auth.uid(),
    nullif(btrim(coalesce(p_payload ->> 'notes', '')), '')
  ) returning * into match_row;

  return jsonb_build_object(
    'match', to_jsonb(match_row),
    'scheduled_match', case when scheduled_row.id is null then null else to_jsonb(scheduled_row) end,
    'counterpart_scheduled_match_id', counterpart_id_value
  );
end;
$$;


ALTER FUNCTION "public"."create_direct_match"("p_team_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_match_from_scheduled_match"("p_scheduled_match_id" "uuid", "p_payload" "jsonb" DEFAULT '{}'::"jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  scheduled_row public.scheduled_matches%rowtype;
  frame_value public.match_frame_type;
  match_row public.matches%rowtype;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  select * into scheduled_row from public.scheduled_matches where id = p_scheduled_match_id for update;
  if not found then raise exception 'SCHEDULED_MATCH_NOT_FOUND' using errcode = '23503'; end if;
  if not public.is_team_manager(scheduled_row.team_id) then raise exception 'TEAM_MANAGER_REQUIRED' using errcode = '42501'; end if;
  if scheduled_row.status = 'CANCELLED' then raise exception 'SCHEDULED_MATCH_CANCELLED' using errcode = '23514'; end if;

  frame_value := public.normalize_match_frame_type(p_payload ->> 'frame_type', scheduled_row.match_frame_count);

  insert into public.matches (
    team_id, scheduled_match_id, opponent_type, opponent_team_id, local_opponent_id, opponent_name_snapshot,
    venue_id, venue_name_snapshot, venue_address_snapshot, match_date, match_time, status, operation_phase,
    analysis_status, match_type, modality, age_category, gender_category, organization_name, starters_count,
    frame_type, created_by_user_id, notes
  ) values (
    scheduled_row.team_id, scheduled_row.id, scheduled_row.opponent_type::text::public.match_opponent_type,
    scheduled_row.opponent_team_id, scheduled_row.local_opponent_id, scheduled_row.opponent_name,
    scheduled_row.venue_id, scheduled_row.venue_name_snapshot, scheduled_row.venue_address_snapshot,
    scheduled_row.match_date, scheduled_row.match_time, 'DRAFT', 'READY_TO_START', 'NOT_STARTED',
    scheduled_row.match_type, scheduled_row.modality, scheduled_row.age_category, scheduled_row.gender_category,
    scheduled_row.organization_name, scheduled_row.starters_count, frame_value, auth.uid(),
    nullif(btrim(coalesce(p_payload ->> 'notes', '')), '')
  ) returning * into match_row;

  return jsonb_build_object('match', to_jsonb(match_row));
end;
$$;


ALTER FUNCTION "public"."create_match_from_scheduled_match"("p_scheduled_match_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_notification"("p_recipient_user_id" "uuid", "p_type" "public"."notification_type", "p_title" "text", "p_body" "text" DEFAULT NULL::"text", "p_action_url" "text" DEFAULT NULL::"text", "p_payload" "jsonb" DEFAULT '{}'::"jsonb") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  notification_id uuid;
begin
  insert into public.notifications (
    recipient_user_id,
    type,
    title,
    body,
    action_url,
    payload
  )
  values (
    p_recipient_user_id,
    p_type,
    btrim(p_title),
    nullif(btrim(coalesce(p_body, '')), ''),
    nullif(btrim(coalesce(p_action_url, '')), ''),
    coalesce(p_payload, '{}'::jsonb)
  )
  returning id into notification_id;

  perform public.enqueue_notification_push(notification_id);

  return notification_id;
end;
$$;


ALTER FUNCTION "public"."create_notification"("p_recipient_user_id" "uuid", "p_type" "public"."notification_type", "p_title" "text", "p_body" "text", "p_action_url" "text", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_person_claim_request"("p_source_team_member_id" "uuid", "p_source_team_player_id" "uuid" DEFAULT NULL::"uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  app_user public.users%rowtype;
  requester_person public.persons%rowtype;
  source_member public.team_members%rowtype;
  source_person public.persons%rowtype;
  source_player public.players%rowtype;
  source_team_player public.team_players%rowtype;
  team_row public.teams%rowtype;
  claim_request public.person_claim_requests%rowtype;
  source_summary jsonb;
  requester_snapshot jsonb;
  source_snapshot jsonb;
  claim_mode_value public.person_claim_mode;
  recipient record;
  notification_id_value uuid;
  recipient_count integer := 0;
  target_description text;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  perform public.bootstrap_current_user();

  select * into app_user
  from public.users
  where id = auth.uid();

  if app_user.id is null or app_user.person_id is null then
    raise exception 'USER_PERSON_NOT_FOUND';
  end if;

  select * into requester_person
  from public.persons
  where id = app_user.person_id;

  select * into source_member
  from public.team_members
  where id = p_source_team_member_id;

  if source_member.id is null then
    raise exception 'SOURCE_TEAM_MEMBER_NOT_FOUND';
  end if;

  if source_member.membership_status <> 'ACTIVE' or source_member.merge_status <> 'ACTIVE' then
    raise exception 'SOURCE_TEAM_MEMBER_NOT_AVAILABLE';
  end if;

  if source_member.person_id = app_user.person_id then
    raise exception 'CANNOT_CLAIM_OWN_PERSON';
  end if;

  select * into source_person
  from public.persons
  where id = source_member.person_id;

  if source_person.id is null or source_person.merge_status <> 'ACTIVE' then
    raise exception 'SOURCE_PERSON_NOT_AVAILABLE';
  end if;

  select * into team_row
  from public.teams
  where id = source_member.team_id;

  if team_row.id is null then
    raise exception 'TEAM_NOT_FOUND';
  end if;

  if p_source_team_player_id is not null then
    select * into source_team_player
    from public.team_players
    where id = p_source_team_player_id;

    if source_team_player.id is null then
      raise exception 'SOURCE_TEAM_PLAYER_NOT_FOUND';
    end if;

    if source_team_player.team_member_id <> source_member.id or source_team_player.status <> 'ACTIVE' then
      raise exception 'SOURCE_TEAM_PLAYER_NOT_AVAILABLE';
    end if;

    select * into source_player
    from public.players
    where id = source_team_player.player_id;

    if source_player.id is null or source_player.merge_status <> 'ACTIVE' then
      raise exception 'SOURCE_PLAYER_NOT_AVAILABLE';
    end if;
  else
    select tp.* into source_team_player
    from public.team_players tp
    where tp.team_member_id = source_member.id
      and tp.status = 'ACTIVE'
    order by tp.created_at
    limit 1;

    if source_team_player.id is not null then
      select * into source_player
      from public.players
      where id = source_team_player.player_id;
    end if;
  end if;

  source_summary := public.get_person_claim_source_summary(source_member.id);

  claim_mode_value := case
    when source_player.id is not null then 'MERGE_OPERATIONAL_PLAYER'::public.person_claim_mode
    else 'CLAIM_PERSON_ONLY'::public.person_claim_mode
  end;

  requester_snapshot := public.build_person_claim_person_snapshot(app_user.person_id, app_user.id);
  source_snapshot := coalesce(public.build_person_claim_person_snapshot(source_person.id, null), '{}'::jsonb)
    || jsonb_build_object(
      'source_summary', source_summary,
      'team_id', team_row.id,
      'team_name', team_row.name
    );

  insert into public.person_claim_requests (
    team_id,
    requester_user_id,
    requester_person_id,
    source_person_id,
    source_player_id,
    source_team_member_id,
    source_team_player_id,
    claim_mode,
    requester_snapshot,
    source_snapshot
  )
  values (
    team_row.id,
    app_user.id,
    app_user.person_id,
    source_person.id,
    source_player.id,
    source_member.id,
    source_team_player.id,
    claim_mode_value,
    requester_snapshot,
    source_snapshot
  )
  returning * into claim_request;

  target_description := coalesce(source_snapshot ->> 'display_name', source_person.nickname, 'historico solicitado');

  for recipient in
    select distinct approver.user_id, approver.role
    from (
      select utr.user_id, utr.role
      from public.user_team_roles utr
      where utr.team_id = team_row.id
        and utr.revoked_at is null
        and (
          (
            coalesce((source_summary ->> 'is_director')::boolean, false)
            and utr.role = 'PRESIDENT'
          )
          or (
            not coalesce((source_summary ->> 'is_director')::boolean, false)
            and utr.role in ('DIRECTOR', 'PRESIDENT')
          )
        )
    ) approver
    where approver.user_id <> app_user.id
  loop
    notification_id_value := public.create_notification(
      recipient.user_id,
      'TEAM_PERSON_CLAIM_REQUEST_CREATED',
      'Solicitacao de historico',
      coalesce(requester_snapshot ->> 'display_name', 'Uma pessoa') || ' solicitou o historico de ' || target_description || ' em ' || team_row.name || '.',
      '/notifications?person_claim_request_id=' || claim_request.id::text,
      jsonb_build_object(
        'team_id', team_row.id,
        'team_name', team_row.name,
        'person_claim_request_id', claim_request.id,
        'requester_user_id', app_user.id,
        'requester_person_id', app_user.person_id,
        'source_person_id', source_person.id,
        'source_player_id', source_player.id,
        'source_team_member_id', source_member.id,
        'source_team_player_id', source_team_player.id,
        'claim_mode', claim_mode_value,
        'notification_context', 'TEAM_PERSON_CLAIM_REQUEST_CREATED'
      )
    );

    insert into public.person_claim_request_notifications (
      claim_request_id,
      notification_id,
      recipient_user_id,
      recipient_role
    )
    values (
      claim_request.id,
      notification_id_value,
      recipient.user_id,
      recipient.role
    )
    on conflict (claim_request_id, recipient_user_id) do nothing;

    recipient_count := recipient_count + 1;
  end loop;

  if recipient_count = 0 then
    raise exception 'PERSON_CLAIM_APPROVER_NOT_FOUND';
  end if;

  return jsonb_build_object(
    'claim_request', jsonb_build_object(
      'id', claim_request.id,
      'team_id', claim_request.team_id,
      'status', claim_request.status,
      'claim_mode', claim_request.claim_mode,
      'requested_at', claim_request.requested_at,
      'source_person_id', claim_request.source_person_id,
      'source_player_id', claim_request.source_player_id,
      'source_team_member_id', claim_request.source_team_member_id,
      'source_team_player_id', claim_request.source_team_player_id
    ),
    'routing', jsonb_build_object(
      'recipient_count', recipient_count,
      'sent_to', case
        when coalesce((source_summary ->> 'is_director')::boolean, false) then 'PRESIDENT'
        else 'DIRECTORS'
      end
    )
  );
end;
$$;


ALTER FUNCTION "public"."create_person_claim_request"("p_source_team_member_id" "uuid", "p_source_team_player_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_scheduled_match"("p_team_id" "uuid", "p_payload" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  opponent_row record;
  modality_value public.sport_modality;
  match_type_value public.scheduled_match_type := 'FRIENDLY';
  age_category_value public.team_squad_age_category;
  gender_category_value public.team_squad_gender_category;
  status_value public.scheduled_match_status := 'PLANNED';
  frame_count_value integer := 1;
  starters_count_value integer;
  visibility_at_value timestamptz;
  confirmed_at_value timestamptz;
  match_date_value date;
  match_time_value time;
  venue_id_value uuid;
  home_capability_value public.home_match_capability;
  scheduled_row public.scheduled_matches%rowtype;
  counterpart_id_value uuid;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  if not public.is_team_manager(p_team_id) then raise exception 'TEAM_MANAGER_REQUIRED' using errcode = '42501'; end if;

  match_date_value := nullif(p_payload ->> 'match_date', '')::date;
  match_time_value := nullif(p_payload ->> 'match_time', '')::time;
  modality_value := (p_payload ->> 'modality')::public.sport_modality;

  if p_payload ? 'match_type' and nullif(p_payload ->> 'match_type', '') is not null then
    match_type_value := (p_payload ->> 'match_type')::public.scheduled_match_type;
  end if;

  if p_payload ? 'age_category' and nullif(p_payload ->> 'age_category', '') is not null then
    age_category_value := public.normalize_schedule_age_category(p_payload ->> 'age_category');
  else
    age_category_value := 'ADULT'::public.team_squad_age_category;
  end if;

  gender_category_value := public.resolve_schedule_gender_category(p_team_id, modality_value, age_category_value, p_payload);

  if p_payload ? 'match_frame_count' then frame_count_value := (p_payload ->> 'match_frame_count')::integer; end if;
  if frame_count_value not in (1, 2) then raise exception 'INVALID_MATCH_FRAME_COUNT' using errcode = '23514'; end if;

  starters_count_value := coalesce(nullif(p_payload ->> 'starters_count', '')::integer, public.get_default_starters_count(modality_value));
  if starters_count_value <= 0 then raise exception 'INVALID_STARTERS_COUNT' using errcode = '23514'; end if;

  if p_payload ? 'visibility' and nullif(p_payload #>> '{visibility,status}', '') is not null then
    status_value := (p_payload #>> '{visibility,status}')::public.scheduled_match_status;
  elsif p_payload ? 'status' and nullif(p_payload ->> 'status', '') is not null then
    status_value := (p_payload ->> 'status')::public.scheduled_match_status;
  end if;

  visibility_at_value := nullif(coalesce(p_payload #>> '{visibility,team_visibility_at}', p_payload ->> 'team_visibility_at'), '')::timestamptz;
  if status_value in ('CONFIRMED_INTERNAL', 'RELEASED_TO_TEAM') then
    visibility_at_value := coalesce(visibility_at_value, now());
    confirmed_at_value := now();
  end if;

  if nullif(p_payload #>> '{venue,venue_id}', '') is not null then venue_id_value := (p_payload #>> '{venue,venue_id}')::uuid;
  elsif nullif(p_payload ->> 'venue_id', '') is not null then venue_id_value := (p_payload ->> 'venue_id')::uuid; end if;

  select t.home_match_capability into home_capability_value from public.teams t where t.id = p_team_id;
  if home_capability_value is null then raise exception 'TEAM_NOT_FOUND' using errcode = '23503'; end if;

  select * into opponent_row from public.resolve_schedule_opponent(p_team_id, coalesce(p_payload -> 'opponent', '{}'::jsonb));

  insert into public.scheduled_matches (
    team_id, origin_type, opponent_type, opponent_team_id, local_opponent_id, opponent_name,
    match_date, match_time, modality, match_type, age_category, gender_category, organization_name,
    venue_id, venue_name_snapshot, venue_address_snapshot, home_match_capability_snapshot,
    match_frame_count, starters_count, status, team_visibility_at, publish_match_announcement,
    announcement_publish_at, announcement_platforms, created_by_user_id, confirmed_by_user_id,
    confirmed_at, notes
  ) values (
    p_team_id, 'PLANNED', opponent_row.opponent_type, opponent_row.opponent_team_id, opponent_row.local_opponent_id, opponent_row.opponent_name,
    match_date_value, match_time_value, modality_value, match_type_value, age_category_value, gender_category_value,
    nullif(btrim(coalesce(p_payload ->> 'organization_name', '')), ''), venue_id_value,
    nullif(btrim(coalesce(p_payload #>> '{venue,name_snapshot}', p_payload ->> 'venue_name_snapshot', '')), ''),
    nullif(btrim(coalesce(p_payload #>> '{venue,address_snapshot}', p_payload ->> 'venue_address_snapshot', '')), ''),
    home_capability_value, frame_count_value, starters_count_value, status_value, visibility_at_value,
    coalesce((p_payload #>> '{announcement,publish_match_announcement}')::boolean, false),
    nullif(p_payload #>> '{announcement,announcement_publish_at}', '')::timestamptz,
    coalesce(p_payload #> '{announcement,platforms}', '[]'::jsonb),
    auth.uid(), case when confirmed_at_value is null then null else auth.uid() end,
    confirmed_at_value, nullif(btrim(coalesce(p_payload ->> 'notes', '')), '')
  ) returning * into scheduled_row;

  counterpart_id_value := public.sync_scheduled_match_counterpart(scheduled_row.id);

  select * into scheduled_row from public.scheduled_matches where id = scheduled_row.id;
  return jsonb_build_object('scheduled_match', to_jsonb(scheduled_row), 'counterpart_scheduled_match_id', counterpart_id_value);
end;
$$;


ALTER FUNCTION "public"."create_scheduled_match"("p_team_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_team"("p_payload" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  app_user public.users%rowtype;
  team_id_value uuid;
  venue_id_value uuid;
  crest_media_id_value uuid;
  base_slug text;
  final_slug text;
  suffix integer := 0;
  modality_value text;
  social_key text;
  social_payload jsonb;
  primary_venue_payload jsonb;
  founded_year_value smallint;
  founded_month_value smallint;
  founded_day_value smallint;
  team_latitude_value numeric;
  team_longitude_value numeric;
  team_geocode_precision_value text;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  perform public.bootstrap_current_user();
  select * into app_user from public.users where id = auth.uid();

  if nullif(btrim(coalesce(p_payload ->> 'name', '')), '') is null then
    raise exception 'TEAM_NAME_REQUIRED';
  end if;

  founded_year_value := nullif(p_payload ->> 'founded_year', '')::smallint;
  founded_month_value := nullif(p_payload ->> 'founded_month', '')::smallint;
  founded_day_value := nullif(p_payload ->> 'founded_day', '')::smallint;

  if founded_month_value is not null and founded_year_value is null then
    raise exception 'TEAM_FOUNDATION_YEAR_REQUIRED';
  end if;

  if founded_day_value is not null and founded_month_value is null then
    raise exception 'TEAM_FOUNDATION_MONTH_REQUIRED';
  end if;

  if founded_year_value is not null and (founded_year_value < 1800 or founded_year_value > 2100) then
    raise exception 'TEAM_FOUNDATION_YEAR_INVALID';
  end if;

  if founded_month_value is not null and (founded_month_value < 1 or founded_month_value > 12) then
    raise exception 'TEAM_FOUNDATION_MONTH_INVALID';
  end if;

  if founded_day_value is not null and (founded_day_value < 1 or founded_day_value > 31) then
    raise exception 'TEAM_FOUNDATION_DAY_INVALID';
  end if;

  if nullif(p_payload ->> 'crest_upload_token', '') is not null then
    select id into crest_media_id_value
    from public.media_assets
    where upload_token = p_payload ->> 'crest_upload_token'
      and owner_user_id = auth.uid()
      and purpose = 'TEAM_CREST'
      and is_temporary = true
      and consumed_at is null
      and (expires_at is null or expires_at > now())
      and status in ('TEMPORARY', 'UPLOADED')
    limit 1;

    if crest_media_id_value is null then
      raise exception 'TEAM_CREST_UPLOAD_INVALID';
    end if;
  end if;

  primary_venue_payload := p_payload -> 'primary_venue';

  -- Geolocalizacao do time: coordenadas do payload ou da quadra principal.
  team_latitude_value := coalesce(
    nullif(p_payload ->> 'latitude', '')::numeric,
    nullif(primary_venue_payload ->> 'latitude', '')::numeric
  );
  team_longitude_value := coalesce(
    nullif(p_payload ->> 'longitude', '')::numeric,
    nullif(primary_venue_payload ->> 'longitude', '')::numeric
  );

  if team_latitude_value is null or team_longitude_value is null then
    team_latitude_value := null;
    team_longitude_value := null;
    team_geocode_precision_value := null;
  elsif upper(coalesce(p_payload ->> 'geocode_precision', '')) in ('CITY', 'DISTRICT', 'VENUE') then
    team_geocode_precision_value := upper(p_payload ->> 'geocode_precision');
  elsif jsonb_typeof(primary_venue_payload) = 'object' and nullif(primary_venue_payload ->> 'name', '') is not null then
    team_geocode_precision_value := 'VENUE';
  elsif nullif(coalesce(p_payload ->> 'region_district', p_payload ->> 'region_zone'), '') is not null then
    team_geocode_precision_value := 'DISTRICT';
  else
    team_geocode_precision_value := 'CITY';
  end if;
  if jsonb_typeof(primary_venue_payload) = 'object' and nullif(primary_venue_payload ->> 'name', '') is not null then
    insert into public.venues (
      name,
      created_by_user_id,
      region_state,
      region_city,
      region_zone,
      address_line,
      address_number,
      address_district,
      postal_code,
      latitude,
      longitude,
      external_place_provider,
      external_place_id
    )
    values (
      primary_venue_payload ->> 'name',
      auth.uid(),
      primary_venue_payload ->> 'region_state',
      primary_venue_payload ->> 'region_city',
      primary_venue_payload ->> 'region_zone',
      primary_venue_payload ->> 'address_line',
      primary_venue_payload ->> 'address_number',
      primary_venue_payload ->> 'address_district',
      primary_venue_payload ->> 'postal_code',
      nullif(primary_venue_payload ->> 'latitude', '')::numeric,
      nullif(primary_venue_payload ->> 'longitude', '')::numeric,
      primary_venue_payload ->> 'external_place_provider',
      primary_venue_payload ->> 'external_place_id'
    )
    returning id into venue_id_value;
  end if;

  base_slug := public.make_slug(p_payload ->> 'name');
  final_slug := base_slug;

  while exists (select 1 from public.teams where slug = final_slug) loop
    suffix := suffix + 1;
    final_slug := base_slug || '-' || suffix::text;
  end loop;

  insert into public.teams (
    name,
    slug,
    crest_media_id,
    founded_year,
    founded_month,
    founded_day,
    first_color,
    second_color,
    third_color,
    home_match_capability,
    region_state,
    region_city,
    region_zone,
    region_district,
    latitude,
    longitude,
    geocode_precision,
    geocoded_at,
    primary_venue_id,
    created_by_user_id
  )
  values (
    btrim(p_payload ->> 'name'),
    final_slug,
    crest_media_id_value,
    founded_year_value,
    founded_month_value,
    founded_day_value,
    coalesce(p_payload #>> '{colors,first_color}', p_payload ->> 'first_color'),
    coalesce(p_payload #>> '{colors,second_color}', p_payload ->> 'second_color'),
    coalesce(p_payload #>> '{colors,third_color}', p_payload ->> 'third_color'),
    coalesce(nullif(p_payload ->> 'home_match_capability', '')::public.home_match_capability, 'NOT_DEFINED_YET'),
    p_payload ->> 'region_state',
    p_payload ->> 'region_city',
    p_payload ->> 'region_zone',
    nullif(btrim(coalesce(p_payload ->> 'region_district', p_payload ->> 'region_zone')), ''),
    team_latitude_value,
    team_longitude_value,
    team_geocode_precision_value,
    case when team_latitude_value is not null then now() else null end,
    venue_id_value,
    auth.uid()
  )
  returning id into team_id_value;

  if venue_id_value is not null then
    update public.venues
    set owner_team_id = team_id_value
    where id = venue_id_value;
  end if;

  if crest_media_id_value is not null then
    update public.media_assets
    set status = 'READY',
        is_temporary = false,
        consumed_at = now(),
        metadata = metadata || jsonb_build_object('team_id', team_id_value)
    where id = crest_media_id_value;
  end if;

  insert into public.team_members (team_id, person_id, membership_status, joined_at, created_by_user_id)
  values (team_id_value, app_user.person_id, 'ACTIVE', now(), auth.uid());

  insert into public.user_team_roles (user_id, team_id, role, granted_by_user_id)
  values (auth.uid(), team_id_value, 'PRESIDENT', auth.uid());

  insert into public.team_settings (team_id, default_language_mode)
  values (team_id_value, 'VARZEA');

  if jsonb_typeof(p_payload -> 'modalities') = 'array' then
    for modality_value in select jsonb_array_elements_text(p_payload -> 'modalities')
    loop
      insert into public.team_modalities (team_id, modality, created_by_user_id)
      values (team_id_value, modality_value::public.sport_modality, auth.uid())
      on conflict (team_id, modality) do nothing;
    end loop;
  end if;

  if jsonb_typeof(p_payload -> 'social_accounts') = 'object' then
    for social_key, social_payload in select key, value from jsonb_each(p_payload -> 'social_accounts')
    loop
      if upper(social_key) in ('YOUTUBE', 'INSTAGRAM', 'TIKTOK') then
        insert into public.team_social_connections (
          team_id,
          platform,
          handle,
          channel_url,
          connection_status,
          created_by_user_id
        )
        values (
          team_id_value,
          upper(social_key)::public.social_platform,
          social_payload ->> 'handle',
          social_payload ->> 'channel_url',
          'PENDING',
          auth.uid()
        )
        on conflict (team_id, platform)
        do update set
          handle = excluded.handle,
          channel_url = excluded.channel_url,
          updated_at = now();
      end if;
    end loop;
  elsif jsonb_typeof(p_payload -> 'social_accounts') = 'array' then
    for social_payload in select value from jsonb_array_elements(p_payload -> 'social_accounts')
    loop
      if upper(coalesce(social_payload ->> 'platform', '')) in ('YOUTUBE', 'INSTAGRAM', 'TIKTOK') then
        insert into public.team_social_connections (
          team_id,
          platform,
          handle,
          channel_url,
          connection_status,
          created_by_user_id
        )
        values (
          team_id_value,
          upper(social_payload ->> 'platform')::public.social_platform,
          social_payload ->> 'handle',
          social_payload ->> 'channel_url',
          'PENDING',
          auth.uid()
        )
        on conflict (team_id, platform)
        do update set
          handle = excluded.handle,
          channel_url = excluded.channel_url,
          updated_at = now();
      end if;
    end loop;
  end if;

  return (
    select jsonb_build_object(
      'team', jsonb_build_object(
        'id', t.id,
        'name', t.name,
        'slug', t.slug,
        'crest_media_id', t.crest_media_id,
        'crest_url', ma.public_url,
        'founded_day', t.founded_day,
        'founded_month', t.founded_month,
        'founded_year', t.founded_year,
        'modalities', coalesce((
          select jsonb_agg(tm.modality order by tm.modality)
          from public.team_modalities tm
          where tm.team_id = t.id
        ), '[]'::jsonb),
        'home_match_capability', t.home_match_capability,
        'region_state', t.region_state,
        'region_city', t.region_city,
        'region_zone', t.region_zone,
        'region_district', t.region_district,
        'latitude', t.latitude,
        'longitude', t.longitude,
        'geocode_precision', t.geocode_precision,
        'primary_venue_id', t.primary_venue_id,
        'colors', jsonb_build_object(
          'first_color', t.first_color,
          'second_color', t.second_color,
          'third_color', t.third_color
        )
      ),
      'membership', jsonb_build_object(
        'role', 'PRESIDENT',
        'team_member_id', (
          select id from public.team_members
          where team_id = t.id and person_id = app_user.person_id and membership_status = 'ACTIVE'
          limit 1
        )
      )
    )
    from public.teams t
    left join public.media_assets ma on ma.id = t.crest_media_id
    where t.id = team_id_value
  );
end;
$$;


ALTER FUNCTION "public"."create_team"("p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_team_join_request"("p_team_id" "uuid", "p_source_context" "public"."join_request_source" DEFAULT NULL::"public"."join_request_source") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  app_user public.users%rowtype;
  requester_person public.persons%rowtype;
  team_row public.teams%rowtype;
  join_request_row public.team_join_requests%rowtype;
  manager_user_id uuid;
  requester_display_name text;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  perform public.bootstrap_current_user();

  select * into app_user
  from public.users
  where id = auth.uid();

  select * into requester_person
  from public.persons
  where id = app_user.person_id;

  select * into team_row
  from public.teams
  where id = p_team_id;

  if not found then
    raise exception 'TEAM_NOT_FOUND';
  end if;

  if exists (
    select 1
    from public.team_members tm
    where tm.team_id = p_team_id
      and tm.person_id = app_user.person_id
      and tm.membership_status = 'ACTIVE'
  ) then
    raise exception 'TEAM_MEMBER_ALREADY_EXISTS';
  end if;

  if exists (
    select 1
    from public.team_join_requests jr
    where jr.team_id = p_team_id
      and jr.requester_user_id = auth.uid()
      and jr.status = 'PENDING'
  ) then
    raise exception 'TEAM_JOIN_REQUEST_ALREADY_PENDING';
  end if;

  insert into public.team_join_requests (
    team_id,
    requester_user_id,
    status,
    source_context,
    requested_at
  )
  values (
    p_team_id,
    auth.uid(),
    'PENDING',
    p_source_context,
    now()
  )
  returning * into join_request_row;

  requester_display_name := coalesce(
    nullif(btrim(coalesce(app_user.display_name, '')), ''),
    nullif(btrim(coalesce(requester_person.full_name, '')), ''),
    requester_person.nickname,
    'Uma pessoa'
  );

  for manager_user_id in
    select distinct utr.user_id
    from public.user_team_roles utr
    where utr.team_id = p_team_id
      and utr.role in ('DIRECTOR', 'PRESIDENT')
      and utr.revoked_at is null
      and utr.user_id <> auth.uid()
  loop
    perform public.create_notification(
      manager_user_id,
      'TEAM_JOIN_REQUEST_CREATED',
      'Nova solicitacao para entrar no time',
      requester_display_name || ' quer entrar em ' || team_row.name || '.',
      '/notifications?join_request_id=' || join_request_row.id::text,
      jsonb_build_object(
        'team_id', team_row.id,
        'team_name', team_row.name,
        'join_request_id', join_request_row.id,
        'requester_user_id', app_user.id,
        'requester_display_name', requester_display_name,
        'notification_context', 'TEAM_JOIN_REQUEST_CREATED'
      )
    );
  end loop;

  return jsonb_build_object(
    'join_request', jsonb_build_object(
      'id', join_request_row.id,
      'team_id', join_request_row.team_id,
      'requester_user_id', join_request_row.requester_user_id,
      'status', join_request_row.status,
      'requested_at', join_request_row.requested_at,
      'source_context', join_request_row.source_context
    ),
    'team_summary', jsonb_build_object(
      'team_id', team_row.id,
      'name', team_row.name,
      'crest_url', (
        select ma.public_url
        from public.media_assets ma
        where ma.id = team_row.crest_media_id
      )
    )
  );
end;
$$;


ALTER FUNCTION "public"."create_team_join_request"("p_team_id" "uuid", "p_source_context" "public"."join_request_source") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_team_roster_quick_person"("p_team_id" "uuid", "p_payload" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare
  current_user_id uuid := auth.uid();
  selected_person_id_value uuid := nullif(btrim(coalesce(p_payload ->> 'selected_person_id', '')), '')::uuid;
  selected_player_id_value uuid := nullif(btrim(coalesce(p_payload ->> 'selected_player_id', '')), '')::uuid;
  add_as_player_value boolean := coalesce((p_payload ->> 'add_as_player')::boolean, false);
  add_as_committee_value boolean := coalesce((p_payload ->> 'add_as_committee')::boolean, false);
  add_as_director_value boolean := coalesce((p_payload ->> 'add_as_director')::boolean, false);
  dominant_foot_value text := nullif(btrim(coalesce(p_payload ->> 'dominant_foot', '')), '');
  gender_value text := nullif(btrim(coalesce(p_payload ->> 'gender', '')), '');
  effective_gender text;
  context_payload jsonb;
  context_modality text;
  context_default_frame_type text;
  context_position_codes jsonb;
  context_squad_ids uuid[] := array[]::uuid[];
  requested_squad_id uuid;
  invalid_squad_count integer := 0;
  invalid_position_count integer := 0;
  frame_assignment_id uuid;
  jersey_number_text text;
  jersey_number smallint;
  staff_role_value public.team_role;
  staff_squad_ids uuid[] := array[]::uuid[];
  person_row public.persons%rowtype;
  player_row public.players%rowtype;
  team_member_row public.team_members%rowtype;
  team_player_row public.team_players%rowtype;
begin
  if selected_person_id_value is null then
    return public.create_team_roster_quick_person_core_20260821_candidate_identity(p_team_id, p_payload);
  end if;

  if current_user_id is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  if not public.is_team_manager(p_team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED'
      using errcode = '42501';
  end if;

  select * into person_row
  from public.persons
  where id = selected_person_id_value;

  if not found then
    raise exception 'PERSON_NOT_FOUND'
      using errcode = '23514';
  end if;

  if exists (
    select 1
    from public.team_members tm
    where tm.team_id = p_team_id
      and tm.person_id = person_row.id
      and tm.membership_status = 'ACTIVE'
  ) then
    raise exception 'TEAM_MEMBER_ALREADY_LINKED'
      using errcode = '23505';
  end if;

  if selected_player_id_value is not null then
    select * into player_row
    from public.players
    where id = selected_player_id_value
      and person_id = person_row.id;

    if not found then
      raise exception 'PLAYER_NOT_FOUND'
        using errcode = '23514';
    end if;
  end if;

  effective_gender := coalesce(person_row.gender::text, gender_value);

  if add_as_player_value and effective_gender not in ('MALE', 'FEMALE') then
    raise exception 'PLAYER_PERSON_GENDER_REQUIRED'
      using errcode = '23514';
  end if;

  if person_row.gender is null and gender_value in ('MALE', 'FEMALE', 'NON_BINARY', 'NOT_INFORMED') then
    update public.persons
    set gender = gender_value::public.person_gender,
        updated_at = now()
    where id = person_row.id
    returning * into person_row;
  end if;

  insert into public.team_members (
    team_id,
    person_id,
    membership_status,
    joined_at,
    created_by_user_id
  )
  values (
    p_team_id,
    person_row.id,
    'ACTIVE',
    now(),
    current_user_id
  )
  returning * into team_member_row;

  if add_as_player_value then
    if player_row.id is null then
      insert into public.players (
        person_id,
        dominant_foot
      )
      values (
        person_row.id,
        case dominant_foot_value
          when 'RIGHT' then 'RIGHT'::public.dominant_foot
          when 'LEFT' then 'LEFT'::public.dominant_foot
          when 'BOTH' then 'AMBIDEXTROUS'::public.dominant_foot
          when 'AMBIDEXTROUS' then 'AMBIDEXTROUS'::public.dominant_foot
          else null
        end
      )
      on conflict (person_id)
      do update set person_id = excluded.person_id
      returning * into player_row;
    end if;

    insert into public.team_players (
      team_member_id,
      player_id,
      status,
      joined_at
    )
    values (
      team_member_row.id,
      player_row.id,
      'ACTIVE',
      now()
    )
    returning * into team_player_row;

    if jsonb_typeof(p_payload -> 'sport_contexts') = 'array' then
      for context_payload in select value from jsonb_array_elements(p_payload -> 'sport_contexts')
      loop
        context_modality := nullif(btrim(coalesce(context_payload ->> 'modality', '')), '');
        context_default_frame_type := coalesce(nullif(btrim(coalesce(context_payload ->> 'default_frame_type', '')), ''), 'UNASSIGNED');
        context_position_codes := coalesce(context_payload -> 'position_codes', '[]'::jsonb);
        jersey_number_text := nullif(btrim(coalesce(context_payload ->> 'default_jersey_number', '')), '');
        jersey_number := null;
        context_squad_ids := array[]::uuid[];

        if context_modality is null then
          continue;
        end if;

        if context_default_frame_type not in ('FIRST_FRAME', 'SECOND_FRAME') then
          context_default_frame_type := 'FIRST_FRAME';
        end if;

        insert into public.team_player_frame_defaults (
          team_id,
          player_id,
          modality,
          default_frame_type,
          created_by_user_id
        )
        values (
          p_team_id,
          player_row.id,
          context_modality::public.sport_modality,
          context_default_frame_type::public.default_frame_type,
          current_user_id
        )
        on conflict (team_id, player_id, modality)
        do update set
          default_frame_type = excluded.default_frame_type,
          updated_at = now();

        if jsonb_typeof(context_payload -> 'squad_ids') = 'array' then
          select coalesce(array_agg(value::uuid), array[]::uuid[])
            into context_squad_ids
          from jsonb_array_elements_text(context_payload -> 'squad_ids') as value;
        end if;

        if coalesce(array_length(context_squad_ids, 1), 0) = 0 then
          select coalesce(array_agg(ts.id), array[]::uuid[])
            into context_squad_ids
          from public.team_squads ts
          where ts.team_id = p_team_id
            and ts.modality = context_modality::public.sport_modality
            and ts.status = 'ACTIVE'
            and ts.gender_category in ('MALE', 'FEMALE')
            and ts.gender_category::text = effective_gender;
        end if;

        select count(*)
          into invalid_squad_count
        from unnest(context_squad_ids) as requested_squad_id
        left join public.team_squads ts
          on ts.id = requested_squad_id
         and ts.team_id = p_team_id
         and ts.modality = context_modality::public.sport_modality
         and ts.status = 'ACTIVE'
         and ts.gender_category in ('MALE', 'FEMALE')
         and ts.gender_category::text = effective_gender
        where ts.id is null;

        if invalid_squad_count > 0 then
          raise exception 'TEAM_SQUAD_INVALID_FOR_PLAYER_GENDER'
            using errcode = '23514';
        end if;

        insert into public.team_squad_players (
          team_squad_id,
          team_player_id,
          status,
          joined_at,
          created_by_user_id
        )
        select
          requested_squad_id,
          team_player_row.id,
          'ACTIVE',
          now(),
          current_user_id
        from unnest(context_squad_ids) as requested_squad_id
        where not exists (
          select 1
          from public.team_squad_players tsp
          where tsp.team_squad_id = requested_squad_id
            and tsp.team_player_id = team_player_row.id
            and tsp.status = 'ACTIVE'
        );

        if jsonb_typeof(context_position_codes) <> 'array' then
          raise exception 'PLAYER_FRAME_POSITION_INVALID'
            using errcode = '23514';
        end if;

        if jsonb_array_length(context_position_codes) > 0 then
          insert into public.player_positions (
            player_id,
            modality_position_id
          )
          select
            player_row.id,
            mp.id
          from public.modality_positions mp
          where mp.modality = context_modality::public.sport_modality
            and mp.code in (
              select jsonb_array_elements_text(context_position_codes)
            )
            and mp.is_active = true
          on conflict do nothing;
        end if;

        if jersey_number_text is not null then
          if jersey_number_text !~ '^[0-9]+$' then
            raise exception 'TEAM_SQUAD_PLAYER_FRAME_JERSEY_NUMBER_INVALID'
              using errcode = '23514';
          end if;

          jersey_number := jersey_number_text::smallint;

          if jersey_number <= 0 or jersey_number > 999 then
            raise exception 'TEAM_SQUAD_PLAYER_FRAME_JERSEY_NUMBER_INVALID'
              using errcode = '23514';
          end if;
        end if;

        foreach requested_squad_id in array context_squad_ids
        loop
          select count(*)
            into invalid_position_count
          from (
            select distinct value as code
            from jsonb_array_elements_text(context_position_codes) as value
          ) requested_position
          left join public.team_squads ts
            on ts.id = requested_squad_id
          left join public.modality_positions mp
            on mp.modality = ts.modality
           and mp.code = requested_position.code
           and mp.is_active = true
          where mp.id is null;

          if invalid_position_count > 0 then
            raise exception 'PLAYER_FRAME_POSITION_INVALID'
              using errcode = '23514';
          end if;

          select tspfa.id
            into frame_assignment_id
          from public.team_squad_player_frame_assignments tspfa
          where tspfa.team_squad_id = requested_squad_id
            and tspfa.team_player_id = team_player_row.id
            and tspfa.frame_type = context_default_frame_type::public.default_frame_type
            and tspfa.status = 'ACTIVE'
          limit 1;

          if frame_assignment_id is null then
            insert into public.team_squad_player_frame_assignments (
              team_squad_id,
              team_player_id,
              frame_type,
              status,
              joined_at,
              default_jersey_number,
              created_by_user_id
            )
            values (
              requested_squad_id,
              team_player_row.id,
              context_default_frame_type::public.default_frame_type,
              'ACTIVE',
              now(),
              jersey_number,
              current_user_id
            )
            returning id into frame_assignment_id;
          else
            update public.team_squad_player_frame_assignments
            set default_jersey_number = jersey_number,
                updated_at = now()
            where id = frame_assignment_id;
          end if;

          delete from public.team_squad_player_frame_positions
          where team_squad_player_frame_assignment_id = frame_assignment_id;

          insert into public.team_squad_player_frame_positions (
            team_squad_player_frame_assignment_id,
            modality_position_id
          )
          select
            frame_assignment_id,
            mp.id
          from public.team_squads ts
          join public.modality_positions mp
            on mp.modality = ts.modality
           and mp.is_active = true
          where ts.id = requested_squad_id
            and mp.code in (
              select jsonb_array_elements_text(context_position_codes)
            )
          on conflict do nothing;
        end loop;
      end loop;
    end if;
  end if;

  if add_as_committee_value or add_as_director_value then
    for staff_role_value in
      select role
      from (
        values
          ('COMMITTEE'::public.team_role, add_as_committee_value),
          ('DIRECTOR'::public.team_role, add_as_director_value)
      ) as requested_staff_roles(role, enabled)
      where enabled
    loop
      select coalesce(array_agg(ts.id), array[]::uuid[])
        into staff_squad_ids
      from public.team_squads ts
      where ts.team_id = p_team_id
        and ts.status = 'ACTIVE';

      insert into public.team_squad_staff_assignments (
        team_squad_id,
        team_member_id,
        role,
        status,
        assigned_at,
        ended_at,
        created_by_user_id
      )
      select
        requested_squad_id,
        team_member_row.id,
        staff_role_value,
        'ACTIVE',
        now(),
        null,
        current_user_id
      from unnest(staff_squad_ids) as requested_squad_id
      where not exists (
        select 1
        from public.team_squad_staff_assignments tssa
        where tssa.team_squad_id = requested_squad_id
          and tssa.team_member_id = team_member_row.id
          and tssa.role = staff_role_value
          and tssa.status = 'ACTIVE'
      );
    end loop;
  end if;

  return jsonb_build_object(
    'person_id', person_row.id,
    'player_id', player_row.id,
    'team_player_id', team_player_row.id,
    'team_member_id', team_member_row.id
  );
end;
$_$;


ALTER FUNCTION "public"."create_team_roster_quick_person"("p_team_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_team_roster_quick_person_core_20260728_frame_jersey"("p_team_id" "uuid", "p_payload" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  current_user_id uuid := auth.uid();
  full_name_value text := nullif(btrim(coalesce(p_payload ->> 'full_name', '')), '');
  nickname_value text := nullif(btrim(coalesce(p_payload ->> 'nickname', '')), '');
  gender_value text := nullif(btrim(coalesce(p_payload ->> 'gender', '')), '');
  avatar_upload_token_value text := nullif(btrim(coalesce(p_payload ->> 'avatar_upload_token', '')), '');
  avatar_media_id_value uuid;
  add_as_player_value boolean := coalesce((p_payload ->> 'add_as_player')::boolean, false);
  add_as_committee_value boolean := coalesce((p_payload ->> 'add_as_committee')::boolean, false);
  add_as_director_value boolean := coalesce((p_payload ->> 'add_as_director')::boolean, false);
  dominant_foot_value text := nullif(btrim(coalesce(p_payload ->> 'dominant_foot', '')), '');
  modality_value text := nullif(btrim(coalesce(p_payload ->> 'modality', '')), '');
  context_payload jsonb;
  context_modality text;
  context_default_frame_type text;
  context_position_codes jsonb;
  context_squad_ids uuid[];
  invalid_squad_count integer;
  staff_role_value public.team_role;
  staff_squad_ids uuid[];
  person_row public.persons%rowtype;
  player_row public.players%rowtype;
  team_member_row public.team_members%rowtype;
  team_player_row public.team_players%rowtype;
begin
  if current_user_id is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  if not public.is_team_manager(p_team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED'
      using errcode = '42501';
  end if;

  if full_name_value is null and nickname_value is null then
    raise exception 'PERSON_NAME_REQUIRED'
      using errcode = '23514';
  end if;

  if gender_value is not null and gender_value not in ('MALE', 'FEMALE', 'NON_BINARY', 'NOT_INFORMED') then
    raise exception 'PERSON_GENDER_INVALID'
      using errcode = '23514';
  end if;

  if add_as_player_value and (gender_value is null or gender_value not in ('MALE', 'FEMALE')) then
    raise exception 'PLAYER_PERSON_GENDER_REQUIRED'
      using errcode = '23514';
  end if;

  if avatar_upload_token_value is not null then
    select ma.id
      into avatar_media_id_value
    from public.media_assets ma
    where ma.upload_token = avatar_upload_token_value
      and ma.owner_user_id = current_user_id
      and ma.domain = 'IDENTITY'
      and ma.purpose = 'USER_AVATAR'
      and ma.status = 'UPLOADED'
    limit 1;

    if avatar_media_id_value is null then
      raise exception 'AVATAR_UPLOAD_NOT_FOUND'
        using errcode = '23514';
    end if;
  end if;

  nickname_value := coalesce(nickname_value, full_name_value);

  insert into public.persons (
    full_name,
    nickname,
    gender,
    avatar_media_id,
    search_name
  )
  values (
    full_name_value,
    nickname_value,
    gender_value::public.person_gender,
    avatar_media_id_value,
    public.normalize_search_text(coalesce(full_name_value, '') || ' ' || coalesce(nickname_value, ''))
  )
  returning * into person_row;

  if avatar_media_id_value is not null then
    update public.media_assets
    set is_temporary = false,
        expires_at = null,
        updated_at = now()
    where id = avatar_media_id_value;
  end if;

  insert into public.team_members (
    team_id,
    person_id,
    membership_status,
    joined_at,
    created_by_user_id
  )
  values (
    p_team_id,
    person_row.id,
    'ACTIVE',
    now(),
    current_user_id
  )
  returning * into team_member_row;

  if add_as_player_value then
    insert into public.players (
      person_id,
      dominant_foot
    )
    values (
      person_row.id,
      case dominant_foot_value
        when 'RIGHT' then 'RIGHT'::public.dominant_foot
        when 'LEFT' then 'LEFT'::public.dominant_foot
        when 'BOTH' then 'AMBIDEXTROUS'::public.dominant_foot
        when 'AMBIDEXTROUS' then 'AMBIDEXTROUS'::public.dominant_foot
        else null
      end
    )
    returning * into player_row;

    insert into public.team_players (
      team_member_id,
      player_id,
      status,
      joined_at
    )
    values (
      team_member_row.id,
      player_row.id,
      'ACTIVE',
      now()
    )
    returning * into team_player_row;

    if jsonb_typeof(p_payload -> 'sport_contexts') = 'array' then
      for context_payload in select value from jsonb_array_elements(p_payload -> 'sport_contexts')
      loop
        context_modality := nullif(btrim(coalesce(context_payload ->> 'modality', '')), '');
        context_default_frame_type := coalesce(nullif(btrim(coalesce(context_payload ->> 'default_frame_type', '')), ''), 'UNASSIGNED');
        context_position_codes := context_payload -> 'position_codes';
        context_squad_ids := array[]::uuid[];

        if context_modality is not null then
          insert into public.team_player_frame_defaults (
            team_id,
            player_id,
            modality,
            default_frame_type,
            created_by_user_id
          )
          values (
            p_team_id,
            player_row.id,
            context_modality::public.sport_modality,
            context_default_frame_type::public.default_frame_type,
            current_user_id
          )
          on conflict (team_id, player_id, modality)
          do update set
            default_frame_type = excluded.default_frame_type,
            updated_at = now();

          if jsonb_typeof(context_position_codes) = 'array' then
            insert into public.player_positions (
              player_id,
              modality_position_id
            )
            select
              player_row.id,
              modality_positions.id
            from public.modality_positions
            where modality_positions.modality = context_modality::public.sport_modality
              and modality_positions.code in (
                select jsonb_array_elements_text(context_position_codes)
              )
              and modality_positions.is_active = true
            on conflict do nothing;
          end if;

          if jsonb_typeof(context_payload -> 'squad_ids') = 'array' then
            select coalesce(array_agg(value::uuid), array[]::uuid[])
              into context_squad_ids
            from jsonb_array_elements_text(context_payload -> 'squad_ids') as value;
          end if;

          if coalesce(array_length(context_squad_ids, 1), 0) = 0 then
            select coalesce(array_agg(ts.id), array[]::uuid[])
              into context_squad_ids
            from public.team_squads ts
            where ts.team_id = p_team_id
              and ts.modality = context_modality::public.sport_modality
              and ts.status = 'ACTIVE'
              and ts.gender_category in ('MALE', 'FEMALE')
              and ts.gender_category::text = gender_value;
          end if;

          select count(*)
            into invalid_squad_count
          from unnest(context_squad_ids) as requested_squad_id
          left join public.team_squads ts
            on ts.id = requested_squad_id
           and ts.team_id = p_team_id
           and ts.modality = context_modality::public.sport_modality
           and ts.status = 'ACTIVE'
           and ts.gender_category in ('MALE', 'FEMALE')
           and ts.gender_category::text = gender_value
          where ts.id is null;

          if invalid_squad_count > 0 then
            raise exception 'TEAM_SQUAD_INVALID_FOR_PLAYER_GENDER'
              using errcode = '23514';
          end if;

          insert into public.team_squad_players (
            team_squad_id,
            team_player_id,
            status,
            joined_at,
            created_by_user_id
          )
          select
            requested_squad_id,
            team_player_row.id,
            'ACTIVE',
            now(),
            current_user_id
          from unnest(context_squad_ids) as requested_squad_id
          where not exists (
            select 1
            from public.team_squad_players tsp
            where tsp.team_squad_id = requested_squad_id
              and tsp.team_player_id = team_player_row.id
              and tsp.status = 'ACTIVE'
          );
        end if;
      end loop;
    elsif modality_value is not null and jsonb_typeof(p_payload -> 'position_codes') = 'array' then
      insert into public.player_positions (
        player_id,
        modality_position_id
      )
      select
        player_row.id,
        modality_positions.id
      from public.modality_positions
      where modality_positions.modality = modality_value::public.sport_modality
        and modality_positions.code in (
          select jsonb_array_elements_text(p_payload -> 'position_codes')
        )
        and modality_positions.is_active = true
      on conflict do nothing;

      select coalesce(array_agg(ts.id), array[]::uuid[])
        into context_squad_ids
      from public.team_squads ts
      where ts.team_id = p_team_id
        and ts.modality = modality_value::public.sport_modality
        and ts.status = 'ACTIVE'
        and ts.gender_category in ('MALE', 'FEMALE')
        and ts.gender_category::text = gender_value;

      insert into public.team_squad_players (
        team_squad_id,
        team_player_id,
        status,
        joined_at,
        created_by_user_id
      )
      select
        requested_squad_id,
        team_player_row.id,
        'ACTIVE',
        now(),
        current_user_id
      from unnest(context_squad_ids) as requested_squad_id
      where not exists (
        select 1
        from public.team_squad_players tsp
        where tsp.team_squad_id = requested_squad_id
          and tsp.team_player_id = team_player_row.id
          and tsp.status = 'ACTIVE'
      );
    end if;
  end if;

  if add_as_committee_value or add_as_director_value then
    for staff_role_value in
      select role
      from (
        values
          ('COMMITTEE'::public.team_role, add_as_committee_value),
          ('DIRECTOR'::public.team_role, add_as_director_value)
      ) as requested_staff_roles(role, enabled)
      where enabled
    loop
      select coalesce(array_agg(ts.id), array[]::uuid[])
        into staff_squad_ids
      from public.team_squads ts
      where ts.team_id = p_team_id
        and ts.status = 'ACTIVE';

      insert into public.team_squad_staff_assignments (
        team_squad_id,
        team_member_id,
        role,
        status,
        assigned_at,
        ended_at,
        created_by_user_id
      )
      select
        requested_squad_id,
        team_member_row.id,
        staff_role_value,
        'ACTIVE',
        now(),
        null,
        current_user_id
      from unnest(staff_squad_ids) as requested_squad_id
      where not exists (
        select 1
        from public.team_squad_staff_assignments tssa
        where tssa.team_squad_id = requested_squad_id
          and tssa.team_member_id = team_member_row.id
          and tssa.role = staff_role_value
          and tssa.status = 'ACTIVE'
      );
    end loop;
  end if;

  return jsonb_build_object(
    'person_id', person_row.id,
    'player_id', player_row.id,
    'team_player_id', team_player_row.id,
    'team_member_id', team_member_row.id
  );
end;
$$;


ALTER FUNCTION "public"."create_team_roster_quick_person_core_20260728_frame_jersey"("p_team_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_team_roster_quick_person_core_20260821_candidate_identit"("p_team_id" "uuid", "p_payload" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare
  result_payload jsonb;
  team_player_id_value uuid;
  context_payload jsonb;
  context_modality text;
  context_default_frame_type text;
  context_position_codes jsonb;
  context_squad_ids uuid[] := array[]::uuid[];
  requested_squad_id uuid;
  jersey_number_text text;
  jersey_number smallint;
  frame_assignment_id uuid;
  invalid_position_count integer := 0;
begin
  result_payload := public.create_team_roster_quick_person_core_20260728_frame_jersey(p_team_id, p_payload);
  team_player_id_value := nullif(result_payload ->> 'team_player_id', '')::uuid;

  if team_player_id_value is null or jsonb_typeof(p_payload -> 'sport_contexts') <> 'array' then
    return result_payload;
  end if;

  for context_payload in select value from jsonb_array_elements(p_payload -> 'sport_contexts')
  loop
    context_modality := nullif(btrim(coalesce(context_payload ->> 'modality', '')), '');
    context_default_frame_type := coalesce(nullif(btrim(coalesce(context_payload ->> 'default_frame_type', '')), ''), 'UNASSIGNED');
    context_position_codes := coalesce(context_payload -> 'position_codes', '[]'::jsonb);
    jersey_number_text := nullif(btrim(coalesce(context_payload ->> 'default_jersey_number', '')), '');
    jersey_number := null;
    context_squad_ids := array[]::uuid[];

    if context_default_frame_type not in ('FIRST_FRAME', 'SECOND_FRAME') then
      continue;
    end if;

    if jersey_number_text is not null then
      if jersey_number_text !~ '^[0-9]+$' then
        raise exception 'TEAM_SQUAD_PLAYER_FRAME_JERSEY_NUMBER_INVALID'
          using errcode = '23514';
      end if;

      jersey_number := jersey_number_text::smallint;

      if jersey_number <= 0 or jersey_number > 999 then
        raise exception 'TEAM_SQUAD_PLAYER_FRAME_JERSEY_NUMBER_INVALID'
          using errcode = '23514';
      end if;
    end if;

    if jsonb_typeof(context_payload -> 'squad_ids') = 'array' then
      select coalesce(array_agg(value::uuid), array[]::uuid[])
        into context_squad_ids
      from jsonb_array_elements_text(context_payload -> 'squad_ids') as value;
    end if;

    if coalesce(array_length(context_squad_ids, 1), 0) = 0 then
      select coalesce(array_agg(tsp.team_squad_id), array[]::uuid[])
        into context_squad_ids
      from public.team_squad_players tsp
      join public.team_squads ts on ts.id = tsp.team_squad_id
      where tsp.team_player_id = team_player_id_value
        and tsp.status = 'ACTIVE'
        and ts.team_id = p_team_id
        and ts.status = 'ACTIVE'
        and (context_modality is null or ts.modality::text = context_modality);
    end if;

    foreach requested_squad_id in array context_squad_ids
    loop
      if not exists (
        select 1
        from public.team_squad_players tsp
        join public.team_squads ts on ts.id = tsp.team_squad_id
        where tsp.team_squad_id = requested_squad_id
          and tsp.team_player_id = team_player_id_value
          and tsp.status = 'ACTIVE'
          and ts.team_id = p_team_id
          and ts.status = 'ACTIVE'
          and (context_modality is null or ts.modality::text = context_modality)
      ) then
        raise exception 'TEAM_SQUAD_PLAYER_FRAME_REQUIRES_SQUAD_PLAYER'
          using errcode = '23514';
      end if;

      if jsonb_typeof(context_position_codes) <> 'array' then
        raise exception 'PLAYER_FRAME_POSITION_INVALID'
          using errcode = '23514';
      end if;

      select count(*)
        into invalid_position_count
      from (
        select distinct value as code
        from jsonb_array_elements_text(context_position_codes) as value
      ) requested_position
      left join public.team_squads ts
        on ts.id = requested_squad_id
      left join public.modality_positions mp
        on mp.modality = ts.modality
       and mp.code = requested_position.code
       and mp.is_active = true
      where mp.id is null;

      if invalid_position_count > 0 then
        raise exception 'PLAYER_FRAME_POSITION_INVALID'
          using errcode = '23514';
      end if;

      select tspfa.id
        into frame_assignment_id
      from public.team_squad_player_frame_assignments tspfa
      where tspfa.team_squad_id = requested_squad_id
        and tspfa.team_player_id = team_player_id_value
        and tspfa.frame_type = context_default_frame_type::public.default_frame_type
        and tspfa.status = 'ACTIVE'
      limit 1;

      if frame_assignment_id is null then
        insert into public.team_squad_player_frame_assignments (
          team_squad_id,
          team_player_id,
          frame_type,
          status,
          joined_at,
          default_jersey_number,
          created_by_user_id
        )
        values (
          requested_squad_id,
          team_player_id_value,
          context_default_frame_type::public.default_frame_type,
          'ACTIVE',
          now(),
          jersey_number,
          auth.uid()
        )
        returning id into frame_assignment_id;
      else
        update public.team_squad_player_frame_assignments
        set default_jersey_number = jersey_number,
            updated_at = now()
        where id = frame_assignment_id;
      end if;

      delete from public.team_squad_player_frame_positions
      where team_squad_player_frame_assignment_id = frame_assignment_id;

      insert into public.team_squad_player_frame_positions (
        team_squad_player_frame_assignment_id,
        modality_position_id
      )
      select
        frame_assignment_id,
        mp.id
      from public.team_squads ts
      join public.modality_positions mp
        on mp.modality = ts.modality
       and mp.is_active = true
      where ts.id = requested_squad_id
        and mp.code in (
          select jsonb_array_elements_text(context_position_codes)
        )
      on conflict do nothing;
    end loop;
  end loop;

  return result_payload;
end;
$_$;


ALTER FUNCTION "public"."create_team_roster_quick_person_core_20260821_candidate_identit"("p_team_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."delete_person_dependent_media_assets"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  delete from public.media_assets
  where id = old.avatar_media_id
    and purpose = 'USER_AVATAR';

  return old;
end;
$$;


ALTER FUNCTION "public"."delete_person_dependent_media_assets"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."delete_team_dependent_media_assets"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  if old.crest_media_id is not null then
    delete from public.media_assets
    where id = old.crest_media_id
      and purpose = 'TEAM_CREST';
  end if;

  return old;
end;
$$;


ALTER FUNCTION "public"."delete_team_dependent_media_assets"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."disable_my_push_token"("p_token" "text", "p_reason" "text" DEFAULT 'USER_DISABLED'::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  disabled_count integer := 0;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;

  update public.user_push_tokens
  set enabled = false,
      disabled_at = now(),
      disabled_reason = nullif(btrim(coalesce(p_reason, 'USER_DISABLED')), ''),
      updated_at = now()
  where user_id = auth.uid()
    and token = nullif(btrim(coalesce(p_token, '')), '');

  get diagnostics disabled_count = row_count;

  return jsonb_build_object('disabled_count', disabled_count);
end;
$$;


ALTER FUNCTION "public"."disable_my_push_token"("p_token" "text", "p_reason" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."disable_push_tokens"("p_provider" "text", "p_tokens" "text"[], "p_reason" "text" DEFAULT 'PROVIDER_REJECTED'::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  disabled_count integer := 0;
begin
  update public.user_push_tokens
  set enabled = false,
      disabled_at = now(),
      disabled_reason = nullif(btrim(coalesce(p_reason, 'PROVIDER_REJECTED')), ''),
      updated_at = now()
  where provider = upper(nullif(btrim(coalesce(p_provider, 'EXPO')), ''))
    and token = any(coalesce(p_tokens, array[]::text[]));

  get diagnostics disabled_count = row_count;

  return jsonb_build_object('disabled_count', disabled_count);
end;
$$;


ALTER FUNCTION "public"."disable_push_tokens"("p_provider" "text", "p_tokens" "text"[], "p_reason" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."enqueue_notification_push"("p_notification_id" "uuid") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  notification_row public.notifications%rowtype;
  outbox_id uuid;
begin
  select *
    into notification_row
  from public.notifications
  where id = p_notification_id;

  if not found then
    raise exception 'NOTIFICATION_NOT_FOUND' using errcode = '23503';
  end if;

  insert into public.notification_push_outbox (
    notification_id,
    recipient_user_id,
    provider,
    payload
  )
  values (
    notification_row.id,
    notification_row.recipient_user_id,
    'EXPO',
    jsonb_build_object(
      'notification_id', notification_row.id,
      'type', notification_row.type,
      'action_url', notification_row.action_url
    ) || coalesce(notification_row.payload, '{}'::jsonb)
  )
  on conflict (notification_id, provider)
  do update set
    recipient_user_id = excluded.recipient_user_id,
    payload = excluded.payload,
    updated_at = now()
  returning id into outbox_id;

  return outbox_id;
end;
$$;


ALTER FUNCTION "public"."enqueue_notification_push"("p_notification_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ensure_app_admin_person_claim_recipient"("p_claim_request_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  current_user_id uuid;
begin
  current_user_id := auth.uid();

  if current_user_id is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if not public.is_app_admin(current_user_id) then
    return;
  end if;

  insert into public.person_claim_request_notifications (
    claim_request_id,
    recipient_user_id,
    recipient_role
  )
  select pcr.id,
         current_user_id,
         'PRESIDENT'::public.team_role
  from public.person_claim_requests pcr
  where pcr.id = p_claim_request_id
  on conflict (claim_request_id, recipient_user_id) do nothing;
end;
$$;


ALTER FUNCTION "public"."ensure_app_admin_person_claim_recipient"("p_claim_request_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ensure_match_from_scheduled_match"("p_scheduled_match_id" "uuid", "p_payload" "jsonb" DEFAULT '{}'::"jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  frame_value public.match_frame_type;
  match_row public.matches%rowtype;
  scheduled_row public.scheduled_matches%rowtype;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  select *
    into scheduled_row
  from public.scheduled_matches
  where id = p_scheduled_match_id
  for update;

  if not found then
    raise exception 'SCHEDULED_MATCH_NOT_FOUND'
      using errcode = '23503';
  end if;

  frame_value := public.normalize_match_frame_type(p_payload ->> 'frame_type', scheduled_row.match_frame_count);

  select *
    into match_row
  from public.matches
  where scheduled_match_id = p_scheduled_match_id
    and frame_type = frame_value
  limit 1;

  if found then
    return jsonb_build_object('match', to_jsonb(match_row));
  end if;

  return public.create_match_from_scheduled_match(p_scheduled_match_id, p_payload);
end;
$$;


ALTER FUNCTION "public"."ensure_match_from_scheduled_match"("p_scheduled_match_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ensure_team_contact_squad_same_team"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  contact_team_id uuid;
  squad_team_id uuid;
begin
  select team_id into contact_team_id from public.team_contacts where id = new.team_contact_id;
  select team_id into squad_team_id from public.team_squads where id = new.team_squad_id;

  if contact_team_id is null or squad_team_id is null or contact_team_id <> squad_team_id then
    raise exception 'TEAM_CONTACT_SQUAD_TEAM_MISMATCH' using errcode = '23514';
  end if;

  return new;
end;
$$;


ALTER FUNCTION "public"."ensure_team_contact_squad_same_team"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ensure_team_player_person_consistency"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  member_person_id uuid;
  player_person_id uuid;
begin
  select tm.person_id into member_person_id
  from public.team_members tm
  where tm.id = new.team_member_id;

  select p.person_id into player_person_id
  from public.players p
  where p.id = new.player_id;

  if member_person_id is distinct from player_person_id then
    raise exception 'TEAM_PLAYER_PERSON_MISMATCH';
  end if;

  return new;
end;
$$;


ALTER FUNCTION "public"."ensure_team_player_person_consistency"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ensure_team_presidency_election_valid"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  candidate_team_id uuid;
  creator_team_id uuid;
begin
  select tm.team_id into candidate_team_id
  from public.team_members tm
  where tm.id = new.candidate_team_member_id
    and tm.membership_status = 'ACTIVE';

  select tm.team_id into creator_team_id
  from public.team_members tm
  where tm.id = new.created_by_team_member_id
    and tm.membership_status = 'ACTIVE';

  if candidate_team_id is null or creator_team_id is null or candidate_team_id <> new.team_id or creator_team_id <> new.team_id then
    raise exception 'TEAM_PRESIDENCY_ELECTION_MEMBER_TEAM_MISMATCH';
  end if;

  if not public.is_active_director_team_member(new.candidate_team_member_id, new.team_id) then
    raise exception 'TEAM_PRESIDENCY_ELECTION_CANDIDATE_DIRECTOR_REQUIRED';
  end if;

  if not public.is_active_director_team_member(new.created_by_team_member_id, new.team_id) then
    raise exception 'TEAM_PRESIDENCY_ELECTION_CREATOR_DIRECTOR_REQUIRED';
  end if;

  return new;
end;
$$;


ALTER FUNCTION "public"."ensure_team_presidency_election_valid"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ensure_team_presidency_election_vote_valid"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  election_row public.team_presidency_elections%rowtype;
  voter_team_id uuid;
begin
  select * into election_row
  from public.team_presidency_elections
  where id = new.election_id;

  if election_row.id is null then
    raise exception 'TEAM_PRESIDENCY_ELECTION_NOT_FOUND';
  end if;

  if election_row.status <> 'PENDING' then
    raise exception 'TEAM_PRESIDENCY_ELECTION_NOT_PENDING';
  end if;

  if election_row.expires_at <= now() then
    raise exception 'TEAM_PRESIDENCY_ELECTION_EXPIRED';
  end if;

  if new.voter_team_member_id = election_row.candidate_team_member_id then
    raise exception 'TEAM_PRESIDENCY_ELECTION_CANDIDATE_CANNOT_VOTE';
  end if;

  select tm.team_id into voter_team_id
  from public.team_members tm
  where tm.id = new.voter_team_member_id
    and tm.membership_status = 'ACTIVE';

  if voter_team_id is null or voter_team_id <> election_row.team_id then
    raise exception 'TEAM_PRESIDENCY_ELECTION_VOTER_TEAM_MISMATCH';
  end if;

  if not public.is_active_director_team_member(new.voter_team_member_id, election_row.team_id) then
    raise exception 'TEAM_PRESIDENCY_ELECTION_VOTER_DIRECTOR_REQUIRED';
  end if;

  return new;
end;
$$;


ALTER FUNCTION "public"."ensure_team_presidency_election_vote_valid"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ensure_team_squad_player_frame_assignment_same_team"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  squad_team_id uuid;
  player_team_id uuid;
begin
  select ts.team_id into squad_team_id
  from public.team_squads ts
  where ts.id = new.team_squad_id;

  select tm.team_id into player_team_id
  from public.team_players tp
  join public.team_members tm on tm.id = tp.team_member_id
  where tp.id = new.team_player_id;

  if squad_team_id is null or player_team_id is null or squad_team_id <> player_team_id then
    raise exception 'TEAM_SQUAD_PLAYER_FRAME_TEAM_MISMATCH';
  end if;

  return new;
end;
$$;


ALTER FUNCTION "public"."ensure_team_squad_player_frame_assignment_same_team"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ensure_team_squad_player_frame_position_modality"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  squad_modality public.sport_modality;
  position_modality public.sport_modality;
begin
  select ts.modality into squad_modality
  from public.team_squad_player_frame_assignments tspfa
  join public.team_squads ts on ts.id = tspfa.team_squad_id
  where tspfa.id = new.team_squad_player_frame_assignment_id;

  select mp.modality into position_modality
  from public.modality_positions mp
  where mp.id = new.modality_position_id;

  if squad_modality is null or position_modality is null or squad_modality <> position_modality then
    raise exception 'TEAM_SQUAD_PLAYER_FRAME_POSITION_MODALITY_MISMATCH';
  end if;

  return new;
end;
$$;


ALTER FUNCTION "public"."ensure_team_squad_player_frame_position_modality"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ensure_team_squad_player_same_team"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  squad_team_id uuid;
  squad_gender public.team_squad_gender_category;
  player_team_id uuid;
  player_person_gender public.person_gender;
begin
  select ts.team_id, ts.gender_category
    into squad_team_id, squad_gender
  from public.team_squads ts
  where ts.id = new.team_squad_id;

  select tm.team_id, p.gender
    into player_team_id, player_person_gender
  from public.team_players tp
  join public.team_members tm on tm.id = tp.team_member_id
  join public.players pl on pl.id = tp.player_id
  join public.persons p on p.id = pl.person_id
  where tp.id = new.team_player_id;

  if squad_team_id is null or player_team_id is null or squad_team_id <> player_team_id then
    raise exception 'TEAM_SQUAD_PLAYER_TEAM_MISMATCH';
  end if;

  if squad_gender not in ('MALE', 'FEMALE') then
    raise exception 'TEAM_SQUAD_PLAYER_REQUIRES_BINARY_SQUAD_GENDER';
  end if;

  if player_person_gender is null or player_person_gender::text <> squad_gender::text then
    raise exception 'TEAM_SQUAD_PLAYER_PERSON_GENDER_MISMATCH';
  end if;

  return new;
end;
$$;


ALTER FUNCTION "public"."ensure_team_squad_player_same_team"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ensure_team_squad_staff_assignment_same_team"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  squad_team_id uuid;
  member_team_id uuid;
begin
  select ts.team_id into squad_team_id
  from public.team_squads ts
  where ts.id = new.team_squad_id;

  select tm.team_id into member_team_id
  from public.team_members tm
  where tm.id = new.team_member_id;

  if squad_team_id is null or member_team_id is null or squad_team_id <> member_team_id then
    raise exception 'TEAM_SQUAD_STAFF_ASSIGNMENT_TEAM_MISMATCH';
  end if;

  return new;
end;
$$;


ALTER FUNCTION "public"."ensure_team_squad_staff_assignment_same_team"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."ensure_team_squad_staff_frame_assignment_same_team"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  squad_team_id uuid;
  member_team_id uuid;
begin
  select ts.team_id into squad_team_id
  from public.team_squads ts
  where ts.id = new.team_squad_id;

  select tm.team_id into member_team_id
  from public.team_members tm
  where tm.id = new.team_member_id;

  if squad_team_id is null or member_team_id is null or squad_team_id <> member_team_id then
    raise exception 'TEAM_SQUAD_STAFF_FRAME_ASSIGNMENT_TEAM_MISMATCH';
  end if;

  return new;
end;
$$;


ALTER FUNCTION "public"."ensure_team_squad_staff_frame_assignment_same_team"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."finish_match"("p_match_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  match_row public.matches%rowtype;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  select * into match_row from public.matches where id = p_match_id for update;
  if not found then raise exception 'MATCH_NOT_FOUND' using errcode = '23503'; end if;
  if not public.is_team_manager(match_row.team_id) then raise exception 'TEAM_MANAGER_REQUIRED' using errcode = '42501'; end if;
  if match_row.status = 'CANCELLED' then raise exception 'MATCH_CANCELLED' using errcode = '23514'; end if;
  if match_row.status = 'COMPLETED' then return jsonb_build_object('match', to_jsonb(match_row)); end if;

  update public.matches
  set status = 'COMPLETED', operation_phase = 'COMPLETED', ended_at = now(), analysis_status = 'NOT_STARTED'
  where id = p_match_id
  returning * into match_row;
  return jsonb_build_object('match', to_jsonb(match_row));
end;
$$;


ALTER FUNCTION "public"."finish_match"("p_match_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_default_starters_count"("p_modality" "public"."sport_modality") RETURNS integer
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  select case p_modality
    when 'FUTSAL'::public.sport_modality then 5
    when 'SOCIETY'::public.sport_modality then 6
    when 'FIELD'::public.sport_modality then 11
    else 5
  end;
$$;


ALTER FUNCTION "public"."get_default_starters_count"("p_modality" "public"."sport_modality") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_match_lineup"("p_match_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  match_row public.matches%rowtype;
  related_players jsonb;
  confirmed_coach_person_id_value uuid;
  confirmed_coach_name_value text;
  opponent_name_value text;
  opponent_crest_url_value text;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  select *
    into match_row
  from public.matches
  where id = p_match_id;

  if not found then
    raise exception 'MATCH_NOT_FOUND'
      using errcode = '23503';
  end if;

  if not public.is_team_member(match_row.team_id) then
    raise exception 'TEAM_MEMBER_REQUIRED'
      using errcode = '42501';
  end if;

  select
    coalesce(opponent_team.name, local_opponent.name, match_row.opponent_name_snapshot),
    coalesce(opponent_team_media.public_url, local_opponent_media.public_url)
    into opponent_name_value, opponent_crest_url_value
  from (select 1) source
  left join public.teams opponent_team on opponent_team.id = match_row.opponent_team_id
  left join public.media_assets opponent_team_media on opponent_team_media.id = opponent_team.crest_media_id
  left join public.local_opponents local_opponent on local_opponent.id = match_row.local_opponent_id
  left join public.media_assets local_opponent_media on local_opponent_media.id = local_opponent.crest_media_id;

  select ms.person_id, coalesce(u.display_name, p.nickname, p.full_name)
    into confirmed_coach_person_id_value, confirmed_coach_name_value
  from public.match_staff ms
  join public.persons p on p.id = ms.person_id
  left join public.users u on u.person_id = p.id
  where ms.match_id = p_match_id
    and ms.team_id = match_row.team_id
    and ms.staff_role = 'HEAD_COACH'
  order by ms.updated_at desc
  limit 1;

  select coalesce(jsonb_agg(player_payload order by is_starter desc, display_name asc), '[]'::jsonb)
    into related_players
  from (
    select
      mp.is_starter,
      coalesce(u.display_name, pe.nickname, pe.full_name, 'Atleta') as display_name,
      jsonb_build_object(
        'match_player_id', mp.id,
        'team_member_id', mp.team_member_id,
        'player_id', mp.player_id,
        'person_id', pe.id,
        'display_name', coalesce(u.display_name, pe.nickname, pe.full_name, 'Atleta'),
        'avatar_url', coalesce(u.avatar_url, ma.public_url),
        'shirt_number', mp.shirt_number,
        'is_starter', mp.is_starter,
        'is_team_player', mp.is_team_player,
        'is_goalkeeper', mp.is_goalkeeper,
        'initial_position', case
          when mp.initial_court_x is null or mp.initial_court_y is null then null
          else jsonb_build_object('x', mp.initial_court_x, 'y', mp.initial_court_y)
        end,
        'position_labels', coalesce((
          select jsonb_agg(mpos.label order by mpos.sort_order nulls last, mpos.label)
          from public.match_players_positions mpp
          join public.modality_positions mpos on mpos.id = mpp.modality_position_id
          where mpp.match_player_id = mp.id
        ), '[]'::jsonb),
        'initial_positions', coalesce((
          select jsonb_agg(jsonb_build_object(
            'modality_position_id', mpos.id,
            'position_code', mpos.code,
            'label', mpos.label,
            'x', coalesce(mpp.court_x, mp.initial_court_x),
            'y', coalesce(mpp.court_y, mp.initial_court_y)
          ) order by mpos.sort_order nulls last, mpos.label)
          from public.match_players_positions mpp
          join public.modality_positions mpos on mpos.id = mpp.modality_position_id
          where mpp.match_player_id = mp.id
        ), '[]'::jsonb)
      ) as player_payload
    from public.match_players mp
    join public.players pl on pl.id = mp.player_id
    join public.persons pe on pe.id = pl.person_id
    left join public.users u on u.person_id = pe.id
    left join public.media_assets ma on ma.id = pe.avatar_media_id
    where mp.match_id = p_match_id
      and mp.team_id = match_row.team_id
      and mp.removed_at is null
  ) lineup_rows;

  return jsonb_build_object(
    'match', to_jsonb(match_row),
    'lineup_draft', jsonb_build_object(
      'is_complete', exists (
        select 1
        from public.match_players mp
        where mp.match_id = p_match_id
          and mp.team_id = match_row.team_id
          and mp.is_goalkeeper = true
          and mp.is_starter = true
          and mp.removed_at is null
      ),
      'goalkeeper_match_player_id', (
        select mp.id
        from public.match_players mp
        where mp.match_id = p_match_id
          and mp.team_id = match_row.team_id
          and mp.is_goalkeeper = true
          and mp.is_starter = true
          and mp.removed_at is null
        limit 1
      ),
      'confirmed_coach_person_id', confirmed_coach_person_id_value
    ),
    'related_players', related_players,
    'available_players', '[]'::jsonb,
    'coach_context', jsonb_build_object(
      'confirmed_coach_person_id', confirmed_coach_person_id_value,
      'confirmed_coach_name', confirmed_coach_name_value,
      'preconfigured_coach_person_id', null,
      'preconfigured_coach_name', null,
      'is_confirmed_from_default', false
    ),
    'opponent_summary', jsonb_build_object(
      'name', opponent_name_value,
      'crest_url', opponent_crest_url_value
    )
  );
end;
$$;


ALTER FUNCTION "public"."get_match_lineup"("p_match_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_match_live_events"("p_match_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  match_row public.matches%rowtype;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  select *
    into match_row
  from public.matches
  where id = p_match_id;

  if not found then
    raise exception 'MATCH_NOT_FOUND'
      using errcode = '23503';
  end if;

  if not public.is_team_member(match_row.team_id) then
    raise exception 'TEAM_MEMBER_REQUIRED'
      using errcode = '42501';
  end if;

  return jsonb_build_object(
    'current_clock_second',
      coalesce((
        select max(me.clock_second)
        from public.match_events me
        where me.match_id = p_match_id
      ), 0),
    'opponent_players',
      coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'id', mop.id,
            'display_name', mop.display_name_snapshot,
            'shirt_number', mop.shirt_number
          )
          order by mop.shirt_number
        )
        from public.match_opponent_players mop
        where mop.match_id = p_match_id
          and mop.removed_at is null
      ), '[]'::jsonb),
    'events',
      coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'id', me.id,
            'body_part', me.body_part,
            'clock_second', me.clock_second,
            'completion_stage', me.completion_stage,
            'context_side', me.context_side,
            'event_order', me.event_order,
            'event_type', me.event_type,
            'is_quick_mode', me.is_quick_mode,
            'marking_failure_match_player_id', me.marking_failure_match_player_id,
            'metadata', me.metadata,
            'origin_x', me.origin_x,
            'origin_y', me.origin_y,
            'participant_side', me.participant_side,
            'period_phase', me.period_phase,
            'primary_match_opponent_player_id', me.primary_match_opponent_player_id,
            'primary_match_player_id', me.primary_match_player_id,
            'raw_clock_second', me.raw_clock_second,
            'save_difficulty', me.save_difficulty,
            'secondary_match_opponent_player_id', me.secondary_match_opponent_player_id,
            'secondary_match_player_id', me.secondary_match_player_id,
            'shot_outcome', me.shot_outcome,
            'target_x', me.target_x,
            'target_y', me.target_y,
            'time_confidence', me.time_confidence
          )
          order by me.clock_second nulls last, me.event_order nulls last, me.created_at
        )
        from public.match_events me
        where me.match_id = p_match_id
      ), '[]'::jsonb)
  );
end;
$$;


ALTER FUNCTION "public"."get_match_live_events"("p_match_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_me"() RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  result jsonb;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select jsonb_build_object(
    'user',
    to_jsonb(u) || jsonb_build_object(
      'avatar_url',
      coalesce(ma.public_url, u.avatar_url)
    ),
    'person',
    to_jsonb(p),
    'preferences',
    to_jsonb(up),
    'onboarding',
    jsonb_build_object(
      'requires_complete_profile',
      u.username is null
      or btrim(u.username) = ''
      or u.display_name is null
      or btrim(u.display_name) = '',
      'start_path_completed',
      u.start_path_completed_at is not null,
      'last_start_path_choice',
      u.last_start_path_choice
    )
  )
  into result
  from public.users u
  join public.persons p
    on p.id = u.person_id
  left join public.user_preferences up
    on up.user_id = u.id
  left join public.media_assets ma
    on ma.id = p.avatar_media_id
  where u.id = auth.uid();

  if result is null then
    raise exception 'USER_BOOTSTRAP_REQUIRED';
  end if;

  return result;
end;
$$;


ALTER FUNCTION "public"."get_me"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_notifications"("p_include_archived" boolean DEFAULT false) RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', n.id,
        'type', n.type,
        'title', n.title,
        'body', n.body,
        'status', n.status,
        'action_url', n.action_url,
        'payload', n.payload,
        'created_at', n.created_at,
        'read_at', n.read_at,
        'archived_at', n.archived_at
      )
      order by n.created_at desc
    )
    from public.notifications n
    where n.recipient_user_id = auth.uid()
      and (p_include_archived or n.status <> 'ARCHIVED')
  ), '[]'::jsonb);
end;
$$;


ALTER FUNCTION "public"."get_my_notifications"("p_include_archived" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_person_claim_requests"("p_include_resolved" boolean DEFAULT true) RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', pcr.id,
      'team_id', pcr.team_id,
      'team_name', t.name,
      'status', pcr.status,
      'claim_mode', pcr.claim_mode,
      'requested_at', pcr.requested_at,
      'cancelled_at', pcr.cancelled_at,
      'resolved_at', pcr.resolved_at,
      'resolved_by_user_id', pcr.resolved_by_user_id,
      'rejection_reason', pcr.rejection_reason,
      'requester_snapshot', pcr.requester_snapshot,
      'source_snapshot', pcr.source_snapshot
    )
    order by pcr.requested_at desc
  ), '[]'::jsonb)
  from public.person_claim_requests pcr
  join public.teams t on t.id = pcr.team_id
  where pcr.requester_user_id = auth.uid()
    and (p_include_resolved or pcr.status = 'PENDING');
$$;


ALTER FUNCTION "public"."get_my_person_claim_requests"("p_include_resolved" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_person_profile"() RETURNS TABLE("id" "uuid", "full_name" "text", "nickname" "text", "gender" "text", "birth_date" "date")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_temp'
    AS $$
  select p.id, p.full_name, p.nickname, p.gender::text, p.birth_date
  from public.users u
  join public.persons p on p.id = u.person_id
  where u.id = (select auth.uid())
    and u.deleted_at is null;
$$;


ALTER FUNCTION "public"."get_my_person_profile"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_person_claim_request_detail"("p_claim_request_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  can_read boolean;
  result_payload jsonb;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select exists (
    select 1
    from public.person_claim_requests pcr
    where pcr.id = p_claim_request_id
      and (
        public.is_app_admin(auth.uid())
        or pcr.requester_user_id = auth.uid()
        or exists (
          select 1
          from public.person_claim_request_notifications pcrn
          where pcrn.claim_request_id = pcr.id
            and pcrn.recipient_user_id = auth.uid()
        )
      )
  ) into can_read;

  if not can_read then
    raise exception 'PERSON_CLAIM_REQUEST_NOT_FOUND';
  end if;

  select jsonb_build_object(
    'id', pcr.id,
    'team_id', pcr.team_id,
    'team_name', t.name,
    'status', pcr.status,
    'claim_mode', pcr.claim_mode,
    'requested_at', pcr.requested_at,
    'cancelled_at', pcr.cancelled_at,
    'cancelled_by_user_id', pcr.cancelled_by_user_id,
    'resolved_at', pcr.resolved_at,
    'resolved_by_user_id', pcr.resolved_by_user_id,
    'rejection_reason', pcr.rejection_reason,
    'requester_snapshot', pcr.requester_snapshot,
    'source_snapshot', pcr.source_snapshot,
    'source_person_id', pcr.source_person_id,
    'source_player_id', pcr.source_player_id,
    'source_team_member_id', pcr.source_team_member_id,
    'source_team_player_id', pcr.source_team_player_id,
    'can_cancel', pcr.status = 'PENDING' and pcr.requester_user_id = auth.uid(),
    'can_reject', pcr.status = 'PENDING' and (
      public.is_app_admin(auth.uid())
      or exists (
        select 1
        from public.person_claim_request_notifications pcrn
        where pcrn.claim_request_id = pcr.id
          and pcrn.recipient_user_id = auth.uid()
      )
    )
  ) into result_payload
  from public.person_claim_requests pcr
  join public.teams t on t.id = pcr.team_id
  where pcr.id = p_claim_request_id;

  return result_payload;
end;
$$;


ALTER FUNCTION "public"."get_person_claim_request_detail"("p_claim_request_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_person_claim_source_summary"("p_team_member_id" "uuid") RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  select jsonb_build_object(
    'team_member_id', tm.id,
    'team_id', tm.team_id,
    'person_id', tm.person_id,
    'display_roles', coalesce(roles.roles, '[]'::jsonb),
    'is_director', coalesce(roles.is_director, false),
    'is_president', coalesce(roles.is_president, false),
    'is_committee', coalesce(roles.is_committee, false),
    'is_player', tp.id is not null,
    'team_player_id', tp.id,
    'player_id', tp.player_id
  )
  from public.team_members tm
  left join public.team_players tp
    on tp.team_member_id = tm.id
   and tp.status = 'ACTIVE'
  left join lateral (
    select
      jsonb_agg(distinct role_text order by role_text) as roles,
      bool_or(role_text = 'DIRECTOR') as is_director,
      bool_or(role_text = 'PRESIDENT') as is_president,
      bool_or(role_text = 'COMMITTEE') as is_committee
    from (
      select tssa.role::text as role_text
      from public.team_squad_staff_assignments tssa
      where tssa.team_member_id = tm.id
        and tssa.status = 'ACTIVE'
      union
      select utr.role::text as role_text
      from public.users u
      join public.user_team_roles utr on utr.user_id = u.id
      where u.person_id = tm.person_id
        and utr.team_id = tm.team_id
        and utr.revoked_at is null
    ) role_rows
  ) roles on true
  where tm.id = p_team_member_id;
$$;


ALTER FUNCTION "public"."get_person_claim_source_summary"("p_team_member_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_received_person_claim_requests"("p_status" "public"."person_claim_request_status" DEFAULT NULL::"public"."person_claim_request_status") RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  with visible_claims as (
    select pcr.id,
           pcr.team_id,
           pcr.requester_user_id,
           pcr.requester_person_id,
           pcr.source_person_id,
           pcr.source_player_id,
           pcr.source_team_member_id,
           pcr.source_team_player_id,
           pcr.claim_mode,
           pcr.status,
           pcr.requested_at,
           pcr.cancelled_at,
           pcr.cancelled_by_user_id,
           pcr.resolved_at,
           pcr.resolved_by_user_id,
           pcr.rejection_reason,
           pcr.requester_snapshot,
           pcr.source_snapshot,
           pcr.created_at,
           pcr.updated_at,
           pcrn.notification_id,
           pcrn.recipient_role
    from public.person_claim_request_notifications pcrn
    join public.person_claim_requests pcr on pcr.id = pcrn.claim_request_id
    where pcrn.recipient_user_id = auth.uid()

    union all

    select pcr.id,
           pcr.team_id,
           pcr.requester_user_id,
           pcr.requester_person_id,
           pcr.source_person_id,
           pcr.source_player_id,
           pcr.source_team_member_id,
           pcr.source_team_player_id,
           pcr.claim_mode,
           pcr.status,
           pcr.requested_at,
           pcr.cancelled_at,
           pcr.cancelled_by_user_id,
           pcr.resolved_at,
           pcr.resolved_by_user_id,
           pcr.rejection_reason,
           pcr.requester_snapshot,
           pcr.source_snapshot,
           pcr.created_at,
           pcr.updated_at,
           null::uuid as notification_id,
           null::public.team_role as recipient_role
    from public.person_claim_requests pcr
    where public.is_app_admin(auth.uid())
      and not exists (
        select 1
        from public.person_claim_request_notifications pcrn
        where pcrn.claim_request_id = pcr.id
          and pcrn.recipient_user_id = auth.uid()
      )
  )
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', vc.id,
      'team_id', vc.team_id,
      'team_name', t.name,
      'status', vc.status,
      'claim_mode', vc.claim_mode,
      'requested_at', vc.requested_at,
      'cancelled_at', vc.cancelled_at,
      'resolved_at', vc.resolved_at,
      'resolved_by_user_id', vc.resolved_by_user_id,
      'rejection_reason', vc.rejection_reason,
      'requester_snapshot', vc.requester_snapshot,
      'source_snapshot', vc.source_snapshot,
      'notification_id', vc.notification_id,
      'recipient_role', vc.recipient_role
    )
    order by vc.requested_at desc
  ), '[]'::jsonb)
  from visible_claims vc
  join public.teams t on t.id = vc.team_id
  where p_status is null or vc.status = p_status;
$$;


ALTER FUNCTION "public"."get_received_person_claim_requests"("p_status" "public"."person_claim_request_status") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_team_contacts"("p_team_id" "uuid") RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', tc.id,
        'team_id', tc.team_id,
        'person_id', tc.person_id,
        'user_id', tc.user_id,
        'display_name', tc.display_name,
        'contact_phone', tc.contact_phone,
        'contact_email', tc.contact_email,
        'avatar_url', coalesce(u.avatar_url, avatar.public_url),
        'username', u.username,
        'squads', coalesce(squads.items, '[]'::jsonb),
        'created_at', tc.created_at,
        'updated_at', tc.updated_at
      )
      order by tc.display_name
    ),
    '[]'::jsonb
  )
  from public.team_contacts tc
  left join public.persons p on p.id = tc.person_id
  left join public.users u on u.id = tc.user_id
  left join public.media_assets avatar on avatar.id = p.avatar_media_id
  left join lateral (
    select jsonb_agg(
      jsonb_build_object(
        'id', ts.id,
        'modality', ts.modality,
        'age_category', ts.age_category,
        'gender_category', ts.gender_category,
        'name', ts.name
      )
      order by ts.display_order, ts.modality, ts.age_category, ts.gender_category
    ) as items
    from public.team_contact_squads tcs
    join public.team_squads ts on ts.id = tcs.team_squad_id
    where tcs.team_contact_id = tc.id
      and ts.status = 'ACTIVE'
  ) squads on true
  where tc.team_id = p_team_id
    and tc.status = 'ACTIVE'
    and (public.is_team_member(p_team_id) or public.is_team_manager(p_team_id));
$$;


ALTER FUNCTION "public"."get_team_contacts"("p_team_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_team_join_request_queue"("p_team_id" "uuid", "p_status" "public"."team_join_request_status" DEFAULT 'PENDING'::"public"."team_join_request_status") RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if not public.is_team_manager(p_team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED';
  end if;

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', jr.id,
        'team_id', jr.team_id,
        'requester_user_id', jr.requester_user_id,
        'status', jr.status,
        'source_context', jr.source_context,
        'requested_at', jr.requested_at,
        'responded_at', jr.responded_at,
        'responded_by_user_id', jr.responded_by_user_id,
        'approved_membership_mode', jr.approved_membership_mode,
        'rejection_reason', jr.rejection_reason,
        'requester', jsonb_build_object(
          'person_id', requester_user.person_id,
          'display_name', coalesce(nullif(btrim(coalesce(requester_user.display_name, '')), ''), requester_person.nickname),
          'full_name', requester_person.full_name,
          'nickname', requester_person.nickname,
          'avatar_url', requester_user.avatar_url,
          'gender', requester_person.gender,
          'has_player', exists (
            select 1 from public.players pl where pl.person_id = requester_user.person_id
          )
        ),
        'responder', case
          when responder_user.id is null then null
          else jsonb_build_object(
            'user_id', responder_user.id,
            'display_name', coalesce(nullif(btrim(coalesce(responder_user.display_name, '')), ''), responder_person.nickname),
            'full_name', responder_person.full_name,
            'nickname', responder_person.nickname
          )
        end
      )
      order by jr.requested_at desc
    )
    from public.team_join_requests jr
    join public.users requester_user on requester_user.id = jr.requester_user_id
    join public.persons requester_person on requester_person.id = requester_user.person_id
    left join public.users responder_user on responder_user.id = jr.responded_by_user_id
    left join public.persons responder_person on responder_person.id = responder_user.person_id
    where jr.team_id = p_team_id
      and jr.status = p_status
  ), '[]'::jsonb);
end;
$$;


ALTER FUNCTION "public"."get_team_join_request_queue"("p_team_id" "uuid", "p_status" "public"."team_join_request_status") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_team_person_claim_history"("p_team_id" "uuid") RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  with authorized as (
    select public.can_manage_team_history_consolidations(p_team_id, auth.uid()) as can_read
  ),
  requests as (
    select pcr.id,
           pcr.team_id,
           pcr.claim_mode,
           pcr.status,
           pcr.requested_at,
           pcr.cancelled_at,
           pcr.resolved_at,
           pcr.rejection_reason,
           pcr.requester_snapshot,
           pcr.source_snapshot,
           pcr.resolved_by_user_id,
           pcr.cancelled_by_user_id,
           pcm.id as merge_id,
           pcm.status as merge_status,
           pcm.applied_at,
           pcm.reverted_at,
           pcm.rollback_reason,
           resolver.display_name as resolved_by_name,
           canceller.display_name as cancelled_by_name,
           reverter.display_name as reverted_by_name,
           coalesce(item_counts.total_items, 0) as merge_item_count
    from public.person_claim_requests pcr
    left join public.person_claim_merges pcm on pcm.claim_request_id = pcr.id
    left join public.users resolver on resolver.id = pcr.resolved_by_user_id
    left join public.users canceller on canceller.id = pcr.cancelled_by_user_id
    left join public.users reverter on reverter.id = pcm.reverted_by_user_id
    left join lateral (
      select count(*)::integer as total_items
      from public.person_claim_merge_items pcmi
      where pcmi.merge_id = pcm.id
    ) item_counts on true
    where pcr.team_id = p_team_id
      and (select can_read from authorized)
  )
  select case
    when not authorized.can_read then
      jsonb_build_object('items', '[]'::jsonb, 'can_manage', false)
    else
      jsonb_build_object(
        'can_manage', true,
        'items',
        coalesce(
          jsonb_agg(
            jsonb_build_object(
              'id', requests.id,
              'team_id', requests.team_id,
              'claim_mode', requests.claim_mode,
              'status', requests.status,
              'requested_at', requests.requested_at,
              'cancelled_at', requests.cancelled_at,
              'resolved_at', requests.resolved_at,
              'rejection_reason', requests.rejection_reason,
              'requester_snapshot', requests.requester_snapshot,
              'source_snapshot', requests.source_snapshot,
              'resolved_by_name', requests.resolved_by_name,
              'cancelled_by_name', requests.cancelled_by_name,
              'merge_id', requests.merge_id,
              'merge_status', requests.merge_status,
              'applied_at', requests.applied_at,
              'reverted_at', requests.reverted_at,
              'reverted_by_name', requests.reverted_by_name,
              'rollback_reason', requests.rollback_reason,
              'merge_item_count', requests.merge_item_count
            )
            order by coalesce(requests.resolved_at, requests.cancelled_at, requests.requested_at) desc
          ) filter (where requests.id is not null),
          '[]'::jsonb
        )
      )
  end
  from authorized
  left join requests on true
  group by authorized.can_read;
$$;


ALTER FUNCTION "public"."get_team_person_claim_history"("p_team_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_team_scheduled_matches"("p_team_id" "uuid", "p_include_cancelled" boolean DEFAULT false) RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  -- Mesmo SQL da versao LANGUAGE sql anterior; em plpgsql o plano fica em cache
  -- por sessao (antes: ~125 ms de planejamento a cada chamada).
  return (
    with visible_schedules as (
      select sm.*
      from public.scheduled_matches sm
      where sm.team_id = p_team_id
        and public.is_team_member(p_team_id)
        and (p_include_cancelled or sm.status <> 'CANCELLED')
    )
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'scheduled_match', to_jsonb(sm),
          'home_team_summary', jsonb_build_object(
            'id', home_team.id,
            'name', home_team.name,
            'slug', home_team.slug,
            'crest_media_id', home_team.crest_media_id,
            'crest_url', home_media.public_url
          ),
          'opponent_summary', jsonb_build_object(
            'type', sm.opponent_type,
            'team_id', opponent_team.id,
            'local_opponent_id', sm.local_opponent_id,
            'name', coalesce(opponent_team.name, sm.opponent_name),
            'slug', opponent_team.slug,
            'crest_media_id', opponent_team.crest_media_id,
            'crest_url', opponent_media.public_url,
            'contact', opponent_contact.contact_json
          ),
          'venue_summary', jsonb_build_object(
            'venue_id', sm.venue_id,
            'name', sm.venue_name_snapshot,
            'address', sm.venue_address_snapshot
          ),
          'attendance_summary', coalesce(attendance.summary, jsonb_build_object(
            'going', 0,
            'maybe', 0,
            'not_going', 0,
            'going_not_playing', 0,
            'pending', 0,
            'eligible', 0
          )),
          'attendance_groups', coalesce(attendance.groups, jsonb_build_object(
            'going', '[]'::jsonb,
            'maybe', '[]'::jsonb,
            'not_going', '[]'::jsonb,
            'going_not_playing', '[]'::jsonb,
            'pending', '[]'::jsonb
          )),
          'linked_matches', coalesce(linked.matches, '[]'::jsonb)
        )
        order by sm.match_date asc, sm.match_time asc, sm.created_at asc
      ),
      '[]'::jsonb
    )
    from visible_schedules sm
    join public.teams home_team on home_team.id = sm.team_id
    left join public.media_assets home_media on home_media.id = home_team.crest_media_id
    left join public.teams opponent_team on opponent_team.id = sm.opponent_team_id
    left join public.media_assets opponent_media on opponent_media.id = opponent_team.crest_media_id
    left join lateral (
      select jsonb_build_object(
        'id', tc.id,
        'display_name', tc.display_name,
        'contact_phone', tc.contact_phone,
        'contact_email', tc.contact_email,
        'person_id', tc.person_id,
        'user_id', tc.user_id,
        'avatar_url', contact_avatar.public_url
      ) as contact_json
      from public.team_contacts tc
      join public.team_contact_squads tcs on tcs.team_contact_id = tc.id
      join public.team_squads opponent_squad
        on opponent_squad.id = tcs.team_squad_id
       and opponent_squad.team_id = opponent_team.id
       and opponent_squad.status = 'ACTIVE'
      left join public.persons contact_person on contact_person.id = tc.person_id
      left join public.media_assets contact_avatar on contact_avatar.id = contact_person.avatar_media_id
      where sm.opponent_type = 'APP_TEAM'
        and opponent_team.id is not null
        and tc.team_id = opponent_team.id
        and tc.status = 'ACTIVE'
        and opponent_squad.modality = sm.modality
        and opponent_squad.age_category = sm.age_category
        and opponent_squad.gender_category = sm.gender_category
      order by tc.updated_at desc, tc.created_at desc
      limit 1
    ) opponent_contact on true
    left join lateral (
      with eligible as (
        select
          eligible_members.team_member_id,
          coalesce(
            jsonb_agg(distinct eligible_members.frame_type order by eligible_members.frame_type)
              filter (where eligible_members.frame_type is not null),
            '[]'::jsonb
          ) as frame_types
        from (
          select
            tp.team_member_id,
            tspfa.frame_type
          from public.team_squads ts
          join public.team_squad_players tsp on tsp.team_squad_id = ts.id and tsp.status = 'ACTIVE'
          join public.team_players tp on tp.id = tsp.team_player_id and tp.status = 'ACTIVE'
          left join public.team_squad_player_frame_assignments tspfa
            on tspfa.team_squad_id = ts.id
           and tspfa.team_player_id = tp.id
           and tspfa.status = 'ACTIVE'
          where ts.team_id = sm.team_id
            and ts.status = 'ACTIVE'
            and ts.modality = sm.modality
            and ts.age_category = sm.age_category
            and ts.gender_category = sm.gender_category
          union all
          select
            tssa.team_member_id,
            tssfa.frame_type
          from public.team_squads ts
          join public.team_squad_staff_assignments tssa on tssa.team_squad_id = ts.id and tssa.status = 'ACTIVE'
          left join public.team_squad_staff_frame_assignments tssfa
           on tssfa.team_squad_id = ts.id
           and tssfa.team_member_id = tssa.team_member_id
           and tssfa.role = tssa.role
           and tssfa.status = 'ACTIVE'
          where ts.team_id = sm.team_id
            and ts.status = 'ACTIVE'
            and ts.modality = sm.modality
            and ts.age_category = sm.age_category
            and ts.gender_category = sm.gender_category
        ) eligible_members
        group by eligible_members.team_member_id
      ),
      rows as (
        select
          tm.id as team_member_id,
          p.id as person_id,
          p.full_name,
          p.nickname,
          avatar.public_url as avatar_url,
          coalesce(mar.response_status, 'PENDING'::public.attendance_response_status) as response_status,
          mar.responded_at,
          e.frame_types
        from eligible e
        join public.team_members tm on tm.id = e.team_member_id
        join public.persons p on p.id = tm.person_id
        left join public.media_assets avatar on avatar.id = p.avatar_media_id
        left join public.match_attendance_responses mar
          on mar.scheduled_match_id = sm.id
         and mar.team_member_id = tm.id
        where tm.membership_status = 'ACTIVE'
          and tm.merge_status = 'ACTIVE'
      ),
      packed as (
        select
          response_status,
          jsonb_agg(
            jsonb_build_object(
              'team_member_id', team_member_id,
              'person_id', person_id,
              'full_name', full_name,
              'nickname', nickname,
              'avatar_url', avatar_url,
              'response_status', response_status,
              'responded_at', responded_at,
              'frame_types', frame_types
            )
            order by full_name
          ) as members,
          count(*) as member_count
        from rows
        group by response_status
      )
      select
        jsonb_build_object(
          'going', coalesce(sum(member_count) filter (where response_status = 'GOING'), 0),
          'maybe', coalesce(sum(member_count) filter (where response_status = 'MAYBE'), 0),
          'not_going', coalesce(sum(member_count) filter (where response_status in ('NOT_GOING', 'CONFIRMED_NO_SHOW')), 0),
          'going_not_playing', coalesce(sum(member_count) filter (where response_status = 'GOING_NOT_PLAYING'), 0),
          'pending', coalesce(sum(member_count) filter (where response_status = 'PENDING'), 0),
          'eligible', coalesce(sum(member_count), 0)
        ) as summary,
        jsonb_build_object(
          'going', coalesce((select members from packed where response_status = 'GOING'), '[]'::jsonb),
          'maybe', coalesce((select members from packed where response_status = 'MAYBE'), '[]'::jsonb),
          'not_going', coalesce((
            select jsonb_agg(member)
            from (
              select jsonb_array_elements(members) as member
              from packed
              where response_status in ('NOT_GOING', 'CONFIRMED_NO_SHOW')
            ) not_going_rows
          ), '[]'::jsonb),
          'going_not_playing', coalesce((select members from packed where response_status = 'GOING_NOT_PLAYING'), '[]'::jsonb),
          'pending', coalesce((select members from packed where response_status = 'PENDING'), '[]'::jsonb)
        ) as groups
      from packed
    ) attendance on true
    left join lateral (
      select jsonb_agg(to_jsonb(m) order by m.created_at asc) as matches
      from public.matches m
      where m.scheduled_match_id = sm.id
    ) linked on true
  );
end;
$$;


ALTER FUNCTION "public"."get_team_scheduled_matches"("p_team_id" "uuid", "p_include_cancelled" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."guard_users_identity_columns"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  if current_user in ('anon', 'authenticated') and (
       new.id is distinct from old.id
    or new.person_id is distinct from old.person_id
    or new.username is distinct from old.username
    or new.deleted_at is distinct from old.deleted_at
    or new.terms_accepted_at is distinct from old.terms_accepted_at
    or new.created_at is distinct from old.created_at
  ) then
    raise exception 'users identity columns can only be changed through RPCs'
      using errcode = '42501';
  end if;

  return new;
end;
$$;


ALTER FUNCTION "public"."guard_users_identity_columns"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_active_director_team_member"("p_team_member_id" "uuid", "p_team_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  select exists (
    select 1
    from public.team_members tm
    join public.users u on u.person_id = tm.person_id and u.deleted_at is null
    join public.user_team_roles utr on utr.user_id = u.id
      and utr.team_id = tm.team_id
      and utr.role = 'DIRECTOR'
      and utr.revoked_at is null
    where tm.id = p_team_member_id
      and tm.team_id = p_team_id
      and tm.membership_status = 'ACTIVE'
  );
$$;


ALTER FUNCTION "public"."is_active_director_team_member"("p_team_member_id" "uuid", "p_team_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_app_admin"("p_user_id" "uuid" DEFAULT "auth"."uid"()) RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  select coalesce(
    exists (
      select 1
      from public.app_admins aa
      where aa.user_id = p_user_id
        and aa.revoked_at is null
    ),
    false
  );
$$;


ALTER FUNCTION "public"."is_app_admin"("p_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_reserved_username"("p_username" "text") RETURNS boolean
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  select lower(coalesce(p_username, '')) in (
    'admin',
    'api',
    'app',
    'auth',
    'buscar',
    'configuracoes',
    'conta',
    'explorar',
    'futstats',
    'home',
    'inicio',
    'login',
    'me',
    'notifications',
    'notificacoes',
    'perfil',
    'search',
    'settings',
    'signup',
    'suporte',
    'team',
    'teams',
    'time',
    'times',
    'user',
    'users'
  );
$$;


ALTER FUNCTION "public"."is_reserved_username"("p_username" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_team_manager"("p_team_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  select public.is_app_admin()
    or exists (
      select 1
      from public.user_team_roles r
      where r.team_id = p_team_id
        and r.user_id = auth.uid()
        and r.role in ('DIRECTOR', 'PRESIDENT')
        and r.revoked_at is null
    );
$$;


ALTER FUNCTION "public"."is_team_manager"("p_team_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_team_member"("p_team_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  select public.is_app_admin()
    or exists (
      select 1
      from public.users u
      join public.team_members tm on tm.person_id = u.person_id
      where u.id = auth.uid()
        and tm.team_id = p_team_id
        and tm.membership_status = 'ACTIVE'
    );
$$;


ALTER FUNCTION "public"."is_team_member"("p_team_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."make_slug"("value" "text") RETURNS "text"
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  select trim(both '-' from regexp_replace(public.normalize_search_text(value), '[^a-z0-9]+', '-', 'g'));
$$;


ALTER FUNCTION "public"."make_slug"("value" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."mark_notification_read"("p_notification_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  notification_row public.notifications%rowtype;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  update public.notifications
  set status = case when status = 'UNREAD' then 'READ' else status end,
      read_at = coalesce(read_at, now()),
      updated_at = now()
  where id = p_notification_id
    and recipient_user_id = auth.uid()
  returning * into notification_row;

  if notification_row.id is null then
    raise exception 'NOTIFICATION_NOT_FOUND';
  end if;

  return jsonb_build_object(
    'id', notification_row.id,
    'status', notification_row.status,
    'read_at', notification_row.read_at,
    'archived_at', notification_row.archived_at
  );
end;
$$;


ALTER FUNCTION "public"."mark_notification_read"("p_notification_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."normalize_login_phone_digits"("p_value" "text") RETURNS "text"
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  select nullif(regexp_replace(coalesce(p_value, ''), '\D', '', 'g'), '');
$$;


ALTER FUNCTION "public"."normalize_login_phone_digits"("p_value" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."normalize_match_frame_type"("p_value" "text", "p_frame_count" integer) RETURNS "public"."match_frame_type"
    LANGUAGE "plpgsql" STABLE
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  normalized text := upper(nullif(btrim(coalesce(p_value, '')), ''));
begin
  if p_frame_count = 1 then
    if normalized is null or normalized in ('UNIQUE_FRAME', 'UNASSIGNED') then
      return 'UNIQUE_FRAME'::public.match_frame_type;
    end if;
    raise exception 'INVALID_FRAME_FOR_SINGLE_FRAME_MATCH' using errcode = '23514';
  end if;

  if normalized in ('SECOND_FRAME', 'FIRST_FRAME') then
    return normalized::public.match_frame_type;
  end if;

  raise exception 'INVALID_FRAME_FOR_TWO_FRAME_MATCH' using errcode = '23514';
end;
$$;


ALTER FUNCTION "public"."normalize_match_frame_type"("p_value" "text", "p_frame_count" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."normalize_schedule_age_category"("p_value" "text") RETURNS "public"."team_squad_age_category"
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  select case nullif(btrim(coalesce(p_value, '')), '')
    when 'OPEN' then 'ADULT'::public.team_squad_age_category
    when 'YOUTH' then 'SUB_17'::public.team_squad_age_category
    when 'U17' then 'SUB_17'::public.team_squad_age_category
    when 'U20' then 'SUB_20'::public.team_squad_age_category
    when 'O35' then 'ADULT'::public.team_squad_age_category
    when 'O40' then 'ADULT'::public.team_squad_age_category
    when 'O50' then 'ADULT'::public.team_squad_age_category
    when 'O55' then 'ADULT'::public.team_squad_age_category
    else p_value::public.team_squad_age_category
  end;
$$;


ALTER FUNCTION "public"."normalize_schedule_age_category"("p_value" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."normalize_search_text"("value" "text") RETURNS "text"
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  select nullif(
    regexp_replace(
      lower(extensions.unaccent(coalesce(value, ''))),
      '\s+',
      ' ',
      'g'
    ),
    ''
  );
$$;


ALTER FUNCTION "public"."normalize_search_text"("value" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."notify_team_presidency_election_opened"("p_election_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  election_row public.team_presidency_elections%rowtype;
  team_row public.teams%rowtype;
  candidate_user_id uuid;
  creator_user_id uuid;
  candidate_display_name text;
  creator_display_name text;
  recipient_row record;
begin
  select * into election_row
  from public.team_presidency_elections
  where id = p_election_id;

  if election_row.id is null then
    raise exception 'TEAM_PRESIDENCY_ELECTION_NOT_FOUND';
  end if;

  select * into team_row
  from public.teams
  where id = election_row.team_id;

  select
    u.id,
    coalesce(nullif(btrim(coalesce(u.display_name, '')), ''), nullif(btrim(coalesce(p.full_name, '')), ''), p.nickname, 'Dirigente')
  into candidate_user_id, candidate_display_name
  from public.team_members tm
  join public.persons p on p.id = tm.person_id
  left join public.users u on u.person_id = p.id and u.deleted_at is null
  where tm.id = election_row.candidate_team_member_id;

  select
    u.id,
    coalesce(nullif(btrim(coalesce(u.display_name, '')), ''), nullif(btrim(coalesce(p.full_name, '')), ''), p.nickname, 'Dirigente')
  into creator_user_id, creator_display_name
  from public.team_members tm
  join public.persons p on p.id = tm.person_id
  left join public.users u on u.person_id = p.id and u.deleted_at is null
  where tm.id = election_row.created_by_team_member_id;

  for recipient_row in
    select distinct utr.user_id, utr.role
    from public.user_team_roles utr
    join public.users u on u.id = utr.user_id and u.deleted_at is null
    where utr.team_id = election_row.team_id
      and utr.role in ('DIRECTOR', 'PRESIDENT')
      and utr.revoked_at is null
      and utr.user_id <> creator_user_id
  loop
    if not exists (
      select 1
      from public.notifications n
      where n.recipient_user_id = recipient_row.user_id
        and n.type = 'TEAM_PRESIDENCY_ELECTION_OPENED'
        and n.payload ->> 'presidency_election_id' = election_row.id::text
    ) then
      perform public.create_notification(
        recipient_row.user_id,
        'TEAM_PRESIDENCY_ELECTION_OPENED',
        'Votação de presidência aberta',
        'Foi aberta uma votação para que ' || candidate_display_name || ' seja o novo presidente do time ' || team_row.name || '.',
        '/notifications?presidency_election_id=' || election_row.id::text,
        jsonb_build_object(
          'team_id', election_row.team_id,
          'team_name', team_row.name,
          'presidency_election_id', election_row.id,
          'candidate_team_member_id', election_row.candidate_team_member_id,
          'candidate_display_name', candidate_display_name,
          'created_by_team_member_id', election_row.created_by_team_member_id,
          'created_by_display_name', creator_display_name,
          'can_vote', recipient_row.role = 'DIRECTOR' and recipient_row.user_id <> candidate_user_id,
          'notification_context', 'TEAM_PRESIDENCY_ELECTION_OPENED'
        )
      );
    end if;
  end loop;
end;
$$;


ALTER FUNCTION "public"."notify_team_presidency_election_opened"("p_election_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."person_claim_column_exists"("p_table_name" "text", "p_column_name" "text") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  select exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = p_table_name
      and column_name = p_column_name
  );
$$;


ALTER FUNCTION "public"."person_claim_column_exists"("p_table_name" "text", "p_column_name" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."person_claim_delete_record_from_audit"("p_table_name" "text", "p_record_id" "uuid", "p_record_pk" "jsonb", "p_new_value" "jsonb") RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare
  affected_count integer := 0;
  predicate text;
  pk_payload jsonb;
begin
  if not public.person_claim_table_exists(p_table_name) then
    return 0;
  end if;

  if p_record_id is not null and public.person_claim_column_exists(p_table_name, 'id') then
    execute format('delete from public.%I where id = $1', p_table_name)
    using p_record_id;

    get diagnostics affected_count = row_count;
    return affected_count;
  end if;

  pk_payload := case
    when p_record_pk is not null and p_record_pk <> '{}'::jsonb then p_record_pk
    when p_new_value is not null and jsonb_typeof(p_new_value) = 'object' then p_new_value
    else '{}'::jsonb
  end;

  if pk_payload = '{}'::jsonb then
    return 0;
  end if;

  select string_agg(format('target.%I is not distinct from restored.%I', key, key), ' and ')
  into predicate
  from jsonb_object_keys(pk_payload) as key
  where public.person_claim_column_exists(p_table_name, key);

  if predicate is null then
    return 0;
  end if;

  execute format(
    'with restored as (
       select *
       from jsonb_populate_record(null::public.%I, $1)
     )
     delete from public.%I target
     using restored
     where %s',
    p_table_name,
    p_table_name,
    predicate
  )
  using pk_payload;

  get diagnostics affected_count = row_count;
  return affected_count;
end;
$_$;


ALTER FUNCTION "public"."person_claim_delete_record_from_audit"("p_table_name" "text", "p_record_id" "uuid", "p_record_pk" "jsonb", "p_new_value" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."person_claim_insert_record_from_audit"("p_table_name" "text", "p_record_id" "uuid", "p_old_value" "jsonb") RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare
  affected_count integer := 0;
  payload jsonb;
begin
  if p_old_value is null or jsonb_typeof(p_old_value) <> 'object' then
    return 0;
  end if;

  if not public.person_claim_table_exists(p_table_name) then
    return 0;
  end if;

  payload := case
    when p_record_id is not null and not (p_old_value ? 'id') and public.person_claim_column_exists(p_table_name, 'id')
      then p_old_value || jsonb_build_object('id', p_record_id)
    else p_old_value
  end;

  execute format(
    'insert into public.%I
     select *
     from jsonb_populate_record(null::public.%I, $1)
     on conflict do nothing',
    p_table_name,
    p_table_name
  )
  using payload;

  get diagnostics affected_count = row_count;
  return affected_count;
end;
$_$;


ALTER FUNCTION "public"."person_claim_insert_record_from_audit"("p_table_name" "text", "p_record_id" "uuid", "p_old_value" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."person_claim_repoint_uuid_column"("p_merge_id" "uuid", "p_table_name" "text", "p_column_name" "text", "p_source_id" "uuid", "p_target_id" "uuid") RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare
  affected_count integer := 0;
  row_record record;
begin
  if p_source_id is null or p_target_id is null or p_source_id = p_target_id then
    return 0;
  end if;

  if not public.person_claim_table_exists(p_table_name) then
    return 0;
  end if;

  if not public.person_claim_column_exists(p_table_name, p_column_name) then
    return 0;
  end if;

  for row_record in execute format(
    'select id from public.%I where %I = $1',
    p_table_name,
    p_column_name
  )
  using p_source_id
  loop
    perform public.record_person_claim_merge_item(
      p_merge_id,
      'UPDATE',
      p_table_name,
      row_record.id,
      p_column_name,
      to_jsonb(p_source_id),
      to_jsonb(p_target_id)
    );
    affected_count := affected_count + 1;
  end loop;

  execute format(
    'update public.%I set %I = $1 where %I = $2',
    p_table_name,
    p_column_name,
    p_column_name
  )
  using p_target_id, p_source_id;

  return affected_count;
end;
$_$;


ALTER FUNCTION "public"."person_claim_repoint_uuid_column"("p_merge_id" "uuid", "p_table_name" "text", "p_column_name" "text", "p_source_id" "uuid", "p_target_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."person_claim_restore_column_from_json"("p_table_name" "text", "p_record_id" "uuid", "p_column_name" "text", "p_value" "jsonb") RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare
  affected_count integer := 0;
begin
  if p_record_id is null or p_column_name is null then
    return 0;
  end if;

  if not public.person_claim_table_exists(p_table_name) then
    return 0;
  end if;

  if not public.person_claim_column_exists(p_table_name, 'id')
    or not public.person_claim_column_exists(p_table_name, p_column_name)
  then
    return 0;
  end if;

  execute format(
    'update public.%I target
     set %I = (
       select restored.%I
       from jsonb_populate_record(null::public.%I, jsonb_build_object(%L, $1)) restored
     )
     where target.id = $2',
    p_table_name,
    p_column_name,
    p_column_name,
    p_table_name,
    p_column_name
  )
  using p_value, p_record_id;

  get diagnostics affected_count = row_count;
  return affected_count;
end;
$_$;


ALTER FUNCTION "public"."person_claim_restore_column_from_json"("p_table_name" "text", "p_record_id" "uuid", "p_column_name" "text", "p_value" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."person_claim_restore_record_from_json"("p_table_name" "text", "p_record_id" "uuid", "p_row" "jsonb") RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare
  affected_count integer := 0;
  set_clause text;
begin
  if p_record_id is null or p_row is null or jsonb_typeof(p_row) <> 'object' then
    return 0;
  end if;

  if not public.person_claim_table_exists(p_table_name) then
    return 0;
  end if;

  if not public.person_claim_column_exists(p_table_name, 'id') then
    return 0;
  end if;

  select string_agg(format('%I = restored.%I', c.column_name, c.column_name), ', ')
  into set_clause
  from information_schema.columns c
  where c.table_schema = 'public'
    and c.table_name = p_table_name
    and c.column_name <> 'id'
    and p_row ? c.column_name;

  if set_clause is null then
    return 0;
  end if;

  execute format(
    'with restored as (
       select *
       from jsonb_populate_record(null::public.%I, $1)
     )
     update public.%I target
     set %s
     from restored
     where target.id = $2',
    p_table_name,
    p_table_name,
    set_clause
  )
  using p_row, p_record_id;

  get diagnostics affected_count = row_count;
  return affected_count;
end;
$_$;


ALTER FUNCTION "public"."person_claim_restore_record_from_json"("p_table_name" "text", "p_record_id" "uuid", "p_row" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."person_claim_table_exists"("p_table_name" "text") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  select to_regclass('public.' || p_table_name) is not null;
$$;


ALTER FUNCTION "public"."person_claim_table_exists"("p_table_name" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."prevent_invalid_active_role_conflicts"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  has_director boolean;
  has_president boolean;
  has_committee boolean;
begin
  if new.revoked_at is not null then
    return new;
  end if;

  select exists (
    select 1 from public.user_team_roles r
    where r.user_id = new.user_id
      and r.team_id = new.team_id
      and r.role = 'DIRECTOR'
      and r.revoked_at is null
      and r.id <> new.id
  ) into has_director;

  select exists (
    select 1 from public.user_team_roles r
    where r.user_id = new.user_id
      and r.team_id = new.team_id
      and r.role = 'PRESIDENT'
      and r.revoked_at is null
      and r.id <> new.id
  ) into has_president;

  select exists (
    select 1 from public.user_team_roles r
    where r.user_id = new.user_id
      and r.team_id = new.team_id
      and r.role = 'COMMITTEE'
      and r.revoked_at is null
      and r.id <> new.id
  ) into has_committee;

  if new.role = 'DIRECTOR' and (has_president or has_committee) then
    raise exception 'TEAM_ROLE_CONFLICT';
  end if;

  if new.role = 'PRESIDENT' and (has_director or has_committee) then
    raise exception 'TEAM_ROLE_CONFLICT';
  end if;

  if new.role = 'COMMITTEE' and (has_director or has_president) then
    raise exception 'TEAM_ROLE_CONFLICT';
  end if;

  return new;
end;
$$;


ALTER FUNCTION "public"."prevent_invalid_active_role_conflicts"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."promote_team_member_to_president"("p_team_id" "uuid", "p_team_member_id" "uuid", "p_granted_by_user_id" "uuid" DEFAULT NULL::"uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  candidate_user_id uuid;
begin
  select u.id into candidate_user_id
  from public.team_members tm
  join public.users u on u.person_id = tm.person_id and u.deleted_at is null
  where tm.id = p_team_member_id
    and tm.team_id = p_team_id
    and tm.membership_status = 'ACTIVE'
  limit 1;

  if candidate_user_id is null then
    raise exception 'TEAM_PRESIDENCY_CANDIDATE_USER_REQUIRED';
  end if;

  update public.user_team_roles
  set revoked_at = coalesce(revoked_at, now())
  where team_id = p_team_id
    and user_id = candidate_user_id
    and role in ('DIRECTOR', 'COMMITTEE')
    and revoked_at is null;

  update public.user_team_roles
  set revoked_at = coalesce(revoked_at, now())
  where team_id = p_team_id
    and role = 'PRESIDENT'
    and user_id <> candidate_user_id
    and revoked_at is null;

  update public.user_team_roles
  set revoked_at = null
  where team_id = p_team_id
    and user_id = candidate_user_id
    and role = 'PRESIDENT';

  if not found then
    insert into public.user_team_roles (
      user_id,
      team_id,
      role,
      granted_by_user_id
    )
    values (
      candidate_user_id,
      p_team_id,
      'PRESIDENT',
      p_granted_by_user_id
    );
  end if;

  update public.team_squad_staff_assignments
  set status = 'INACTIVE',
      ended_at = coalesce(ended_at, now())
  where team_member_id = p_team_member_id
    and role = 'DIRECTOR'
    and status = 'ACTIVE';

  update public.team_squad_staff_assignments tssa
  set status = 'INACTIVE',
      ended_at = coalesce(tssa.ended_at, now())
  from public.team_squads ts
  where tssa.team_squad_id = ts.id
    and ts.team_id = p_team_id
    and tssa.role = 'PRESIDENT'
    and tssa.team_member_id <> p_team_member_id
    and tssa.status = 'ACTIVE';

  insert into public.team_squad_staff_assignments (
    team_squad_id,
    team_member_id,
    role,
    status,
    assigned_at,
    created_by_user_id
  )
  select
    ts.id,
    p_team_member_id,
    'PRESIDENT',
    'ACTIVE',
    now(),
    p_granted_by_user_id
  from public.team_squads ts
  where ts.team_id = p_team_id
    and ts.status = 'ACTIVE'
    and not exists (
      select 1
      from public.team_squad_staff_assignments existing
      where existing.team_squad_id = ts.id
        and existing.team_member_id = p_team_member_id
        and existing.role = 'PRESIDENT'
        and existing.status = 'ACTIVE'
    );
end;
$$;


ALTER FUNCTION "public"."promote_team_member_to_president"("p_team_id" "uuid", "p_team_member_id" "uuid", "p_granted_by_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."recalculate_player_profile_completeness"("p_player_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  declared_modalities_count integer := 0;
  valid_positions_count integer := 0;
  enriched_fields_count integer := 0;
  next_status public.player_profile_completeness_status := 'INCOMPLETE';
begin
  if p_player_id is null then
    return;
  end if;

  select count(*)
    into declared_modalities_count
  from public.player_modalities pm
  where pm.player_id = p_player_id;

  select count(*)
    into valid_positions_count
  from public.player_positions pp
  join public.modality_positions mp
    on mp.id = pp.modality_position_id
  where pp.player_id = p_player_id
    and exists (
      select 1
      from public.player_modalities pm
      where pm.player_id = pp.player_id
        and pm.modality = mp.modality
    );

  select
    (case when p.dominant_foot is not null then 1 else 0 end) +
    (case when p.birth_date is not null then 1 else 0 end) +
    (case when p.height_cm is not null then 1 else 0 end) +
    (case when p.weight_kg is not null then 1 else 0 end)
    into enriched_fields_count
  from public.players p
  where p.id = p_player_id;

  if declared_modalities_count >= 1 and valid_positions_count >= 1 then
    next_status := 'BASIC_COMPLETE';

    if enriched_fields_count >= 2 then
      next_status := 'ENRICHED';
    end if;
  else
    next_status := 'INCOMPLETE';
  end if;

  update public.players
  set
    profile_completeness_status = next_status,
    updated_at = now()
  where id = p_player_id;
end;
$$;


ALTER FUNCTION "public"."recalculate_player_profile_completeness"("p_player_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."record_person_claim_merge_item"("p_merge_id" "uuid", "p_operation" "public"."person_claim_merge_item_operation", "p_table_name" "text", "p_record_id" "uuid", "p_column_name" "text" DEFAULT NULL::"text", "p_old_value" "jsonb" DEFAULT NULL::"jsonb", "p_new_value" "jsonb" DEFAULT NULL::"jsonb", "p_record_pk" "jsonb" DEFAULT '{}'::"jsonb") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  insert into public.person_claim_merge_items (
    merge_id,
    operation,
    table_name,
    record_id,
    record_pk,
    column_name,
    old_value,
    new_value
  )
  values (
    p_merge_id,
    p_operation,
    p_table_name,
    p_record_id,
    coalesce(p_record_pk, '{}'::jsonb),
    p_column_name,
    p_old_value,
    p_new_value
  );
end;
$$;


ALTER FUNCTION "public"."record_person_claim_merge_item"("p_merge_id" "uuid", "p_operation" "public"."person_claim_merge_item_operation", "p_table_name" "text", "p_record_id" "uuid", "p_column_name" "text", "p_old_value" "jsonb", "p_new_value" "jsonb", "p_record_pk" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."reject_person_claim_request"("p_claim_request_id" "uuid", "p_reason" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  perform public.ensure_app_admin_person_claim_recipient(p_claim_request_id);
  return public.reject_person_claim_request_impl(p_claim_request_id, p_reason);
end;
$$;


ALTER FUNCTION "public"."reject_person_claim_request"("p_claim_request_id" "uuid", "p_reason" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."reject_person_claim_request_impl"("p_claim_request_id" "uuid", "p_reason" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  claim_request public.person_claim_requests%rowtype;
  team_row public.teams%rowtype;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select * into claim_request
  from public.person_claim_requests
  where id = p_claim_request_id;

  if claim_request.id is null then
    raise exception 'PERSON_CLAIM_REQUEST_NOT_FOUND';
  end if;

  if not exists (
    select 1
    from public.person_claim_request_notifications pcrn
    where pcrn.claim_request_id = claim_request.id
      and pcrn.recipient_user_id = auth.uid()
  ) then
    raise exception 'PERSON_CLAIM_APPROVER_REQUIRED';
  end if;

  if claim_request.status <> 'PENDING' then
    return jsonb_build_object(
      'claim_request', jsonb_build_object(
        'id', claim_request.id,
        'status', claim_request.status,
        'resolved_at', claim_request.resolved_at,
        'resolved_by_user_id', claim_request.resolved_by_user_id,
        'rejection_reason', claim_request.rejection_reason
      ),
      'read_only', true
    );
  end if;

  select * into team_row
  from public.teams
  where id = claim_request.team_id;

  update public.person_claim_requests
  set status = 'REJECTED',
      resolved_at = now(),
      resolved_by_user_id = auth.uid(),
      rejection_reason = nullif(btrim(coalesce(p_reason, '')), ''),
      updated_at = now()
  where id = claim_request.id
  returning * into claim_request;

  update public.notifications n
  set status = case when n.status = 'UNREAD' then 'READ' else n.status end,
      read_at = coalesce(n.read_at, now()),
      updated_at = now()
  from public.person_claim_request_notifications pcrn
  where pcrn.claim_request_id = claim_request.id
    and pcrn.notification_id = n.id
    and n.status <> 'ARCHIVED';

  perform public.create_notification(
    claim_request.requester_user_id,
    'TEAM_PERSON_CLAIM_REQUEST_REJECTED',
    'Solicitacao de historico recusada',
    'O time ' || coalesce(team_row.name, 'selecionado') || ' recusou sua solicitacao de historico.',
    '/notifications?person_claim_request_id=' || claim_request.id::text,
    jsonb_build_object(
      'team_id', claim_request.team_id,
      'team_name', team_row.name,
      'person_claim_request_id', claim_request.id,
      'notification_context', 'TEAM_PERSON_CLAIM_REQUEST_REJECTED'
    )
  );

  return jsonb_build_object(
    'claim_request', jsonb_build_object(
      'id', claim_request.id,
      'status', claim_request.status,
      'resolved_at', claim_request.resolved_at,
      'resolved_by_user_id', claim_request.resolved_by_user_id,
      'rejection_reason', claim_request.rejection_reason
    )
  );
end;
$$;


ALTER FUNCTION "public"."reject_person_claim_request_impl"("p_claim_request_id" "uuid", "p_reason" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."reject_team_join_request"("p_request_id" "uuid", "p_reason" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  join_request_row public.team_join_requests%rowtype;
  requester_user public.users%rowtype;
  team_row public.teams%rowtype;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  perform public.bootstrap_current_user();

  select * into join_request_row
  from public.team_join_requests
  where id = p_request_id;

  if not found then
    raise exception 'TEAM_JOIN_REQUEST_NOT_FOUND';
  end if;

  if not public.is_team_manager(join_request_row.team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED';
  end if;

  if join_request_row.status <> 'PENDING' then
    return jsonb_build_object(
      'join_request', jsonb_build_object(
        'id', join_request_row.id,
        'status', join_request_row.status,
        'approved_membership_mode', join_request_row.approved_membership_mode,
        'responded_at', join_request_row.responded_at,
        'responded_by_user_id', join_request_row.responded_by_user_id
      ),
      'read_only', true
    );
  end if;

  select * into requester_user
  from public.users
  where id = join_request_row.requester_user_id;

  select * into team_row
  from public.teams
  where id = join_request_row.team_id;

  update public.team_join_requests
  set status = 'REJECTED',
      approved_membership_mode = null,
      responded_at = now(),
      responded_by_user_id = auth.uid(),
      rejection_reason = nullif(btrim(coalesce(p_reason, '')), ''),
      cancelled_at = null,
      updated_at = now()
  where id = join_request_row.id
  returning * into join_request_row;

  perform public.archive_join_request_operational_notifications(join_request_row.id);

  perform public.create_notification(
    requester_user.id,
    'TEAM_JOIN_REQUEST_REJECTED',
    'Solicitacao recusada',
    'O time ' || team_row.name || ' nao aprovou sua solicitacao neste momento.',
    '/notifications?join_request_id=' || join_request_row.id::text,
    jsonb_build_object(
      'team_id', team_row.id,
      'team_name', team_row.name,
      'join_request_id', join_request_row.id,
      'notification_context', 'TEAM_JOIN_REQUEST_REJECTED'
    )
  );

  return jsonb_build_object(
    'join_request', jsonb_build_object(
      'id', join_request_row.id,
      'status', join_request_row.status,
      'responded_at', join_request_row.responded_at,
      'responded_by_user_id', join_request_row.responded_by_user_id,
      'rejection_reason', join_request_row.rejection_reason
    )
  );
end;
$$;


ALTER FUNCTION "public"."reject_team_join_request"("p_request_id" "uuid", "p_reason" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."release_scheduled_match"("p_scheduled_match_id" "uuid", "p_payload" "jsonb" DEFAULT '{}'::"jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  scheduled_row public.scheduled_matches%rowtype;
  visibility_at_value timestamptz;
  counterpart_id_value uuid;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  select * into scheduled_row from public.scheduled_matches where id = p_scheduled_match_id for update;
  if not found then raise exception 'SCHEDULED_MATCH_NOT_FOUND' using errcode = '23503'; end if;
  if not public.is_team_manager(scheduled_row.team_id) then raise exception 'TEAM_MANAGER_REQUIRED' using errcode = '42501'; end if;
  if scheduled_row.status = 'CANCELLED' then raise exception 'SCHEDULED_MATCH_CANCELLED' using errcode = '23514'; end if;
  if coalesce((p_payload ->> 'release_now')::boolean, false) then visibility_at_value := now(); else visibility_at_value := coalesce(nullif(p_payload ->> 'team_visibility_at', '')::timestamptz, now()); end if;
  update public.scheduled_matches
  set status = 'RELEASED_TO_TEAM', team_visibility_at = visibility_at_value, confirmed_by_user_id = coalesce(confirmed_by_user_id, auth.uid()), confirmed_at = coalesce(confirmed_at, now())
  where id = p_scheduled_match_id
  returning * into scheduled_row;
  counterpart_id_value := public.sync_scheduled_match_counterpart(scheduled_row.id);
  select * into scheduled_row from public.scheduled_matches where id = scheduled_row.id;
  return jsonb_build_object('scheduled_match', to_jsonb(scheduled_row), 'counterpart_scheduled_match_id', counterpart_id_value);
end;
$$;


ALTER FUNCTION "public"."release_scheduled_match"("p_scheduled_match_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."resolve_login_identifier"("p_identifier" "text") RETURNS "text"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
declare
  identifier_value text := lower(btrim(coalesce(p_identifier, '')));
  username_candidate text;
  phone_digits text;
  resolved_email text;
begin
  if identifier_value = '' then
    return null;
  end if;

  username_candidate := lower(btrim(regexp_replace(identifier_value, '^@+', '')));

  if username_candidate <> '' and position('@' in username_candidate) = 0 then
    select au.email
      into resolved_email
      from public.users u
      join auth.users au on au.id = u.id
     where u.username = username_candidate
       and u.deleted_at is null
       and au.deleted_at is null
     limit 1;

    if resolved_email is not null then
      return resolved_email;
    end if;
  end if;

  if position('@' in identifier_value) > 0 then
    return null;
  end if;

  phone_digits := public.normalize_login_phone_digits(identifier_value);

  if phone_digits is not null and char_length(phone_digits) in (10, 11, 12, 13) then
    select au.email
      into resolved_email
      from public.users u
      join auth.users au on au.id = u.id
     where (
       public.normalize_login_phone_digits(u.contact_phone) = phone_digits
       or public.normalize_login_phone_digits(u.contact_phone) = concat('55', phone_digits)
       or concat('55', public.normalize_login_phone_digits(u.contact_phone)) = phone_digits
     )
       and u.deleted_at is null
       and au.deleted_at is null
     order by u.created_at asc
     limit 1;

    if resolved_email is not null then
      return resolved_email;
    end if;
  end if;

  return null;
end;
$$;


ALTER FUNCTION "public"."resolve_login_identifier"("p_identifier" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."resolve_schedule_gender_category"("p_team_id" "uuid", "p_modality" "public"."sport_modality", "p_age_category" "public"."team_squad_age_category", "p_payload" "jsonb") RETURNS "public"."team_squad_gender_category"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  payload_gender public.team_squad_gender_category;
  inferred_gender public.team_squad_gender_category;
begin
  if p_payload ? 'gender_category' and nullif(p_payload ->> 'gender_category', '') is not null then
    payload_gender := (p_payload ->> 'gender_category')::public.team_squad_gender_category;
    return payload_gender;
  end if;

  select ts.gender_category
    into inferred_gender
  from public.team_squads ts
  where ts.team_id = p_team_id
    and ts.status = 'ACTIVE'
    and ts.modality = p_modality
    and (p_age_category is null or ts.age_category = p_age_category)
  order by case ts.gender_category
    when 'MALE' then 1
    when 'FEMALE' then 2
    when 'MIXED' then 3
    else 4
  end, ts.display_order, ts.created_at
  limit 1;

  return coalesce(inferred_gender, 'NOT_APPLICABLE'::public.team_squad_gender_category);
end;
$$;


ALTER FUNCTION "public"."resolve_schedule_gender_category"("p_team_id" "uuid", "p_modality" "public"."sport_modality", "p_age_category" "public"."team_squad_age_category", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."resolve_schedule_opponent"("p_team_id" "uuid", "p_opponent" "jsonb") RETURNS TABLE("opponent_type" "public"."scheduled_match_opponent_type", "opponent_team_id" "uuid", "local_opponent_id" "uuid", "opponent_name" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  type_value text := upper(nullif(btrim(coalesce(p_opponent ->> 'type', 'LOCAL_OPPONENT')), ''));
  app_team_id_value uuid;
  local_opponent_id_value uuid;
  name_value text := nullif(btrim(coalesce(p_opponent ->> 'name', '')), '');
  crest_media_id_value uuid;
begin
  if type_value = 'APP_TEAM' then
    app_team_id_value := nullif(p_opponent ->> 'opponent_team_id', '')::uuid;
    if app_team_id_value is null then
      raise exception 'OPPONENT_TEAM_REQUIRED' using errcode = '23514';
    end if;

    select t.name into name_value from public.teams t where t.id = app_team_id_value;
    if name_value is null then
      raise exception 'OPPONENT_TEAM_NOT_FOUND' using errcode = '23503';
    end if;

    opponent_type := 'APP_TEAM';
    opponent_team_id := app_team_id_value;
    local_opponent_id := null;
    opponent_name := name_value;
    return next;
    return;
  end if;

  if type_value <> 'LOCAL_OPPONENT' then
    raise exception 'INVALID_OPPONENT_TYPE' using errcode = '23514';
  end if;

  if nullif(p_opponent ->> 'local_opponent_id', '') is not null then
    local_opponent_id_value := (p_opponent ->> 'local_opponent_id')::uuid;
    select lo.name into name_value
    from public.local_opponents lo
    where lo.id = local_opponent_id_value
      and lo.team_id = p_team_id
      and lo.archived_at is null;
    if name_value is null then
      raise exception 'LOCAL_OPPONENT_NOT_FOUND' using errcode = '23503';
    end if;
  else
    if name_value is null then
      raise exception 'LOCAL_OPPONENT_NAME_REQUIRED' using errcode = '23514';
    end if;
    if nullif(p_opponent ->> 'crest_media_id', '') is not null then
      crest_media_id_value := (p_opponent ->> 'crest_media_id')::uuid;
    end if;

    insert into public.local_opponents (team_id, name, search_name, crest_media_id, contact_name, contact_phone, notes, metadata, created_by_user_id)
    values (
      p_team_id,
      name_value,
      public.normalize_search_text(name_value),
      crest_media_id_value,
      nullif(btrim(coalesce(p_opponent ->> 'contact_name', '')), ''),
      nullif(btrim(coalesce(p_opponent ->> 'contact_phone', '')), ''),
      nullif(btrim(coalesce(p_opponent ->> 'notes', '')), ''),
      coalesce(p_opponent -> 'metadata', '{}'::jsonb),
      auth.uid()
    )
    on conflict (team_id, search_name) where archived_at is null
    do update set
      name = excluded.name,
      crest_media_id = coalesce(excluded.crest_media_id, public.local_opponents.crest_media_id),
      updated_at = now()
    returning id into local_opponent_id_value;
  end if;

  opponent_type := 'LOCAL_OPPONENT';
  opponent_team_id := null;
  local_opponent_id := local_opponent_id_value;
  opponent_name := name_value;
  return next;
end;
$$;


ALTER FUNCTION "public"."resolve_schedule_opponent"("p_team_id" "uuid", "p_opponent" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."respond_scheduled_match_attendance"("p_scheduled_match_id" "uuid", "p_response_status" "public"."attendance_response_status", "p_payload" "jsonb" DEFAULT '{}'::"jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  scheduled_row public.scheduled_matches%rowtype;
  current_user_row public.users%rowtype;
  team_member_id_value uuid;
  notes_value text;
  attendance_row public.match_attendance_responses%rowtype;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;

  if p_response_status not in ('GOING', 'MAYBE', 'NOT_GOING', 'GOING_NOT_PLAYING') then
    raise exception 'INVALID_ATTENDANCE_RESPONSE_STATUS' using errcode = '22023';
  end if;

  select *
    into scheduled_row
  from public.scheduled_matches
  where id = p_scheduled_match_id;

  if not found then
    raise exception 'SCHEDULED_MATCH_NOT_FOUND' using errcode = '23503';
  end if;

  if scheduled_row.status = 'CANCELLED' then
    raise exception 'SCHEDULED_MATCH_CANCELLED' using errcode = '23514';
  end if;

  select *
    into current_user_row
  from public.users
  where id = auth.uid();

  if not found or current_user_row.person_id is null then
    raise exception 'USER_PERSON_REQUIRED' using errcode = '23503';
  end if;

  select tm.id
    into team_member_id_value
  from public.team_members tm
  where tm.team_id = scheduled_row.team_id
    and tm.person_id = current_user_row.person_id
    and tm.membership_status = 'ACTIVE'
    and tm.merge_status = 'ACTIVE'
  order by tm.created_at asc
  limit 1;

  if team_member_id_value is null then
    raise exception 'TEAM_MEMBER_REQUIRED' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from (
      select tp.team_member_id
      from public.team_squads ts
      join public.team_squad_players tsp
        on tsp.team_squad_id = ts.id
       and tsp.status = 'ACTIVE'
      join public.team_players tp
        on tp.id = tsp.team_player_id
       and tp.status = 'ACTIVE'
      where ts.team_id = scheduled_row.team_id
        and ts.status = 'ACTIVE'
        and ts.modality = scheduled_row.modality
        and ts.age_category = scheduled_row.age_category
        and ts.gender_category = scheduled_row.gender_category
      union
      select tssa.team_member_id
      from public.team_squads ts
      join public.team_squad_staff_assignments tssa
        on tssa.team_squad_id = ts.id
       and tssa.status = 'ACTIVE'
      where ts.team_id = scheduled_row.team_id
        and ts.status = 'ACTIVE'
        and ts.modality = scheduled_row.modality
        and ts.age_category = scheduled_row.age_category
        and ts.gender_category = scheduled_row.gender_category
    ) eligible
    where eligible.team_member_id = team_member_id_value
  ) then
    raise exception 'TEAM_MEMBER_NOT_ELIGIBLE_FOR_SCHEDULED_MATCH' using errcode = '42501';
  end if;

  notes_value := nullif(btrim(coalesce(p_payload ->> 'notes', '')), '');

  insert into public.match_attendance_responses (
    scheduled_match_id,
    team_id,
    team_member_id,
    response_status,
    notes,
    responded_by_user_id,
    responded_at,
    confirmed_no_show_by_user_id,
    confirmed_no_show_at
  ) values (
    scheduled_row.id,
    scheduled_row.team_id,
    team_member_id_value,
    p_response_status,
    notes_value,
    auth.uid(),
    now(),
    null,
    null
  )
  on conflict (scheduled_match_id, team_member_id)
  do update set
    response_status = excluded.response_status,
    notes = excluded.notes,
    responded_by_user_id = excluded.responded_by_user_id,
    responded_at = excluded.responded_at,
    confirmed_no_show_by_user_id = null,
    confirmed_no_show_at = null
  returning * into attendance_row;

  return jsonb_build_object(
    'scheduled_match_id', scheduled_row.id,
    'team_id', scheduled_row.team_id,
    'team_member_id', team_member_id_value,
    'attendance_response', to_jsonb(attendance_row)
  );
end;
$$;


ALTER FUNCTION "public"."respond_scheduled_match_attendance"("p_scheduled_match_id" "uuid", "p_response_status" "public"."attendance_response_status", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."respond_scheduled_match_attendance_on_behalf"("p_scheduled_match_id" "uuid", "p_team_member_id" "uuid", "p_payload" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  scheduled_row public.scheduled_matches%rowtype;
  response_value public.attendance_response_status;
  response_row public.match_attendance_responses%rowtype;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  select * into scheduled_row from public.scheduled_matches where id = p_scheduled_match_id;
  if not found then raise exception 'SCHEDULED_MATCH_NOT_FOUND' using errcode = '23503'; end if;
  if not public.is_team_manager(scheduled_row.team_id) then raise exception 'TEAM_MANAGER_REQUIRED' using errcode = '42501'; end if;
  if not exists (select 1 from public.team_members tm where tm.id = p_team_member_id and tm.team_id = scheduled_row.team_id and tm.membership_status = 'ACTIVE') then raise exception 'TEAM_MEMBER_NOT_FOUND' using errcode = '23503'; end if;

  response_value := (p_payload ->> 'response_status')::public.attendance_response_status;
  if response_value in ('PENDING') then raise exception 'INVALID_ATTENDANCE_STATUS' using errcode = '23514'; end if;

  insert into public.match_attendance_responses (scheduled_match_id, team_id, team_member_id, response_status, notes, responded_by_user_id, responded_at, confirmed_no_show_by_user_id, confirmed_no_show_at)
  values (p_scheduled_match_id, scheduled_row.team_id, p_team_member_id, response_value, nullif(btrim(coalesce(p_payload ->> 'notes', '')), ''), auth.uid(), now(), case when response_value = 'CONFIRMED_NO_SHOW' then auth.uid() else null end, case when response_value = 'CONFIRMED_NO_SHOW' then now() else null end)
  on conflict (scheduled_match_id, team_member_id)
  do update set response_status = excluded.response_status, notes = excluded.notes, responded_by_user_id = excluded.responded_by_user_id, responded_at = excluded.responded_at, confirmed_no_show_by_user_id = excluded.confirmed_no_show_by_user_id, confirmed_no_show_at = excluded.confirmed_no_show_at, updated_at = now()
  returning * into response_row;
  return jsonb_build_object('attendance_response', to_jsonb(response_row));
end;
$$;


ALTER FUNCTION "public"."respond_scheduled_match_attendance_on_behalf"("p_scheduled_match_id" "uuid", "p_team_member_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."revert_person_claim_merge"("p_merge_id" "uuid", "p_reason" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  merge_row public.person_claim_merges%rowtype;
  current_user_id uuid;
  item_record public.person_claim_merge_items%rowtype;
  reverted_items integer := 0;
  skipped_items integer := 0;
  affected_count integer := 0;
  team_row public.teams%rowtype;
  source_person public.persons%rowtype;
begin
  current_user_id := auth.uid();

  if current_user_id is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if p_reason is null or btrim(p_reason) = '' then
    raise exception 'ROLLBACK_REASON_REQUIRED';
  end if;

  select * into merge_row
  from public.person_claim_merges
  where id = p_merge_id
  for update;

  if merge_row.id is null then
    raise exception 'PERSON_CLAIM_MERGE_NOT_FOUND';
  end if;

  if merge_row.status <> 'APPLIED' then
    raise exception 'PERSON_CLAIM_MERGE_NOT_APPLIED';
  end if;

  if not public.is_app_admin(current_user_id) and not exists (
    select 1
    from public.user_team_roles utr
    where utr.user_id = current_user_id
      and utr.team_id = merge_row.team_id
      and utr.role = 'PRESIDENT'
      and utr.revoked_at is null
  ) and not exists (
    select 1
    from public.users u
    join public.team_members tm on tm.person_id = u.person_id
    join public.team_squad_staff_assignments tssa on tssa.team_member_id = tm.id
    join public.team_squads ts on ts.id = tssa.team_squad_id
    where u.id = current_user_id
      and tm.team_id = merge_row.team_id
      and tm.membership_status = 'ACTIVE'
      and ts.team_id = merge_row.team_id
      and ts.status = 'ACTIVE'
      and tssa.role = 'PRESIDENT'
      and tssa.status = 'ACTIVE'
  ) then
    raise exception 'ONLY_TEAM_PRESIDENT_CAN_REVERT_PERSON_CLAIM_MERGE';
  end if;

  for item_record in
    select *
    from public.person_claim_merge_items
    where merge_id = merge_row.id
      and reverted_at is null
      and table_name <> 'person_claim_merges'
    order by
      case
        when operation in ('UPDATE', 'DEACTIVATE') then 1
        when operation = 'DELETE' then 2
        when operation = 'INSERT' then 3
        else 4
      end,
      applied_at desc,
      id desc
    for update
  loop
    affected_count := 0;

    if item_record.operation in ('UPDATE', 'DEACTIVATE') then
      if item_record.old_value is not null and jsonb_typeof(item_record.old_value) = 'object' then
        affected_count := public.person_claim_restore_record_from_json(
          item_record.table_name,
          item_record.record_id,
          item_record.old_value
        );
      else
        affected_count := public.person_claim_restore_column_from_json(
          item_record.table_name,
          item_record.record_id,
          item_record.column_name,
          item_record.old_value
        );
      end if;
    elsif item_record.operation = 'INSERT' then
      affected_count := public.person_claim_delete_record_from_audit(
        item_record.table_name,
        item_record.record_id,
        item_record.record_pk,
        item_record.new_value
      );
    elsif item_record.operation = 'DELETE' then
      affected_count := public.person_claim_insert_record_from_audit(
        item_record.table_name,
        item_record.record_id,
        item_record.old_value
      );
    end if;

    if affected_count > 0 then
      reverted_items := reverted_items + 1;
    else
      skipped_items := skipped_items + 1;
    end if;

    update public.person_claim_merge_items
    set reverted_at = now()
    where id = item_record.id;
  end loop;

  update public.person_claim_merges
  set status = 'REVERTED',
      reverted_at = now(),
      reverted_by_user_id = current_user_id,
      rollback_reason = btrim(p_reason)
  where id = merge_row.id
  returning * into merge_row;

  select *
    into team_row
  from public.teams
  where id = merge_row.team_id;

  select *
    into source_person
  from public.persons
  where id = merge_row.source_person_id;

  if not exists (
    select 1
    from public.notifications n
    where n.recipient_user_id = merge_row.requested_by_user_id
      and n.type = 'TEAM_PERSON_CLAIM_MERGE_REVERTED'
      and n.payload ->> 'person_claim_merge_id' = merge_row.id::text
      and n.status <> 'ARCHIVED'
  ) then
    perform public.create_notification(
      merge_row.requested_by_user_id,
      'TEAM_PERSON_CLAIM_MERGE_REVERTED',
      'Historico desvinculado',
      'A consolidacao de historico com ' || coalesce(source_person.nickname, source_person.full_name, 'uma pessoa') || ' em ' || coalesce(team_row.name, 'um time') || ' foi revertida.',
      '/notifications?person_claim_merge_id=' || merge_row.id::text,
      jsonb_build_object(
        'team_id', merge_row.team_id,
        'team_name', team_row.name,
        'person_claim_request_id', merge_row.claim_request_id,
        'person_claim_merge_id', merge_row.id,
        'source_person_id', merge_row.source_person_id,
        'target_person_id', merge_row.target_person_id,
        'source_person_name', coalesce(source_person.nickname, source_person.full_name),
        'reverted_at', merge_row.reverted_at,
        'reverted_by_user_id', merge_row.reverted_by_user_id,
        'rollback_reason', merge_row.rollback_reason,
        'notification_context', 'TEAM_PERSON_CLAIM_MERGE_REVERTED'
      )
    );
  end if;

  return jsonb_build_object(
    'merge', jsonb_build_object(
      'id', merge_row.id,
      'status', 'REVERTED',
      'reverted_by_user_id', current_user_id
    ),
    'summary', jsonb_build_object(
      'reverted_items', reverted_items,
      'skipped_items', skipped_items
    )
  );
end;
$$;


ALTER FUNCTION "public"."revert_person_claim_merge"("p_merge_id" "uuid", "p_reason" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."rls_auto_enable"() RETURNS "event_trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
DECLARE
  cmd record;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        EXECUTE format('alter table if exists %s enable row level security', cmd.object_identity);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$$;


ALTER FUNCTION "public"."rls_auto_enable"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."save_current_user_profile_settings"("p_payload" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare
  current_user_row public.users%rowtype;
  current_person_row public.persons%rowtype;
  full_name_value text := nullif(btrim(coalesce(p_payload ->> 'full_name', '')), '');
  nickname_value text := nullif(btrim(coalesce(p_payload ->> 'nickname', '')), '');
  username_value text := nullif(lower(btrim(coalesce(p_payload ->> 'username', ''))), '');
  contact_phone_value text := nullif(regexp_replace(coalesce(p_payload ->> 'contact_phone', ''), '\D', '', 'g'), '');
  gender_value text := nullif(btrim(coalesce(p_payload ->> 'gender', '')), '');
  birth_date_value date;
  avatar_upload_token_value text := nullif(btrim(coalesce(p_payload ->> 'avatar_upload_token', '')), '');
  avatar_media_id_value uuid;
  avatar_url_value text;
  effective_full_name text;
  effective_nickname text;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  select *
    into current_user_row
  from public.users
  where id = auth.uid()
    and deleted_at is null;

  if not found then
    raise exception 'USER_PROFILE_NOT_FOUND'
      using errcode = '23514';
  end if;

  select *
    into current_person_row
  from public.persons
  where id = current_user_row.person_id;

  if not found then
    raise exception 'PERSON_PROFILE_NOT_FOUND'
      using errcode = '23514';
  end if;

  if username_value is not null then
    if char_length(username_value) < 3 then
      raise exception 'USERNAME_TOO_SHORT'
        using errcode = '23514';
    end if;

    if char_length(username_value) > 20 then
      raise exception 'USERNAME_TOO_LONG'
        using errcode = '23514';
    end if;

    if username_value !~ '^[a-z0-9._]+$' then
      raise exception 'USERNAME_INVALID_FORMAT'
        using errcode = '23514';
    end if;

    if public.is_reserved_username(username_value) then
      raise exception 'USERNAME_RESERVED'
        using errcode = '23514';
    end if;

    if exists (
      select 1
      from public.users u
      where u.username = username_value
        and u.id <> current_user_row.id
    ) then
      raise exception 'USERNAME_ALREADY_TAKEN'
        using errcode = '23505';
    end if;
  end if;

  if gender_value is not null
     and gender_value not in ('MALE', 'FEMALE', 'NON_BINARY', 'NOT_INFORMED') then
    raise exception 'INVALID_PERSON_GENDER'
      using errcode = '23514';
  end if;

  if nullif(btrim(coalesce(p_payload ->> 'birth_date', '')), '') is not null then
    begin
      birth_date_value := (p_payload ->> 'birth_date')::date;
    exception when others then
      raise exception 'INVALID_BIRTH_DATE'
        using errcode = '23514';
    end;

    if birth_date_value > current_date then
      raise exception 'BIRTH_DATE_IN_FUTURE'
        using errcode = '23514';
    end if;
  end if;

  if avatar_upload_token_value is not null then
    select ma.id, ma.public_url
      into avatar_media_id_value, avatar_url_value
    from public.media_assets ma
    where ma.upload_token = avatar_upload_token_value
      and ma.owner_user_id = auth.uid()
      and ma.domain = 'IDENTITY'
      and ma.purpose = 'USER_AVATAR'
      and ma.status = 'UPLOADED'
    limit 1;

    if avatar_media_id_value is null then
      raise exception 'AVATAR_UPLOAD_NOT_FOUND'
        using errcode = '23514';
    end if;
  end if;

  effective_full_name := coalesce(full_name_value, current_person_row.full_name);
  effective_nickname := coalesce(nickname_value, current_person_row.nickname);

  if effective_nickname is null or btrim(effective_nickname) = '' then
    effective_nickname := coalesce(effective_full_name, current_user_row.display_name, username_value);
  end if;

  if effective_nickname is null or btrim(effective_nickname) = '' then
    raise exception 'PERSON_NAME_REQUIRED'
      using errcode = '23514';
  end if;

  update public.persons
  set full_name = effective_full_name,
      nickname = effective_nickname,
      gender = case
        when p_payload ? 'gender' then gender_value::public.person_gender
        else gender
      end,
      birth_date = case
        when p_payload ? 'birth_date' then birth_date_value
        else birth_date
      end,
      avatar_media_id = coalesce(avatar_media_id_value, avatar_media_id),
      search_name = public.normalize_search_text(coalesce(effective_full_name, '') || ' ' || effective_nickname),
      updated_at = now()
  where id = current_person_row.id;

  update public.users
  set username = coalesce(username_value, username),
      display_name = effective_nickname,
      contact_phone = case
        when p_payload ? 'contact_phone' then contact_phone_value
        else contact_phone
      end,
      avatar_url = coalesce(avatar_url_value, avatar_url),
      updated_at = now()
  where id = current_user_row.id;

  if avatar_media_id_value is not null then
    update public.media_assets
    set is_temporary = false,
        expires_at = null,
        consumed_at = now(),
        updated_at = now()
    where id = avatar_media_id_value;
  end if;

  return public.get_me();
end;
$_$;


ALTER FUNCTION "public"."save_current_user_profile_settings"("p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."save_current_user_theme_overrides"("p_payload" "jsonb") RETURNS TABLE("theme_source_team_id" "uuid", "ui_accent_on_primary_color" "text", "ui_accent_primary_color" "text", "ui_border_default_color" "text", "ui_surface_base_color" "text", "ui_surface_card_color" "text", "ui_text_muted_color" "text", "ui_text_primary_color" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  v_user_id uuid := auth.uid();
  v_theme_source_team_id uuid;
begin
  if v_user_id is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  v_theme_source_team_id := nullif(trim(coalesce(p_payload->>'theme_source_team_id', '')), '')::uuid;

  insert into public.user_preferences (
    user_id,
    theme_source_team_id,
    ui_accent_on_primary_color,
    ui_accent_primary_color,
    ui_border_default_color,
    ui_surface_base_color,
    ui_surface_card_color,
    ui_text_muted_color,
    ui_text_primary_color,
    updated_at
  )
  values (
    v_user_id,
    v_theme_source_team_id,
    nullif(trim(coalesce(p_payload->>'ui_accent_on_primary_color', '')), ''),
    nullif(trim(coalesce(p_payload->>'ui_accent_primary_color', '')), ''),
    nullif(trim(coalesce(p_payload->>'ui_border_default_color', '')), ''),
    nullif(trim(coalesce(p_payload->>'ui_surface_base_color', '')), ''),
    nullif(trim(coalesce(p_payload->>'ui_surface_card_color', '')), ''),
    nullif(trim(coalesce(p_payload->>'ui_text_muted_color', '')), ''),
    nullif(trim(coalesce(p_payload->>'ui_text_primary_color', '')), ''),
    now()
  )
  on conflict (user_id) do update
  set
    theme_source_team_id = excluded.theme_source_team_id,
    ui_accent_on_primary_color = excluded.ui_accent_on_primary_color,
    ui_accent_primary_color = excluded.ui_accent_primary_color,
    ui_border_default_color = excluded.ui_border_default_color,
    ui_surface_base_color = excluded.ui_surface_base_color,
    ui_surface_card_color = excluded.ui_surface_card_color,
    ui_text_muted_color = excluded.ui_text_muted_color,
    ui_text_primary_color = excluded.ui_text_primary_color,
    updated_at = now();

  return query
  select
    up.theme_source_team_id,
    up.ui_accent_on_primary_color,
    up.ui_accent_primary_color,
    up.ui_border_default_color,
    up.ui_surface_base_color,
    up.ui_surface_card_color,
    up.ui_text_muted_color,
    up.ui_text_primary_color
  from public.user_preferences up
  where up.user_id = v_user_id;
end;
$$;


ALTER FUNCTION "public"."save_current_user_theme_overrides"("p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."save_match_lineup"("p_match_id" "uuid", "p_payload" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  match_row public.matches%rowtype;
  players_payload jsonb := coalesce(p_payload -> 'players', '[]'::jsonb);
  player_payload jsonb;
  player_id_value uuid;
  team_member_id_value uuid;
  match_player_id_value uuid;
  shirt_number_value integer;
  starters_count_value integer;
  starters_payload_count integer;
  goalkeeper_payload_count integer;
  is_starter_value boolean;
  is_goalkeeper_value boolean;
  is_team_player_value boolean;
  court_x_value numeric;
  court_y_value numeric;
  position_code_value text;
  modality_position_id_value uuid;
  confirmed_coach_person_id_value uuid;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  select *
    into match_row
  from public.matches
  where id = p_match_id
  for update;

  if not found then
    raise exception 'MATCH_NOT_FOUND'
      using errcode = '23503';
  end if;

  if not public.is_team_manager(match_row.team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED'
      using errcode = '42501';
  end if;

  if match_row.status in ('COMPLETED', 'CANCELLED') then
    raise exception 'MATCH_NOT_EDITABLE'
      using errcode = '23514';
  end if;

  if match_row.operation_phase <> 'READY_TO_START' then
    raise exception 'INITIAL_LINEUP_LOCKED'
      using errcode = '23514';
  end if;

  if jsonb_typeof(players_payload) <> 'array' then
    raise exception 'INVALID_PLAYERS_PAYLOAD'
      using errcode = '22023';
  end if;

  starters_count_value := coalesce(nullif(p_payload ->> 'starters_count', '')::integer, match_row.starters_count);

  if starters_count_value <= 0 then
    raise exception 'INVALID_STARTERS_COUNT'
      using errcode = '23514';
  end if;

  if match_row.modality = 'FUTSAL' and starters_count_value <> 5 then
    raise exception 'INVALID_FUTSAL_STARTERS_COUNT'
      using errcode = '23514';
  end if;

  if match_row.modality = 'FIELD' and starters_count_value <> 11 then
    raise exception 'INVALID_FIELD_STARTERS_COUNT'
      using errcode = '23514';
  end if;

  if match_row.modality = 'SOCIETY' and starters_count_value not in (6, 7) then
    raise exception 'INVALID_SOCIETY_STARTERS_COUNT'
      using errcode = '23514';
  end if;

  select count(*)
    into starters_payload_count
  from jsonb_array_elements(players_payload) item
  where coalesce((item ->> 'is_starter')::boolean, false);

  if jsonb_array_length(players_payload) < starters_count_value then
    raise exception 'NOT_ENOUGH_RELATED_PLAYERS'
      using errcode = '23514';
  end if;

  if starters_payload_count <> starters_count_value then
    raise exception 'INVALID_STARTERS_COUNT'
      using errcode = '23514';
  end if;

  select count(*)
    into goalkeeper_payload_count
  from jsonb_array_elements(players_payload) item
  where coalesce((item ->> 'is_starter')::boolean, false)
    and coalesce((item ->> 'is_goalkeeper')::boolean, false);

  if goalkeeper_payload_count <> 1 then
    raise exception 'INVALID_GOALKEEPER_COUNT'
      using errcode = '23514';
  end if;

  delete from public.match_players_positions mpp
  using public.match_players mp
  where mpp.match_player_id = mp.id
    and mp.match_id = p_match_id
    and mp.team_id = match_row.team_id;

  delete from public.match_staff
  where match_id = p_match_id
    and team_id = match_row.team_id
    and staff_role = 'HEAD_COACH';

  delete from public.match_players
  where match_id = p_match_id
    and team_id = match_row.team_id;

  for player_payload in
    select value
    from jsonb_array_elements(players_payload)
  loop
    player_id_value := nullif(player_payload ->> 'player_id', '')::uuid;
    team_member_id_value := nullif(player_payload ->> 'team_member_id', '')::uuid;
    shirt_number_value := nullif(player_payload ->> 'shirt_number', '')::integer;
    is_starter_value := coalesce((player_payload ->> 'is_starter')::boolean, false);
    is_goalkeeper_value := coalesce((player_payload ->> 'is_goalkeeper')::boolean, false);
    is_team_player_value := coalesce((player_payload ->> 'is_team_player')::boolean, true);
    court_x_value := nullif(player_payload #>> '{initial_position,x}', '')::numeric;
    court_y_value := nullif(player_payload #>> '{initial_position,y}', '')::numeric;

    if player_id_value is null then
      raise exception 'PLAYER_REQUIRED'
        using errcode = '23502';
    end if;

    if shirt_number_value is null or shirt_number_value <= 0 then
      raise exception 'SHIRT_NUMBER_REQUIRED'
        using errcode = '23514';
    end if;

    if is_starter_value and (court_x_value is null or court_y_value is null) then
      raise exception 'STARTER_INITIAL_POSITION_REQUIRED'
        using errcode = '23514';
    end if;

    if is_team_player_value then
      select tm.id
        into team_member_id_value
      from public.team_players tp
      join public.team_members tm on tm.id = tp.team_member_id
      where tp.player_id = player_id_value
        and tm.team_id = match_row.team_id
        and tm.membership_status = 'ACTIVE'
        and tp.status = 'ACTIVE'
        and (team_member_id_value is null or tm.id = team_member_id_value)
      order by tm.joined_at nulls last, tm.created_at
      limit 1;

      if team_member_id_value is null then
        raise exception 'TEAM_PLAYER_NOT_FOUND'
          using errcode = '23503';
      end if;
    elsif not exists (select 1 from public.players where id = player_id_value) then
      raise exception 'PLAYER_NOT_FOUND'
        using errcode = '23503';
    end if;

    insert into public.match_players (
      match_id,
      team_id,
      team_member_id,
      player_id,
      shirt_number,
      is_starter,
      is_goalkeeper,
      is_team_player,
      initial_court_x,
      initial_court_y
    )
    values (
      p_match_id,
      match_row.team_id,
      team_member_id_value,
      player_id_value,
      shirt_number_value,
      is_starter_value,
      is_goalkeeper_value,
      is_team_player_value,
      case when is_starter_value then court_x_value else null end,
      case when is_starter_value then court_y_value else null end
    )
    returning id into match_player_id_value;

    for position_code_value in
      select distinct value
      from (
        select jsonb_array_elements_text(
          case
            when jsonb_typeof(player_payload -> 'position_codes') = 'array' then player_payload -> 'position_codes'
            else '[]'::jsonb
          end
        ) as value
        union all
        select 'GOALKEEPER'
        where is_goalkeeper_value
      ) position_codes
      where nullif(btrim(value), '') is not null
    loop
      select id
        into modality_position_id_value
      from public.modality_positions
      where modality = match_row.modality
        and code = position_code_value
        and is_active = true
      limit 1;

      if modality_position_id_value is null then
        if position_code_value = 'GOALKEEPER' then
          raise exception 'GOALKEEPER_POSITION_NOT_FOUND'
            using errcode = '23503';
        end if;

        continue;
      end if;

      insert into public.match_players_positions (
        match_player_id,
        modality_position_id,
        is_initial,
        court_x,
        court_y
      )
      values (
        match_player_id_value,
        modality_position_id_value,
        true,
        case when is_starter_value then court_x_value else null end,
        case when is_starter_value then court_y_value else null end
      )
      on conflict (match_player_id, modality_position_id) do nothing;
    end loop;
  end loop;

  confirmed_coach_person_id_value := nullif(p_payload ->> 'confirmed_coach_person_id', '')::uuid;

  if confirmed_coach_person_id_value is not null then
    insert into public.match_staff (
      match_id,
      team_id,
      person_id,
      staff_role,
      created_from_default,
      created_by_user_id
    )
    values (
      p_match_id,
      match_row.team_id,
      confirmed_coach_person_id_value,
      'HEAD_COACH',
      coalesce((p_payload ->> 'coach_created_from_default')::boolean, false),
      auth.uid()
    );
  end if;

  if starters_count_value <> match_row.starters_count then
    update public.matches
    set starters_count = starters_count_value
    where id = p_match_id
    returning * into match_row;

    update public.scheduled_matches
    set starters_count = starters_count_value
    where id = match_row.scheduled_match_id;
  end if;

  return public.get_match_lineup(p_match_id);
end;
$$;


ALTER FUNCTION "public"."save_match_lineup"("p_match_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."save_team_contact"("p_team_id" "uuid", "p_contact_id" "uuid", "p_payload" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  contact_row public.team_contacts%rowtype;
  display_name_value text := nullif(btrim(coalesce(p_payload ->> 'display_name', '')), '');
  phone_value text := nullif(btrim(coalesce(p_payload ->> 'contact_phone', '')), '');
  email_value text := nullif(btrim(coalesce(p_payload ->> 'contact_email', '')), '');
  person_value uuid := nullif(p_payload ->> 'person_id', '')::uuid;
  user_value uuid := nullif(p_payload ->> 'user_id', '')::uuid;
  user_person_id uuid;
  squad_ids uuid[];
begin
  if not public.is_team_manager(p_team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED' using errcode = '42501';
  end if;

  if display_name_value is null then
    raise exception 'TEAM_CONTACT_NAME_REQUIRED' using errcode = '23514';
  end if;

  if phone_value is null then
    raise exception 'TEAM_CONTACT_PHONE_REQUIRED' using errcode = '23514';
  end if;

  select coalesce(array_agg(value::uuid), array[]::uuid[])
    into squad_ids
  from jsonb_array_elements_text(coalesce(p_payload -> 'team_squad_ids', '[]'::jsonb)) value;

  if cardinality(squad_ids) = 0 then
    raise exception 'TEAM_CONTACT_CONTEXT_REQUIRED' using errcode = '23514';
  end if;

  if exists (
    select 1
    from unnest(squad_ids) squad_id
    left join public.team_squads ts on ts.id = squad_id and ts.team_id = p_team_id and ts.status = 'ACTIVE'
    where ts.id is null
  ) then
    raise exception 'INVALID_TEAM_CONTACT_CONTEXT' using errcode = '23514';
  end if;

  if user_value is not null then
    select u.person_id
      into user_person_id
    from public.users u
    where u.id = user_value
      and u.deleted_at is null;

    if user_person_id is null then
      raise exception 'INVALID_TEAM_CONTACT_USER' using errcode = '23514';
    end if;

    if person_value is null then
      person_value := user_person_id;
    elsif person_value <> user_person_id then
      raise exception 'TEAM_CONTACT_USER_PERSON_MISMATCH' using errcode = '23514';
    end if;
  end if;

  if person_value is not null and not exists (
    select 1
    from public.team_members tm
    where tm.team_id = p_team_id
      and tm.person_id = person_value
      and tm.membership_status = 'ACTIVE'
      and tm.merge_status = 'ACTIVE'
  ) then
    raise exception 'TEAM_CONTACT_PERSON_NOT_IN_TEAM' using errcode = '23514';
  end if;

  if p_contact_id is null then
    insert into public.team_contacts (
      team_id, person_id, user_id, display_name, contact_phone, contact_email, created_by_user_id
    )
    values (
      p_team_id, person_value, user_value, display_name_value, phone_value, email_value, auth.uid()
    )
    returning * into contact_row;
  else
    update public.team_contacts
       set person_id = person_value,
           user_id = user_value,
           display_name = display_name_value,
           contact_phone = phone_value,
           contact_email = email_value,
           status = 'ACTIVE'
     where id = p_contact_id
       and team_id = p_team_id
       and status = 'ACTIVE'
     returning * into contact_row;

    if contact_row.id is null then
      raise exception 'TEAM_CONTACT_NOT_FOUND' using errcode = '02000';
    end if;

    delete from public.team_contact_squads where team_contact_id = contact_row.id;
  end if;

  insert into public.team_contact_squads (team_contact_id, team_squad_id)
  select contact_row.id, squad_id from unnest(squad_ids) squad_id
  on conflict (team_contact_id, team_squad_id) do nothing;

  return (
    select item
    from jsonb_array_elements(public.get_team_contacts(p_team_id)) item
    where item ->> 'id' = contact_row.id::text
    limit 1
  );
end;
$$;


ALTER FUNCTION "public"."save_team_contact"("p_team_id" "uuid", "p_contact_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."save_team_roster_member_config"("p_team_member_id" "uuid", "p_payload" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  add_as_player_value boolean := coalesce((p_payload ->> 'add_as_player')::boolean, false);
  dominant_foot_value text := nullif(btrim(coalesce(p_payload ->> 'dominant_foot', '')), '');
  result_payload jsonb;
  team_member_row public.team_members%rowtype;
  person_row public.persons%rowtype;
  player_row public.players%rowtype;
  team_player_row public.team_players%rowtype;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  select * into team_member_row
  from public.team_members
  where id = p_team_member_id;

  if not found then
    raise exception 'TEAM_MEMBER_NOT_FOUND'
      using errcode = '23514';
  end if;

  if not public.is_team_manager(team_member_row.team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED'
      using errcode = '42501';
  end if;

  if add_as_player_value then
    select * into person_row
    from public.persons
    where id = team_member_row.person_id;

    if not found then
      raise exception 'PERSON_NOT_FOUND'
        using errcode = '23514';
    end if;

    insert into public.players (
      person_id,
      dominant_foot
    )
    values (
      person_row.id,
      case dominant_foot_value
        when 'RIGHT' then 'RIGHT'::public.dominant_foot
        when 'LEFT' then 'LEFT'::public.dominant_foot
        when 'BOTH' then 'AMBIDEXTROUS'::public.dominant_foot
        when 'AMBIDEXTROUS' then 'AMBIDEXTROUS'::public.dominant_foot
        else null
      end
    )
    on conflict (person_id)
    do update set person_id = excluded.person_id
    returning * into player_row;

    select * into team_player_row
    from public.team_players
    where team_member_id = team_member_row.id
      and status = 'ACTIVE'
    order by created_at
    limit 1;

    if team_player_row.id is null then
      insert into public.team_players (
        team_member_id,
        player_id,
        status,
        joined_at
      )
      values (
        team_member_row.id,
        player_row.id,
        'ACTIVE',
        now()
      )
      returning * into team_player_row;
    end if;
  end if;

  result_payload := public.save_team_roster_member_config_core_20260821_existing_member_player(p_team_member_id, p_payload);

  return result_payload;
end;
$$;


ALTER FUNCTION "public"."save_team_roster_member_config"("p_team_member_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."save_team_roster_member_config_core_20260728"("p_team_member_id" "uuid", "p_payload" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  team_member_row public.team_members%rowtype;
  person_row public.persons%rowtype;
  team_player_row public.team_players%rowtype;
  gender_value text := nullif(btrim(coalesce(p_payload ->> 'gender', '')), '');
  has_gender_key boolean := p_payload ? 'gender';
  effective_gender_value text;
  squad_ids uuid[] := array[]::uuid[];
  staff_squad_ids uuid[] := array[]::uuid[];
  staff_role_value public.team_role;
  staff_role_payload jsonb;
  staff_frame_payload jsonb;
  staff_frame_squad_id uuid;
  staff_frame_function text;
  staff_frame_type text;
  player_frame_payload jsonb;
  player_frame_squad_id uuid;
  player_frame_type text;
  player_frame_position_codes jsonb;
  player_frame_assignment_id uuid;
  position_modality_text text;
  position_codes_payload jsonb;
  invalid_squad_count integer := 0;
  invalid_position_count integer := 0;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  select * into team_member_row
  from public.team_members
  where id = p_team_member_id;

  if not found then
    raise exception 'TEAM_MEMBER_NOT_FOUND'
      using errcode = '23514';
  end if;

  if not public.is_team_manager(team_member_row.team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED'
      using errcode = '42501';
  end if;

  select * into person_row
  from public.persons
  where id = team_member_row.person_id;

  if not found then
    raise exception 'PERSON_NOT_FOUND'
      using errcode = '23514';
  end if;

  select * into team_player_row
  from public.team_players
  where team_member_id = team_member_row.id
    and status = 'ACTIVE'
  order by created_at
  limit 1;

  if gender_value is not null and gender_value not in ('MALE', 'FEMALE', 'NON_BINARY', 'NOT_INFORMED') then
    raise exception 'PERSON_GENDER_INVALID'
      using errcode = '23514';
  end if;

  effective_gender_value := case
    when has_gender_key then gender_value
    else person_row.gender::text
  end;

  if team_player_row.id is not null
    and (effective_gender_value is null or effective_gender_value not in ('MALE', 'FEMALE')) then
    raise exception 'PLAYER_PERSON_GENDER_REQUIRED'
      using errcode = '23514';
  end if;

  if has_gender_key and person_row.gender is distinct from gender_value::public.person_gender then
    update public.persons
    set gender = gender_value::public.person_gender,
        updated_at = now()
    where id = person_row.id
    returning * into person_row;
  end if;

  if jsonb_typeof(p_payload -> 'squad_ids') = 'array' then
    select coalesce(array_agg(distinct value::uuid), array[]::uuid[])
      into squad_ids
    from jsonb_array_elements_text(p_payload -> 'squad_ids') as value;
  end if;

  if team_player_row.id is not null then
    select count(*)
      into invalid_squad_count
    from unnest(squad_ids) as requested_squad_id
    left join public.team_squads ts
      on ts.id = requested_squad_id
     and ts.team_id = team_member_row.team_id
     and ts.status = 'ACTIVE'
     and ts.gender_category in ('MALE', 'FEMALE')
     and ts.gender_category::text = effective_gender_value
    where ts.id is null;

    if invalid_squad_count > 0 then
      raise exception 'TEAM_SQUAD_INVALID_FOR_PLAYER_GENDER'
        using errcode = '23514';
    end if;

    update public.team_squad_players
    set status = 'INACTIVE',
        left_at = coalesce(left_at, now()),
        updated_at = now()
    where team_player_id = team_player_row.id
      and status = 'ACTIVE'
      and not (team_squad_id = any(squad_ids));

    insert into public.team_squad_players (
      team_squad_id,
      team_player_id,
      status,
      joined_at,
      left_at,
      created_by_user_id
    )
    select
      requested_squad_id,
      team_player_row.id,
      'ACTIVE',
      now(),
      null,
      auth.uid()
    from unnest(squad_ids) as requested_squad_id
    where not exists (
      select 1
      from public.team_squad_players tsp
      where tsp.team_squad_id = requested_squad_id
        and tsp.team_player_id = team_player_row.id
        and tsp.status = 'ACTIVE'
    );

    if jsonb_typeof(p_payload -> 'position_codes_by_modality') = 'object' then
      for position_modality_text, position_codes_payload in
        select key, value
        from jsonb_each(p_payload -> 'position_codes_by_modality')
        where key in ('FUTSAL', 'FIELD', 'SOCIETY')
      loop
        if jsonb_typeof(position_codes_payload) = 'array' then
          select count(*)
            into invalid_position_count
          from (
            select distinct value as code
            from jsonb_array_elements_text(position_codes_payload) as value
          ) requested_position
          left join public.modality_positions mp
            on mp.modality = position_modality_text::public.sport_modality
           and mp.code = requested_position.code
           and mp.is_active = true
          where mp.id is null;

          if invalid_position_count > 0 then
            raise exception 'PLAYER_POSITION_INVALID'
              using errcode = '23514';
          end if;

          delete from public.player_positions pp
          using public.modality_positions mp
          where pp.modality_position_id = mp.id
            and pp.player_id = team_player_row.player_id
            and mp.modality = position_modality_text::public.sport_modality;

          insert into public.player_positions (
            player_id,
            modality_position_id
          )
          select
            team_player_row.player_id,
            mp.id
          from public.modality_positions mp
          where mp.modality = position_modality_text::public.sport_modality
            and mp.code in (
              select jsonb_array_elements_text(position_codes_payload)
            )
            and mp.is_active = true
          on conflict do nothing;
        end if;
      end loop;
    end if;

    if jsonb_typeof(p_payload -> 'player_frame_assignments') = 'array' then
      update public.team_squad_player_frame_assignments
      set status = 'INACTIVE',
          left_at = coalesce(left_at, now()),
          updated_at = now()
      where team_player_id = team_player_row.id
        and status = 'ACTIVE';

      for player_frame_payload in
        select value
        from jsonb_array_elements(p_payload -> 'player_frame_assignments') as value
      loop
        player_frame_squad_id := nullif(btrim(coalesce(player_frame_payload ->> 'squad_id', '')), '')::uuid;
        player_frame_type := nullif(btrim(coalesce(player_frame_payload ->> 'frame_type', '')), '');
        player_frame_position_codes := coalesce(player_frame_payload -> 'position_codes', '[]'::jsonb);

        if player_frame_squad_id is null
          or player_frame_type not in ('FIRST_FRAME', 'SECOND_FRAME')
          or jsonb_typeof(player_frame_position_codes) <> 'array' then
          raise exception 'TEAM_SQUAD_PLAYER_FRAME_ASSIGNMENT_INVALID'
            using errcode = '23514';
        end if;

        if not exists (
          select 1
          from public.team_squads ts
          where ts.id = player_frame_squad_id
            and ts.team_id = team_member_row.team_id
            and ts.status = 'ACTIVE'
            and ts.gender_category in ('MALE', 'FEMALE')
            and ts.gender_category::text = effective_gender_value
        ) then
          raise exception 'TEAM_SQUAD_INVALID_FOR_PLAYER_FRAME'
            using errcode = '23514';
        end if;

        if not exists (
          select 1
          from public.team_squad_players tsp
          where tsp.team_squad_id = player_frame_squad_id
            and tsp.team_player_id = team_player_row.id
            and tsp.status = 'ACTIVE'
        ) then
          raise exception 'TEAM_SQUAD_PLAYER_FRAME_REQUIRES_SQUAD_PLAYER'
            using errcode = '23514';
        end if;

        select count(*)
          into invalid_position_count
        from (
          select distinct value as code
          from jsonb_array_elements_text(player_frame_position_codes) as value
        ) requested_position
        left join public.team_squads ts
          on ts.id = player_frame_squad_id
        left join public.modality_positions mp
          on mp.modality = ts.modality
         and mp.code = requested_position.code
         and mp.is_active = true
        where mp.id is null;

        if invalid_position_count > 0 then
          raise exception 'PLAYER_FRAME_POSITION_INVALID'
            using errcode = '23514';
        end if;

        select tspfa.id
          into player_frame_assignment_id
        from public.team_squad_player_frame_assignments tspfa
        where tspfa.team_squad_id = player_frame_squad_id
          and tspfa.team_player_id = team_player_row.id
          and tspfa.frame_type = player_frame_type::public.default_frame_type
          and tspfa.status = 'ACTIVE'
        limit 1;

        if player_frame_assignment_id is null then
          insert into public.team_squad_player_frame_assignments (
            team_squad_id,
            team_player_id,
            frame_type,
            status,
            joined_at,
            left_at,
            created_by_user_id
          )
          values (
            player_frame_squad_id,
            team_player_row.id,
            player_frame_type::public.default_frame_type,
            'ACTIVE',
            now(),
            null,
            auth.uid()
          )
          returning id into player_frame_assignment_id;
        end if;

        delete from public.team_squad_player_frame_positions
        where team_squad_player_frame_assignment_id = player_frame_assignment_id;

        insert into public.team_squad_player_frame_positions (
          team_squad_player_frame_assignment_id,
          modality_position_id
        )
        select
          player_frame_assignment_id,
          mp.id
        from public.team_squads ts
        join public.modality_positions mp
          on mp.modality = ts.modality
         and mp.is_active = true
        where ts.id = player_frame_squad_id
          and mp.code in (
            select jsonb_array_elements_text(player_frame_position_codes)
          )
        on conflict do nothing;
      end loop;
    end if;
  end if;

  if jsonb_typeof(p_payload -> 'staff_squad_ids_by_role') = 'object' then
    for staff_role_value, staff_role_payload in
      select key::public.team_role, value
      from jsonb_each(p_payload -> 'staff_squad_ids_by_role')
      where key in ('COMMITTEE', 'DIRECTOR', 'PRESIDENT')
    loop
      staff_squad_ids := array[]::uuid[];

      if jsonb_typeof(staff_role_payload) = 'array' then
        select coalesce(array_agg(distinct value::uuid), array[]::uuid[])
          into staff_squad_ids
        from jsonb_array_elements_text(staff_role_payload) as value;
      end if;

      select count(*)
        into invalid_squad_count
      from unnest(staff_squad_ids) as requested_squad_id
      left join public.team_squads ts
        on ts.id = requested_squad_id
       and ts.team_id = team_member_row.team_id
       and ts.status = 'ACTIVE'
      where ts.id is null;

      if invalid_squad_count > 0 then
        raise exception 'TEAM_SQUAD_INVALID_FOR_STAFF_ASSIGNMENT'
          using errcode = '23514';
      end if;

      update public.team_squad_staff_assignments
      set status = 'INACTIVE',
          ended_at = coalesce(ended_at, now()),
          updated_at = now()
      where team_member_id = team_member_row.id
        and role = staff_role_value
        and status = 'ACTIVE'
        and not (team_squad_id = any(staff_squad_ids));

      insert into public.team_squad_staff_assignments (
        team_squad_id,
        team_member_id,
        role,
        status,
        assigned_at,
        ended_at,
        created_by_user_id
      )
      select
        requested_squad_id,
        team_member_row.id,
        staff_role_value,
        'ACTIVE',
        now(),
        null,
        auth.uid()
      from unnest(staff_squad_ids) as requested_squad_id
      where not exists (
        select 1
        from public.team_squad_staff_assignments tssa
        where tssa.team_squad_id = requested_squad_id
          and tssa.team_member_id = team_member_row.id
          and tssa.role = staff_role_value
          and tssa.status = 'ACTIVE'
      );
    end loop;
  end if;

  if jsonb_typeof(p_payload -> 'staff_frame_assignments') = 'array' then
    update public.team_squad_staff_frame_assignments
    set status = 'INACTIVE',
        ended_at = coalesce(ended_at, now()),
        updated_at = now()
    where team_member_id = team_member_row.id
      and role = 'COMMITTEE'
      and staff_function = 'HEAD_COACH'
      and status = 'ACTIVE';

    for staff_frame_payload in
      select distinct value
      from jsonb_array_elements(p_payload -> 'staff_frame_assignments') as value
    loop
      staff_frame_squad_id := nullif(btrim(coalesce(staff_frame_payload ->> 'squad_id', '')), '')::uuid;
      staff_frame_function := nullif(btrim(coalesce(staff_frame_payload ->> 'staff_function', '')), '');
      staff_frame_type := nullif(btrim(coalesce(staff_frame_payload ->> 'frame_type', '')), '');

      if staff_frame_squad_id is null
        or staff_frame_function <> 'HEAD_COACH'
        or staff_frame_type not in ('FIRST_FRAME', 'SECOND_FRAME') then
        raise exception 'TEAM_SQUAD_STAFF_FRAME_ASSIGNMENT_INVALID'
          using errcode = '23514';
      end if;

      if not exists (
        select 1
        from public.team_squads ts
        where ts.id = staff_frame_squad_id
          and ts.team_id = team_member_row.team_id
          and ts.status = 'ACTIVE'
      ) then
        raise exception 'TEAM_SQUAD_INVALID_FOR_STAFF_FRAME_ASSIGNMENT'
          using errcode = '23514';
      end if;

      if not exists (
        select 1
        from public.team_squad_staff_assignments tssa
        where tssa.team_squad_id = staff_frame_squad_id
          and tssa.team_member_id = team_member_row.id
          and tssa.role = 'COMMITTEE'
          and tssa.status = 'ACTIVE'
      ) then
        raise exception 'TEAM_SQUAD_STAFF_FRAME_REQUIRES_COMMITTEE_ASSIGNMENT'
          using errcode = '23514';
      end if;

      insert into public.team_squad_staff_frame_assignments (
        team_squad_id,
        team_member_id,
        role,
        staff_function,
        frame_type,
        status,
        assigned_at,
        ended_at,
        created_by_user_id
      )
      values (
        staff_frame_squad_id,
        team_member_row.id,
        'COMMITTEE',
        'HEAD_COACH',
        staff_frame_type::public.default_frame_type,
        'ACTIVE',
        now(),
        null,
        auth.uid()
      );
    end loop;
  end if;

  return jsonb_build_object(
    'team_member_id', team_member_row.id,
    'person_id', person_row.id,
    'person_gender', person_row.gender,
    'team_player_id', team_player_row.id,
    'squad_ids', squad_ids
  );
end;
$$;


ALTER FUNCTION "public"."save_team_roster_member_config_core_20260728"("p_team_member_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."save_team_roster_member_config_core_20260728_dominant_foot"("p_team_member_id" "uuid", "p_payload" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  result_payload jsonb;
  dominant_foot_value text := nullif(btrim(coalesce(p_payload ->> 'dominant_foot', '')), '');
begin
  result_payload := public.save_team_roster_member_config_core_20260728_operational_identity(p_team_member_id, p_payload);

  if p_payload ? 'dominant_foot' then
    update public.players p
    set dominant_foot = case dominant_foot_value
        when 'RIGHT' then 'RIGHT'::public.dominant_foot
        when 'LEFT' then 'LEFT'::public.dominant_foot
        when 'BOTH' then 'AMBIDEXTROUS'::public.dominant_foot
        when 'AMBIDEXTROUS' then 'AMBIDEXTROUS'::public.dominant_foot
        else null
      end,
      updated_at = now()
    from public.team_players tp
    where tp.player_id = p.id
      and tp.team_member_id = p_team_member_id
      and tp.status = 'ACTIVE';
  end if;

  return result_payload;
end;
$$;


ALTER FUNCTION "public"."save_team_roster_member_config_core_20260728_dominant_foot"("p_team_member_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."save_team_roster_member_config_core_20260728_frame_jersey"("p_team_member_id" "uuid", "p_payload" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare
  result_payload jsonb;
  team_member_row public.team_members%rowtype;
  team_player_row public.team_players%rowtype;
  jersey_squad_entry record;
  jersey_frame_entry record;
  jersey_squad_id uuid;
  jersey_frame_type text;
  jersey_number_text text;
  jersey_number smallint;
begin
  result_payload := public.save_team_roster_member_config_core_20260728_squad_jersey(p_team_member_id, p_payload);

  if jsonb_typeof(p_payload -> 'jersey_numbers_by_squad_frame') = 'object' then
    select * into team_member_row
    from public.team_members
    where id = p_team_member_id;

    select * into team_player_row
    from public.team_players
    where team_member_id = team_member_row.id
      and status = 'ACTIVE'
    order by created_at
    limit 1;

    if team_player_row.id is not null then
      for jersey_squad_entry in
        select key, value
        from jsonb_each(p_payload -> 'jersey_numbers_by_squad_frame')
      loop
        jersey_squad_id := jersey_squad_entry.key::uuid;

        if jsonb_typeof(jersey_squad_entry.value) <> 'object' then
          raise exception 'TEAM_SQUAD_PLAYER_FRAME_JERSEY_PAYLOAD_INVALID'
            using errcode = '23514';
        end if;

        for jersey_frame_entry in
          select key, value
          from jsonb_each(jersey_squad_entry.value)
        loop
          jersey_frame_type := nullif(btrim(coalesce(jersey_frame_entry.key, '')), '');
          jersey_number_text := nullif(btrim(coalesce(jersey_frame_entry.value #>> '{}', '')), '');
          jersey_number := null;

          if jersey_frame_type not in ('FIRST_FRAME', 'SECOND_FRAME') then
            raise exception 'TEAM_SQUAD_PLAYER_FRAME_JERSEY_FRAME_INVALID'
              using errcode = '23514';
          end if;

          if jersey_frame_entry.value <> 'null'::jsonb and jersey_number_text is not null then
            if jersey_number_text !~ '^[0-9]+$' then
              raise exception 'TEAM_SQUAD_PLAYER_FRAME_JERSEY_NUMBER_INVALID'
                using errcode = '23514';
            end if;

            jersey_number := jersey_number_text::smallint;

            if jersey_number <= 0 or jersey_number > 999 then
              raise exception 'TEAM_SQUAD_PLAYER_FRAME_JERSEY_NUMBER_INVALID'
                using errcode = '23514';
            end if;
          end if;

          if not exists (
            select 1
            from public.team_squad_player_frame_assignments tspfa
            join public.team_squads ts on ts.id = tspfa.team_squad_id
            where tspfa.team_player_id = team_player_row.id
              and tspfa.team_squad_id = jersey_squad_id
              and tspfa.frame_type = jersey_frame_type::public.default_frame_type
              and tspfa.status = 'ACTIVE'
              and ts.team_id = team_member_row.team_id
              and ts.status = 'ACTIVE'
          ) then
            raise exception 'TEAM_SQUAD_PLAYER_FRAME_JERSEY_ASSIGNMENT_INVALID'
              using errcode = '23514';
          end if;

          update public.team_squad_player_frame_assignments
          set default_jersey_number = jersey_number,
              updated_at = now()
          where team_player_id = team_player_row.id
            and team_squad_id = jersey_squad_id
            and frame_type = jersey_frame_type::public.default_frame_type
            and status = 'ACTIVE';
        end loop;
      end loop;
    end if;
  end if;

  return result_payload;
end;
$_$;


ALTER FUNCTION "public"."save_team_roster_member_config_core_20260728_frame_jersey"("p_team_member_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."save_team_roster_member_config_core_20260728_operational_identi"("p_team_member_id" "uuid", "p_payload" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  result_payload jsonb;
  team_member_row public.team_members%rowtype;
  person_row public.persons%rowtype;
  full_name_value text := nullif(btrim(coalesce(p_payload ->> 'full_name', '')), '');
  nickname_value text := nullif(btrim(coalesce(p_payload ->> 'nickname', '')), '');
  avatar_upload_token_value text := nullif(btrim(coalesce(p_payload ->> 'avatar_upload_token', '')), '');
  avatar_media_id_value uuid;
  has_linked_user boolean := false;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  select * into team_member_row
  from public.team_members
  where id = p_team_member_id;

  if not found then
    raise exception 'TEAM_MEMBER_NOT_FOUND'
      using errcode = '23514';
  end if;

  if not public.is_team_manager(team_member_row.team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED'
      using errcode = '42501';
  end if;

  select * into person_row
  from public.persons
  where id = team_member_row.person_id;

  select exists (
    select 1
    from public.users u
    where u.person_id = team_member_row.person_id
      and u.deleted_at is null
  ) into has_linked_user;

  if full_name_value is not null or nickname_value is not null or avatar_upload_token_value is not null then
    if has_linked_user then
      raise exception 'TEAM_MEMBER_IDENTITY_LINKED_USER'
        using errcode = '42501';
    end if;

    if coalesce(full_name_value, person_row.full_name) is null
      and coalesce(nickname_value, person_row.nickname) is null then
      raise exception 'PERSON_NAME_REQUIRED'
        using errcode = '23514';
    end if;

    if avatar_upload_token_value is not null then
      select ma.id
        into avatar_media_id_value
      from public.media_assets ma
      where ma.upload_token = avatar_upload_token_value
        and ma.owner_user_id = auth.uid()
        and ma.domain = 'IDENTITY'
        and ma.purpose = 'USER_AVATAR'
        and ma.status = 'UPLOADED'
      limit 1;

      if avatar_media_id_value is null then
        raise exception 'AVATAR_UPLOAD_NOT_FOUND'
          using errcode = '23514';
      end if;
    end if;

    update public.persons
    set full_name = coalesce(full_name_value, full_name),
        nickname = coalesce(nickname_value, nickname),
        avatar_media_id = coalesce(avatar_media_id_value, avatar_media_id),
        search_name = public.normalize_search_text(
          coalesce(coalesce(full_name_value, full_name), '') || ' ' || coalesce(coalesce(nickname_value, nickname), '')
        ),
        updated_at = now()
    where id = person_row.id;

    if avatar_media_id_value is not null then
      update public.media_assets
      set is_temporary = false,
          expires_at = null,
          updated_at = now()
      where id = avatar_media_id_value;
    end if;
  end if;

  result_payload := public.save_team_roster_member_config_core_20260728_frame_jersey(p_team_member_id, p_payload);

  return result_payload;
end;
$$;


ALTER FUNCTION "public"."save_team_roster_member_config_core_20260728_operational_identi"("p_team_member_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."save_team_roster_member_config_core_20260728_squad_jersey"("p_team_member_id" "uuid", "p_payload" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare
  result_payload jsonb;
  team_member_row public.team_members%rowtype;
  team_player_row public.team_players%rowtype;
  jersey_entry record;
  jersey_squad_id uuid;
  jersey_number_text text;
  jersey_number smallint;
begin
  result_payload := public.save_team_roster_member_config_core_20260728(p_team_member_id, p_payload);

  if jsonb_typeof(p_payload -> 'jersey_numbers_by_squad_id') = 'object' then
    select * into team_member_row
    from public.team_members
    where id = p_team_member_id;

    select * into team_player_row
    from public.team_players
    where team_member_id = team_member_row.id
      and status = 'ACTIVE'
    order by created_at
    limit 1;

    if team_player_row.id is not null then
      for jersey_entry in
        select key, value
        from jsonb_each(p_payload -> 'jersey_numbers_by_squad_id')
      loop
        jersey_squad_id := jersey_entry.key::uuid;
        jersey_number_text := nullif(btrim(coalesce(jersey_entry.value #>> '{}', '')), '');
        jersey_number := null;

        if jersey_entry.value <> 'null'::jsonb and jersey_number_text is not null then
          if jersey_number_text !~ '^[0-9]+$' then
            raise exception 'TEAM_SQUAD_PLAYER_JERSEY_NUMBER_INVALID'
              using errcode = '23514';
          end if;

          jersey_number := jersey_number_text::smallint;

          if jersey_number <= 0 or jersey_number > 999 then
            raise exception 'TEAM_SQUAD_PLAYER_JERSEY_NUMBER_INVALID'
              using errcode = '23514';
          end if;
        end if;

        if not exists (
          select 1
          from public.team_squad_players tsp
          join public.team_squads ts on ts.id = tsp.team_squad_id
          where tsp.team_player_id = team_player_row.id
            and tsp.team_squad_id = jersey_squad_id
            and tsp.status = 'ACTIVE'
            and ts.team_id = team_member_row.team_id
            and ts.status = 'ACTIVE'
        ) then
          raise exception 'TEAM_SQUAD_PLAYER_JERSEY_SQUAD_INVALID'
            using errcode = '23514';
        end if;

        update public.team_squad_players
        set default_jersey_number = jersey_number,
            updated_at = now()
        where team_player_id = team_player_row.id
          and team_squad_id = jersey_squad_id
          and status = 'ACTIVE';
      end loop;
    end if;
  end if;

  return result_payload;
end;
$_$;


ALTER FUNCTION "public"."save_team_roster_member_config_core_20260728_squad_jersey"("p_team_member_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."save_team_roster_member_config_core_20260821_existing_member_pl"("p_team_member_id" "uuid", "p_payload" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  result_payload jsonb;
  team_member_row public.team_members%rowtype;
  linked_user_id uuid;
  staff_role public.team_role;
  staff_role_payload jsonb;
  has_role_assignment boolean;
begin
  result_payload := public.save_team_roster_member_config_core_20260728_dominant_foot(p_team_member_id, p_payload);

  select * into team_member_row
  from public.team_members
  where id = p_team_member_id;

  select u.id into linked_user_id
  from public.users u
  where u.person_id = team_member_row.person_id
    and u.deleted_at is null
  limit 1;

  if linked_user_id is not null and jsonb_typeof(p_payload -> 'staff_squad_ids_by_role') = 'object' then
    for staff_role, staff_role_payload in
      select key::public.team_role, value
      from jsonb_each(p_payload -> 'staff_squad_ids_by_role')
      where key in ('DIRECTOR', 'PRESIDENT')
    loop
      has_role_assignment := jsonb_typeof(staff_role_payload) = 'array' and jsonb_array_length(staff_role_payload) > 0;

      if has_role_assignment then
        if staff_role in ('DIRECTOR', 'PRESIDENT') then
          update public.user_team_roles
          set revoked_at = coalesce(revoked_at, now()),
              updated_at = now()
          where user_id = linked_user_id
            and team_id = team_member_row.team_id
            and role = 'COMMITTEE'
            and revoked_at is null;
        end if;

        update public.user_team_roles
        set revoked_at = null,
            granted_by_user_id = coalesce(granted_by_user_id, auth.uid()),
            updated_at = now()
        where user_id = linked_user_id
          and team_id = team_member_row.team_id
          and role = staff_role;

        if not found then
          insert into public.user_team_roles (
            user_id,
            team_id,
            role,
            granted_by_user_id
          )
          values (
            linked_user_id,
            team_member_row.team_id,
            staff_role,
            auth.uid()
          );
        end if;
      else
        update public.user_team_roles
        set revoked_at = coalesce(revoked_at, now()),
            updated_at = now()
        where user_id = linked_user_id
          and team_id = team_member_row.team_id
          and role = staff_role
          and revoked_at is null;
      end if;
    end loop;
  end if;

  return result_payload;
end;
$$;


ALTER FUNCTION "public"."save_team_roster_member_config_core_20260821_existing_member_pl"("p_team_member_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."search_quick_person_candidates"("p_team_id" "uuid", "p_query" "text", "p_limit" integer DEFAULT 8) RETURNS TABLE("id" "text", "source" "text", "person_id" "uuid", "player_id" "uuid", "team_member_id" "uuid", "team_player_id" "uuid", "display_name" "text", "full_name" "text", "nickname" "text", "username" "text", "gender" "public"."person_gender", "avatar_url" "text", "default_shirt_number" integer)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  normalized_query text := public.normalize_search_text(coalesce(p_query, ''));
  normalized_limit integer := greatest(1, least(coalesce(p_limit, 8), 12));
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  if not public.is_team_manager(p_team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED'
      using errcode = '42501';
  end if;

  if length(normalized_query) < 2 then
    return;
  end if;

  return query
  with linked_team_people as (
    select tm.person_id
    from public.team_members tm
    where tm.team_id = p_team_id
      and tm.membership_status = 'ACTIVE'
  ),
  app_user_candidates as (
    select distinct on (u.person_id)
      coalesce(pl.id::text, u.id::text) as id,
      case when pl.id is not null then 'APP_PLAYER' else 'APP_PERSON' end as source,
      p.id as person_id,
      pl.id as player_id,
      null::uuid as team_member_id,
      null::uuid as team_player_id,
      coalesce(nullif(p.nickname, ''), nullif(u.display_name, ''), p.full_name, u.username) as display_name,
      p.full_name,
      p.nickname,
      u.username,
      p.gender,
      coalesce(u.avatar_url, ma.public_url) as avatar_url,
      null::integer as default_shirt_number,
      20 as source_order
    from public.users u
    join public.persons p on p.id = u.person_id
    left join public.players pl on pl.person_id = p.id
    left join public.media_assets ma on ma.id = p.avatar_media_id
    where u.deleted_at is null
      and not exists (
        select 1
        from linked_team_people linked
        where linked.person_id = p.id
      )
      and public.normalize_search_text(
        coalesce(p.full_name, '') || ' ' ||
        coalesce(p.nickname, '') || ' ' ||
        coalesce(u.username, '') || ' ' ||
        coalesce(u.display_name, '')
      ) like '%' || normalized_query || '%'
    order by u.person_id, case when pl.id is not null then 0 else 1 end
  ),
  guest_history_candidates as (
    select
      null::text as id,
      null::text as source,
      null::uuid as person_id,
      null::uuid as player_id,
      null::uuid as team_member_id,
      null::uuid as team_player_id,
      null::text as display_name,
      null::text as full_name,
      null::text as nickname,
      null::text as username,
      null::public.person_gender as gender,
      null::text as avatar_url,
      null::integer as default_shirt_number,
      10 as source_order
    where false
  )
  select
    candidates.id,
    candidates.source,
    candidates.person_id,
    candidates.player_id,
    candidates.team_member_id,
    candidates.team_player_id,
    candidates.display_name,
    candidates.full_name,
    candidates.nickname,
    candidates.username,
    candidates.gender,
    candidates.avatar_url,
    candidates.default_shirt_number
  from (
    select * from guest_history_candidates
    union all
    select * from app_user_candidates
  ) candidates
  order by
    candidates.source_order,
    public.normalize_search_text(coalesce(candidates.display_name, '')),
    candidates.id
  limit normalized_limit;
end;
$$;


ALTER FUNCTION "public"."search_quick_person_candidates"("p_team_id" "uuid", "p_query" "text", "p_limit" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."search_team_contact_candidates"("p_team_id" "uuid", "p_query" "text") RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  with normalized as (
    select lower(btrim(regexp_replace(coalesce(p_query, ''), '^@+', ''))) as term
  ),
  candidates as (
    select distinct on (tm.id)
      tm.id as team_member_id,
      p.id as person_id,
      u.id as user_id,
      p.full_name,
      p.nickname,
      p.search_name,
      avatar.public_url as avatar_url,
      u.username,
      u.display_name,
      u.contact_phone,
      au.email
    from public.team_members tm
    join public.persons p on p.id = tm.person_id
    left join public.users u on u.person_id = p.id and u.deleted_at is null
    left join auth.users au on au.id = u.id
    left join public.media_assets avatar on avatar.id = p.avatar_media_id
    cross join normalized n
    where tm.team_id = p_team_id
      and tm.membership_status = 'ACTIVE'
      and tm.merge_status = 'ACTIVE'
      and public.is_team_manager(p_team_id)
      and char_length(n.term) >= 2
      and (
        lower(coalesce(p.full_name, '')) like '%' || n.term || '%'
        or lower(coalesce(p.nickname, '')) like '%' || n.term || '%'
        or lower(coalesce(p.search_name, '')) like '%' || n.term || '%'
        or lower(coalesce(u.username, '')) like '%' || n.term || '%'
        or lower(coalesce(u.display_name, '')) like '%' || n.term || '%'
      )
    order by tm.id, case when lower(coalesce(u.username, '')) = n.term then 0 else 1 end, p.nickname asc, p.full_name asc
    limit 8
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'team_member_id', team_member_id,
        'person_id', person_id,
        'user_id', user_id,
        'full_name', full_name,
        'nickname', nickname,
        'avatar_url', avatar_url,
        'username', username,
        'display_name', display_name,
        'contact_phone', contact_phone,
        'email', email
      )
      order by coalesce(nickname, full_name, display_name)
    ),
    '[]'::jsonb
  )
  from candidates;
$$;


ALTER FUNCTION "public"."search_team_contact_candidates"("p_team_id" "uuid", "p_query" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."search_team_people_for_person_claim"("p_team_id" "uuid", "p_query" "text", "p_limit" integer DEFAULT 20) RETURNS TABLE("person_id" "uuid", "display_name" "text", "full_name" "text", "avatar_url" "text", "has_linked_user" boolean, "is_operational" boolean, "player_id" "uuid", "team_member_id" "uuid", "team_player_id" "uuid")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  select
    p.id as person_id,
    coalesce(nullif(btrim(u.display_name), ''), nullif(btrim(p.nickname), ''), nullif(btrim(p.full_name), ''), 'Pessoa sem nome') as display_name,
    p.full_name,
    coalesce(nullif(btrim(u.avatar_url), ''), ma.public_url) as avatar_url,
    u.id is not null as has_linked_user,
    u.id is null as is_operational,
    pl.id as player_id,
    tm.id as team_member_id,
    tp.id as team_player_id
  from public.team_members tm
  join public.persons p on p.id = tm.person_id
  left join public.users u on u.person_id = p.id and u.deleted_at is null
  left join public.players pl on pl.person_id = p.id
  left join public.media_assets ma on ma.id = p.avatar_media_id
  left join public.team_players tp
    on tp.team_member_id = tm.id
   and tp.player_id = pl.id
   and tp.status = 'ACTIVE'
  where tm.team_id = p_team_id
    and tm.membership_status = 'ACTIVE'
    and p.merge_status = 'ACTIVE'
    and length(btrim(coalesce(p_query, ''))) >= 2
    and p.search_name ilike '%' || replace(replace(replace(btrim(lower(p_query)), '\', '\\'), '%', '\%'), '_', '\_') || '%' escape '\'
  order by
    coalesce(nullif(btrim(p.nickname), ''), nullif(btrim(p.full_name), ''), 'Pessoa sem nome') asc,
    p.id asc
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
$$;


ALTER FUNCTION "public"."search_team_people_for_person_claim"("p_team_id" "uuid", "p_query" "text", "p_limit" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."search_teams_by_location"("p_latitude" numeric, "p_longitude" numeric, "p_radius_km" numeric DEFAULT 25, "p_limit" integer DEFAULT 20) RETURNS TABLE("id" "uuid", "name" "text", "slug" "text", "crest_url" "text", "region_state" "text", "region_city" "text", "region_district" "text", "region_zone" "text", "latitude" numeric, "longitude" numeric, "geocode_precision" "text", "distance_km" numeric, "location_label" "text")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  with candidate_teams as (
    select
      t.id,
      t.name,
      t.slug,
      ma.public_url as crest_url,
      t.region_state,
      t.region_city,
      t.region_district,
      t.region_zone,
      t.latitude,
      t.longitude,
      t.geocode_precision,
      (
        6371 * acos(
          least(
            1,
            greatest(
              -1,
              cos(radians(p_latitude::double precision))
                * cos(radians(t.latitude::double precision))
                * cos(radians(t.longitude::double precision) - radians(p_longitude::double precision))
                + sin(radians(p_latitude::double precision))
                * sin(radians(t.latitude::double precision))
            )
          )
        )
      )::numeric as distance_km
    from public.teams t
    left join public.media_assets ma on ma.id = t.crest_media_id
    where auth.uid() is not null
      and p_latitude between -90 and 90
      and p_longitude between -180 and 180
      and p_radius_km > 0
      and t.latitude is not null
      and t.longitude is not null
  )
  select
    candidate_teams.id,
    candidate_teams.name,
    candidate_teams.slug,
    candidate_teams.crest_url,
    candidate_teams.region_state,
    candidate_teams.region_city,
    candidate_teams.region_district,
    candidate_teams.region_zone,
    candidate_teams.latitude,
    candidate_teams.longitude,
    candidate_teams.geocode_precision,
    round(candidate_teams.distance_km, 2) as distance_km,
    concat_ws(' - ', nullif(concat_ws(', ', candidate_teams.region_city, candidate_teams.region_state), ''), candidate_teams.region_district) as location_label
  from candidate_teams
  where candidate_teams.distance_km <= least(p_radius_km, 200)
  order by candidate_teams.distance_km asc, candidate_teams.name asc
  limit greatest(1, least(coalesce(p_limit, 20), 50));
$$;


ALTER FUNCTION "public"."search_teams_by_location"("p_latitude" numeric, "p_longitude" numeric, "p_radius_km" numeric, "p_limit" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."seed_match_live_events"("p_match_id" "uuid", "p_payload" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  match_row public.matches%rowtype;
  opponent_payload jsonb;
  event_payload jsonb;
  opponent_id_by_external_id jsonb := '{}'::jsonb;
  match_player_id_value uuid;
  opponent_player_id_value uuid;
  external_id_value text;
  metadata_value jsonb;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '28000';
  end if;

  select *
    into match_row
  from public.matches
  where id = p_match_id
  for update;

  if not found then
    raise exception 'MATCH_NOT_FOUND'
      using errcode = '23503';
  end if;

  if not public.is_team_manager(match_row.team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED'
      using errcode = '42501';
  end if;

  delete from public.match_events
  where match_id = p_match_id
    and metadata ->> 'source' = 'dev_match_live_seed';

  for opponent_payload in
    select value
    from jsonb_array_elements(coalesce(p_payload -> 'opponent_players', '[]'::jsonb))
  loop
    external_id_value := nullif(opponent_payload ->> 'id', '');

    insert into public.match_opponent_players (
      match_id,
      local_opponent_id,
      shirt_number,
      display_name_snapshot
    )
    values (
      p_match_id,
      match_row.local_opponent_id,
      nullif(opponent_payload ->> 'shirt_number', '')::integer,
      nullif(opponent_payload ->> 'display_name', '')
    )
    on conflict (match_id, shirt_number) where removed_at is null
    do update set
      display_name_snapshot = excluded.display_name_snapshot,
      local_opponent_id = excluded.local_opponent_id
    returning id into opponent_player_id_value;

    if external_id_value is not null then
      opponent_id_by_external_id := jsonb_set(
        opponent_id_by_external_id,
        array[external_id_value],
        to_jsonb(opponent_player_id_value::text),
        true
      );
    end if;
  end loop;

  for event_payload in
    select value
    from jsonb_array_elements(coalesce(p_payload -> 'events', '[]'::jsonb))
  loop
    metadata_value := coalesce(event_payload -> 'metadata', '{}'::jsonb)
      || jsonb_build_object('source', 'dev_match_live_seed', 'source_event_id', event_payload ->> 'id');

    match_player_id_value := null;
    opponent_player_id_value := null;

    if nullif(metadata_value ->> 'primary_team_member_id', '') is not null then
      select mp.id
        into match_player_id_value
      from public.match_players mp
      where mp.match_id = p_match_id
        and mp.team_id = match_row.team_id
        and mp.team_member_id = nullif(metadata_value ->> 'primary_team_member_id', '')::uuid
      limit 1;
    end if;

    external_id_value := nullif(event_payload ->> 'primary_match_opponent_player_id', '');

    if external_id_value is not null and opponent_id_by_external_id ? external_id_value then
      opponent_player_id_value := (opponent_id_by_external_id ->> external_id_value)::uuid;
    end if;

    insert into public.match_events (
      match_id,
      period_phase,
      event_type,
      clock_second,
      event_order,
      participant_side,
      context_side,
      time_confidence,
      primary_match_player_id,
      primary_match_opponent_player_id,
      origin_x,
      origin_y,
      target_x,
      target_y,
      body_part,
      shot_outcome,
      save_difficulty,
      raw_clock_second,
      completion_stage,
      is_quick_mode,
      metadata,
      created_by_user_id
    )
    values (
      p_match_id,
      nullif(event_payload ->> 'period_phase', '')::public.match_period_phase,
      nullif(event_payload ->> 'event_type', '')::public.match_event_type,
      nullif(event_payload ->> 'clock_second', '')::integer,
      nullif(event_payload ->> 'event_order', '')::integer,
      nullif(event_payload ->> 'participant_side', '')::public.participant_side,
      nullif(event_payload ->> 'context_side', '')::public.event_context_side,
      nullif(event_payload ->> 'time_confidence', '')::public.match_event_time_confidence,
      match_player_id_value,
      opponent_player_id_value,
      case when event_payload ? 'origin_x' then nullif(event_payload ->> 'origin_x', '')::numeric * 100 else null end,
      case when event_payload ? 'origin_y' then nullif(event_payload ->> 'origin_y', '')::numeric * 100 else null end,
      case when event_payload ? 'target_x' then nullif(event_payload ->> 'target_x', '')::numeric * 100 else null end,
      case when event_payload ? 'target_y' then nullif(event_payload ->> 'target_y', '')::numeric * 100 else null end,
      nullif(event_payload ->> 'body_part', '')::public.body_part,
      nullif(event_payload ->> 'shot_outcome', '')::public.shot_outcome,
      nullif(event_payload ->> 'save_difficulty', '')::public.save_difficulty,
      nullif(event_payload ->> 'raw_clock_second', '')::integer,
      coalesce(nullif(event_payload ->> 'completion_stage', '')::public.event_completion_stage, 'MINIMAL'::public.event_completion_stage),
      coalesce((event_payload ->> 'is_quick_mode')::boolean, false),
      metadata_value,
      auth.uid()
    );
  end loop;

  return public.get_match_live_events(p_match_id);
end;
$$;


ALTER FUNCTION "public"."seed_match_live_events"("p_match_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."send_scheduled_match_attendance_reminders"("p_scheduled_match_id" "uuid", "p_payload" "jsonb" DEFAULT '{}'::"jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  scheduled_row public.scheduled_matches%rowtype;
  scope_value text := 'PENDING_AND_MAYBE';
  enforce_rate_limit boolean := true;
  last_reminder_at timestamptz;
  retry_after_seconds integer := 0;
  inserted_count integer := 0;
  team_name_value text;
  team_crest_url_value text;
  opponent_name_value text;
  opponent_crest_url_value text;
  target record;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;

  select *
    into scheduled_row
  from public.scheduled_matches
  where id = p_scheduled_match_id
  for update;

  if not found then
    raise exception 'SCHEDULED_MATCH_NOT_FOUND' using errcode = '23503';
  end if;

  if not public.is_team_manager(scheduled_row.team_id) then
    raise exception 'TEAM_MANAGER_REQUIRED' using errcode = '42501';
  end if;

  if scheduled_row.status = 'CANCELLED' then
    raise exception 'SCHEDULED_MATCH_CANCELLED' using errcode = '23514';
  end if;

  select t.name, ma.public_url
    into team_name_value, team_crest_url_value
  from public.teams t
  left join public.media_assets ma
    on ma.id = t.crest_media_id
  where t.id = scheduled_row.team_id;

  select t.name, ma.public_url
    into opponent_name_value, opponent_crest_url_value
  from public.teams t
  left join public.media_assets ma
    on ma.id = t.crest_media_id
  where t.id = scheduled_row.opponent_team_id;

  opponent_name_value := coalesce(opponent_name_value, scheduled_row.opponent_name);
  scope_value := coalesce(nullif(p_payload ->> 'scope', ''), scope_value);
  enforce_rate_limit := coalesce((p_payload ->> 'enforce_rate_limit')::boolean, true);

  if scope_value not in ('PENDING_ONLY', 'PENDING_AND_MAYBE', 'ALL_NOT_CONFIRMED') then
    raise exception 'INVALID_ATTENDANCE_REMINDER_SCOPE' using errcode = '22023';
  end if;

  if enforce_rate_limit and scheduled_row.status = 'RELEASED_TO_TEAM' then
    select max(n.created_at)
      into last_reminder_at
    from public.notifications n
    where n.type = 'MATCH_REMINDER'
      and n.payload ->> 'scheduled_match_id' = scheduled_row.id::text
      and n.created_at >= now() - interval '5 minutes';

    if last_reminder_at is not null then
      retry_after_seconds := greatest(1, ceil(extract(epoch from (last_reminder_at + interval '5 minutes' - now())))::integer);

      return jsonb_build_object(
        'scheduled_match_id', scheduled_row.id,
        'scope', scope_value,
        'notifications_created', 0,
        'rate_limited', true,
        'retry_after_seconds', retry_after_seconds,
        'last_reminder_at', last_reminder_at
      );
    end if;
  end if;

  for target in
    with eligible as (
      select distinct eligible_members.team_member_id
      from (
        select tp.team_member_id
        from public.team_squads ts
        join public.team_squad_players tsp
          on tsp.team_squad_id = ts.id
         and tsp.status = 'ACTIVE'
        join public.team_players tp
          on tp.id = tsp.team_player_id
         and tp.status = 'ACTIVE'
        where ts.team_id = scheduled_row.team_id
          and ts.status = 'ACTIVE'
          and ts.modality = scheduled_row.modality
          and ts.age_category = scheduled_row.age_category
          and ts.gender_category = scheduled_row.gender_category
        union
        select tssa.team_member_id
        from public.team_squads ts
        join public.team_squad_staff_assignments tssa
          on tssa.team_squad_id = ts.id
         and tssa.status = 'ACTIVE'
        where ts.team_id = scheduled_row.team_id
          and ts.status = 'ACTIVE'
          and ts.modality = scheduled_row.modality
          and ts.age_category = scheduled_row.age_category
          and ts.gender_category = scheduled_row.gender_category
      ) eligible_members
    )
    select
      u.id as recipient_user_id,
      tm.id as team_member_id,
      coalesce(mar.response_status, 'PENDING'::public.attendance_response_status) as response_status
    from eligible e
    join public.team_members tm
      on tm.id = e.team_member_id
     and tm.membership_status = 'ACTIVE'
     and tm.merge_status = 'ACTIVE'
    join public.users u
      on u.person_id = tm.person_id
    left join public.match_attendance_responses mar
      on mar.scheduled_match_id = scheduled_row.id
     and mar.team_member_id = tm.id
    where (
      scope_value = 'ALL_NOT_CONFIRMED'
      and coalesce(mar.response_status, 'PENDING'::public.attendance_response_status) <> 'GOING'
    )
    or (
      scope_value = 'PENDING_AND_MAYBE'
      and coalesce(mar.response_status, 'PENDING'::public.attendance_response_status) in ('PENDING', 'MAYBE')
    )
    or (
      scope_value = 'PENDING_ONLY'
      and coalesce(mar.response_status, 'PENDING'::public.attendance_response_status) = 'PENDING'
    )
  loop
    perform public.create_notification(
      target.recipient_user_id,
      'MATCH_REMINDER'::public.notification_type,
      'Confirme sua presenca',
      'Responda sua presenca para ' || opponent_name_value || ' em ' || to_char(scheduled_row.match_date, 'DD/MM/YYYY') || ' as ' || to_char(scheduled_row.match_time, 'HH24:MI') || '.',
      '/team-schedule?scheduled_match_id=' || scheduled_row.id::text,
      jsonb_build_object(
        'scheduled_match_id', scheduled_row.id,
        'team_id', scheduled_row.team_id,
        'team_name', team_name_value,
        'team_crest_url', team_crest_url_value,
        'team_member_id', target.team_member_id,
        'opponent_name', opponent_name_value,
        'opponent_crest_url', opponent_crest_url_value,
        'match_date', scheduled_row.match_date,
        'match_time', scheduled_row.match_time,
        'modality', scheduled_row.modality,
        'match_frame_count', scheduled_row.match_frame_count,
        'venue_name', scheduled_row.venue_name_snapshot,
        'venue_address', scheduled_row.venue_address_snapshot,
        'scope', scope_value,
        'response_status', target.response_status,
        'notification_context', 'MATCH_REMINDER'
      )
    );

    inserted_count := inserted_count + 1;
  end loop;

  return jsonb_build_object(
    'scheduled_match_id', scheduled_row.id,
    'scope', scope_value,
    'notifications_created', inserted_count,
    'rate_limited', false,
    'retry_after_seconds', 0
  );
end;
$$;


ALTER FUNCTION "public"."send_scheduled_match_attendance_reminders"("p_scheduled_match_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."start_team_presidency_election"("p_team_id" "uuid", "p_candidate_team_member_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  current_user_id uuid;
  creator_team_member_id uuid;
  election_row public.team_presidency_elections%rowtype;
begin
  current_user_id := auth.uid();

  if current_user_id is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select tm.id into creator_team_member_id
  from public.team_members tm
  join public.users u on u.person_id = tm.person_id
  where u.id = current_user_id
    and tm.team_id = p_team_id
    and tm.membership_status = 'ACTIVE'
  limit 1;

  if creator_team_member_id is null then
    raise exception 'TEAM_MEMBER_NOT_FOUND';
  end if;

  if creator_team_member_id = p_candidate_team_member_id then
    raise exception 'TEAM_PRESIDENCY_ELECTION_SELF_VOTE_NOT_ALLOWED';
  end if;

  if not public.is_active_director_team_member(creator_team_member_id, p_team_id) then
    raise exception 'TEAM_PRESIDENCY_ELECTION_CREATOR_DIRECTOR_REQUIRED';
  end if;

  if not public.is_active_director_team_member(p_candidate_team_member_id, p_team_id) then
    raise exception 'TEAM_PRESIDENCY_ELECTION_CANDIDATE_DIRECTOR_REQUIRED';
  end if;

  if exists (
    select 1
    from public.team_presidency_elections tpe
    where tpe.team_id = p_team_id
      and tpe.status = 'PENDING'
      and tpe.expires_at > now()
  ) then
    raise exception 'TEAM_PRESIDENCY_ELECTION_ALREADY_PENDING';
  end if;

  insert into public.team_presidency_elections (
    candidate_team_member_id,
    created_by_team_member_id,
    team_id
  )
  values (
    p_candidate_team_member_id,
    creator_team_member_id,
    p_team_id
  )
  returning * into election_row;

  insert into public.team_presidency_election_votes (
    election_id,
    vote,
    voter_team_member_id
  )
  values (
    election_row.id,
    'ACCEPTED',
    creator_team_member_id
  );

  perform public.notify_team_presidency_election_opened(election_row.id);

  return jsonb_build_object(
    'presidency_election', jsonb_build_object(
      'id', election_row.id,
      'team_id', election_row.team_id,
      'candidate_team_member_id', election_row.candidate_team_member_id,
      'created_by_team_member_id', election_row.created_by_team_member_id,
      'status', election_row.status,
      'opened_at', election_row.opened_at,
      'expires_at', election_row.expires_at
    )
  );
end;
$$;


ALTER FUNCTION "public"."start_team_presidency_election"("p_team_id" "uuid", "p_candidate_team_member_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."sync_scheduled_match_counterpart"("p_scheduled_match_id" "uuid") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  source_row public.scheduled_matches%rowtype;
  mirror_row public.scheduled_matches%rowtype;
  source_team public.teams%rowtype;
  opponent_team public.teams%rowtype;
  group_id_value uuid;
begin
  select * into source_row from public.scheduled_matches where id = p_scheduled_match_id for update;
  if not found then return null; end if;
  if source_row.opponent_type <> 'APP_TEAM' or source_row.opponent_team_id is null then return null; end if;

  select * into source_team from public.teams where id = source_row.team_id;
  select * into opponent_team from public.teams where id = source_row.opponent_team_id;
  if source_team.id is null or opponent_team.id is null then return null; end if;

  group_id_value := coalesce(source_row.schedule_group_id, gen_random_uuid());

  if source_row.counterpart_scheduled_match_id is not null then
    select * into mirror_row from public.scheduled_matches where id = source_row.counterpart_scheduled_match_id for update;
  end if;

  if mirror_row.id is null then
    insert into public.scheduled_matches (
      team_id, schedule_group_id, counterpart_scheduled_match_id, origin_type, opponent_type, opponent_team_id,
      local_opponent_id, opponent_name, match_date, match_time, modality, match_type, age_category, gender_category,
      organization_name, venue_id, venue_name_snapshot, venue_address_snapshot, home_match_capability_snapshot,
      match_frame_count, starters_count, status, team_visibility_at, publish_match_announcement,
      announcement_publish_at, announcement_platforms, created_by_user_id, confirmed_by_user_id, confirmed_at,
      cancelled_by_user_id, cancelled_at, notes
    ) values (
      source_row.opponent_team_id, group_id_value, source_row.id, source_row.origin_type, 'APP_TEAM', source_row.team_id,
      null, source_team.name, source_row.match_date, source_row.match_time, source_row.modality, source_row.match_type,
      source_row.age_category, source_row.gender_category, source_row.organization_name, source_row.venue_id,
      source_row.venue_name_snapshot, source_row.venue_address_snapshot, opponent_team.home_match_capability,
      source_row.match_frame_count, source_row.starters_count, source_row.status, source_row.team_visibility_at,
      source_row.publish_match_announcement, source_row.announcement_publish_at, source_row.announcement_platforms,
      source_row.created_by_user_id, source_row.confirmed_by_user_id, source_row.confirmed_at,
      source_row.cancelled_by_user_id, source_row.cancelled_at, source_row.notes
    ) returning * into mirror_row;
  else
    update public.scheduled_matches
    set team_id = source_row.opponent_team_id,
        schedule_group_id = group_id_value,
        counterpart_scheduled_match_id = source_row.id,
        origin_type = source_row.origin_type,
        opponent_type = 'APP_TEAM',
        opponent_team_id = source_row.team_id,
        local_opponent_id = null,
        opponent_name = source_team.name,
        match_date = source_row.match_date,
        match_time = source_row.match_time,
        modality = source_row.modality,
        match_type = source_row.match_type,
        age_category = source_row.age_category,
        gender_category = source_row.gender_category,
        organization_name = source_row.organization_name,
        venue_id = source_row.venue_id,
        venue_name_snapshot = source_row.venue_name_snapshot,
        venue_address_snapshot = source_row.venue_address_snapshot,
        home_match_capability_snapshot = opponent_team.home_match_capability,
        match_frame_count = source_row.match_frame_count,
        starters_count = source_row.starters_count,
        status = source_row.status,
        team_visibility_at = source_row.team_visibility_at,
        publish_match_announcement = source_row.publish_match_announcement,
        announcement_publish_at = source_row.announcement_publish_at,
        announcement_platforms = source_row.announcement_platforms,
        confirmed_by_user_id = source_row.confirmed_by_user_id,
        confirmed_at = source_row.confirmed_at,
        cancelled_by_user_id = source_row.cancelled_by_user_id,
        cancelled_at = source_row.cancelled_at,
        notes = source_row.notes
    where id = mirror_row.id
    returning * into mirror_row;
  end if;

  update public.scheduled_matches
  set schedule_group_id = group_id_value,
      counterpart_scheduled_match_id = mirror_row.id
  where id = source_row.id;

  return mirror_row.id;
end;
$$;


ALTER FUNCTION "public"."sync_scheduled_match_counterpart"("p_scheduled_match_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."sync_team_player_frame_default_to_assignments"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  active_team_player_id uuid;
begin
  if new.default_frame_type not in ('FIRST_FRAME', 'SECOND_FRAME') then
    return new;
  end if;

  for active_team_player_id in
    select tp.id
    from public.team_players tp
    join public.team_members tm on tm.id = tp.team_member_id
    where tp.player_id = new.player_id
      and tp.status = 'ACTIVE'
      and tm.team_id = new.team_id
      and tm.membership_status = 'ACTIVE'
  loop
    insert into public.team_squad_player_frame_assignments (
      team_squad_id,
      team_player_id,
      frame_type,
      status,
      joined_at,
      created_by_user_id
    )
    select
      tsp.team_squad_id,
      active_team_player_id,
      new.default_frame_type,
      'ACTIVE',
      now(),
      new.created_by_user_id
    from public.team_squad_players tsp
    join public.team_squads ts on ts.id = tsp.team_squad_id
    where tsp.team_player_id = active_team_player_id
      and tsp.status = 'ACTIVE'
      and ts.team_id = new.team_id
      and ts.modality = new.modality
      and ts.status = 'ACTIVE'
      and not exists (
        select 1
        from public.team_squad_player_frame_assignments tspfa
        where tspfa.team_squad_id = tsp.team_squad_id
          and tspfa.team_player_id = active_team_player_id
          and tspfa.frame_type = new.default_frame_type
          and tspfa.status = 'ACTIVE'
      );
  end loop;

  return new;
end;
$$;


ALTER FUNCTION "public"."sync_team_player_frame_default_to_assignments"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."sync_team_presidents_to_active_squads"("p_team_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  now_value timestamptz := now();
begin
  if p_team_id is null then
    return;
  end if;

  with active_presidents as (
    select
      tm.id as team_member_id,
      coalesce(utr.granted_by_user_id, utr.user_id) as created_by_user_id,
      coalesce(utr.granted_at, now_value) as assigned_at
    from public.user_team_roles utr
    join public.users u
      on u.id = utr.user_id
     and u.deleted_at is null
    join public.team_members tm
      on tm.team_id = utr.team_id
     and tm.person_id = u.person_id
     and tm.membership_status = 'ACTIVE'
     and tm.merge_status = 'ACTIVE'
    where utr.team_id = p_team_id
      and utr.role = 'PRESIDENT'
      and utr.revoked_at is null
  ),
  active_squads as (
    select id
    from public.team_squads
    where team_id = p_team_id
      and status = 'ACTIVE'
  )
  insert into public.team_squad_staff_assignments (
    team_squad_id,
    team_member_id,
    role,
    status,
    assigned_at,
    ended_at,
    created_by_user_id
  )
  select
    active_squads.id,
    active_presidents.team_member_id,
    'PRESIDENT',
    'ACTIVE',
    active_presidents.assigned_at,
    null,
    active_presidents.created_by_user_id
  from active_presidents
  cross join active_squads
  where not exists (
    select 1
    from public.team_squad_staff_assignments existing_assignment
    where existing_assignment.team_squad_id = active_squads.id
      and existing_assignment.team_member_id = active_presidents.team_member_id
      and existing_assignment.role = 'PRESIDENT'
      and existing_assignment.status = 'ACTIVE'
  );

  update public.team_squad_staff_assignments tssa
  set status = 'INACTIVE',
      ended_at = coalesce(tssa.ended_at, now_value),
      updated_at = now_value
  from public.team_squads ts
  where ts.id = tssa.team_squad_id
    and ts.team_id = p_team_id
    and tssa.role = 'PRESIDENT'
    and tssa.status = 'ACTIVE'
    and (
      ts.status <> 'ACTIVE'
      or not exists (
        select 1
        from public.user_team_roles utr
        join public.users u
          on u.id = utr.user_id
         and u.deleted_at is null
        join public.team_members tm
          on tm.team_id = utr.team_id
         and tm.person_id = u.person_id
         and tm.membership_status = 'ACTIVE'
         and tm.merge_status = 'ACTIVE'
        where utr.team_id = p_team_id
          and utr.role = 'PRESIDENT'
          and utr.revoked_at is null
          and tm.id = tssa.team_member_id
      )
    );
end;
$$;


ALTER FUNCTION "public"."sync_team_presidents_to_active_squads"("p_team_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."sync_team_presidents_to_active_squads_from_role"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  if tg_op = 'UPDATE' and old.team_id is distinct from new.team_id then
    perform public.sync_team_presidents_to_active_squads(old.team_id);
  end if;

  perform public.sync_team_presidents_to_active_squads(coalesce(new.team_id, old.team_id));
  return null;
end;
$$;


ALTER FUNCTION "public"."sync_team_presidents_to_active_squads_from_role"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."sync_team_presidents_to_active_squads_from_squad"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  perform public.sync_team_presidents_to_active_squads(coalesce(new.team_id, old.team_id));
  return null;
end;
$$;


ALTER FUNCTION "public"."sync_team_presidents_to_active_squads_from_squad"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."touch_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  new.updated_at = now();
  return new;
end;
$$;


ALTER FUNCTION "public"."touch_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."trg_recalculate_player_profile_completeness"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  target_player_id uuid;
begin
  target_player_id := coalesce(new.player_id, old.player_id);

  perform public.recalculate_player_profile_completeness(target_player_id);

  return coalesce(new, old);
end;
$$;


ALTER FUNCTION "public"."trg_recalculate_player_profile_completeness"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."trg_recalculate_player_profile_completeness_from_players"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  perform public.recalculate_player_profile_completeness(new.id);
  return new;
end;
$$;


ALTER FUNCTION "public"."trg_recalculate_player_profile_completeness_from_players"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_current_person_gender"("p_gender" "public"."person_gender") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  person_payload jsonb;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if p_gender is null then
    raise exception 'PERSON_GENDER_REQUIRED';
  end if;

  update public.persons p
  set gender = p_gender,
      updated_at = now()
  from public.users u
  where u.id = auth.uid()
    and u.person_id = p.id
  returning to_jsonb(p)
  into person_payload;

  if person_payload is null then
    raise exception 'USER_BOOTSTRAP_REQUIRED';
  end if;

  return jsonb_build_object('person', person_payload);
end;
$$;


ALTER FUNCTION "public"."update_current_person_gender"("p_gender" "public"."person_gender") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_my_player_declared_profile"("p_payload" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  app_user public.users%rowtype;
  player_row public.players%rowtype;
  person_row public.persons%rowtype;
  avatar_media_id_value uuid;
  modality_item jsonb;
  position_code text;
  modality_value public.sport_modality;
  result jsonb;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  perform public.bootstrap_current_user();

  select *
    into app_user
  from public.users
  where id = auth.uid();

  if app_user.id is null then
    raise exception 'USER_BOOTSTRAP_REQUIRED';
  end if;

  select *
    into person_row
  from public.persons
  where id = app_user.person_id;

  if person_row.id is null then
    raise exception 'PERSON_NOT_FOUND';
  end if;

  select *
    into player_row
  from public.players
  where person_id = app_user.person_id;

  if player_row.id is null then
    insert into public.players (person_id)
    values (app_user.person_id)
    returning * into player_row;
  end if;

  if nullif(btrim(coalesce(p_payload #>> '{person,nickname}', '')), '') is null then
    raise exception 'PLAYER_NICKNAME_REQUIRED';
  end if;

  if nullif(p_payload #>> '{person,avatar_upload_token}', '') is not null then
    select id
      into avatar_media_id_value
    from public.media_assets
    where upload_token = p_payload #>> '{person,avatar_upload_token}'
      and owner_user_id = auth.uid()
      and purpose = 'USER_AVATAR'
      and is_temporary = true
      and consumed_at is null
      and (expires_at is null or expires_at > now())
      and status in ('TEMPORARY', 'UPLOADED')
    limit 1;

    if avatar_media_id_value is null then
      raise exception 'USER_AVATAR_UPLOAD_INVALID';
    end if;

    update public.media_assets
    set
      is_temporary = false,
      consumed_at = now(),
      status = 'READY',
      updated_at = now()
    where id = avatar_media_id_value;
  end if;

  update public.persons
  set
    full_name = nullif(btrim(coalesce(p_payload #>> '{person,full_name}', '')), ''),
    nickname = btrim(p_payload #>> '{person,nickname}'),
    avatar_media_id = coalesce(avatar_media_id_value, avatar_media_id),
    updated_at = now()
  where id = person_row.id
  returning * into person_row;

  update public.players
  set
    dominant_foot = case
      when nullif(p_payload #>> '{player,dominant_foot}', '') is null then null
      else (p_payload #>> '{player,dominant_foot}')::public.dominant_foot
    end,
    birth_date = case
      when nullif(p_payload #>> '{player,birth_date}', '') is null then null
      else (p_payload #>> '{player,birth_date}')::date
    end,
    height_cm = case
      when nullif(p_payload #>> '{player,height_cm}', '') is null then null
      else (p_payload #>> '{player,height_cm}')::integer
    end,
    weight_kg = case
      when nullif(p_payload #>> '{player,weight_kg}', '') is null then null
      else (p_payload #>> '{player,weight_kg}')::numeric(5,2)
    end,
    updated_at = now()
  where id = player_row.id
  returning * into player_row;

  delete from public.player_positions
  where player_id = player_row.id;

  delete from public.player_modalities
  where player_id = player_row.id;

  if jsonb_typeof(p_payload #> '{declared_profile,modalities}') = 'array' then
    for modality_item in
      select value
      from jsonb_array_elements(p_payload #> '{declared_profile,modalities}')
    loop
      if nullif(modality_item ->> 'modality', '') is null then
        raise exception 'PLAYER_MODALITY_REQUIRED';
      end if;

      modality_value := (modality_item ->> 'modality')::public.sport_modality;

      insert into public.player_modalities (player_id, modality)
      values (player_row.id, modality_value)
      on conflict (player_id, modality) do nothing;

      if jsonb_typeof(modality_item -> 'positions') = 'array' then
        for position_code in
          select jsonb_array_elements_text(modality_item -> 'positions')
        loop
          if not exists (
            select 1
            from public.modality_positions mp
            where mp.modality = modality_value
              and mp.code = position_code
              and mp.is_active = true
          ) then
            raise exception 'INVALID_MODALITY_POSITION: % / %', modality_value, position_code;
          end if;

          insert into public.player_positions (player_id, modality_position_id)
          select
            player_row.id,
            mp.id
          from public.modality_positions mp
          where mp.modality = modality_value
            and mp.code = position_code
            and mp.is_active = true
          on conflict (player_id, modality_position_id) do nothing;
        end loop;
      end if;
    end loop;
  end if;

  perform public.recalculate_player_profile_completeness(player_row.id);

  select *
    into player_row
  from public.players
  where id = player_row.id;

  select jsonb_build_object(
    'person', jsonb_build_object(
      'id', person_row.id,
      'full_name', person_row.full_name,
      'nickname', person_row.nickname,
      'avatar_media_id', person_row.avatar_media_id
    ),
    'player', jsonb_build_object(
      'id', player_row.id,
      'dominant_foot', player_row.dominant_foot,
      'birth_date', player_row.birth_date,
      'height_cm', player_row.height_cm,
      'weight_kg', player_row.weight_kg,
      'profile_completeness_status', player_row.profile_completeness_status
    ),
    'declared_profile', jsonb_build_object(
      'modalities', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'modality', pm.modality,
            'positions', coalesce((
              select jsonb_agg(mp.code order by mp.sort_order nulls last, mp.label)
              from public.player_positions pp
              join public.modality_positions mp on mp.id = pp.modality_position_id
              where pp.player_id = player_row.id
                and mp.modality = pm.modality
            ), '[]'::jsonb)
          )
          order by pm.modality
        )
        from public.player_modalities pm
        where pm.player_id = player_row.id
      ), '[]'::jsonb)
    )
  )
  into result;

  return result;
end;
$$;


ALTER FUNCTION "public"."update_my_player_declared_profile"("p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_scheduled_match"("p_scheduled_match_id" "uuid", "p_payload" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  current_row public.scheduled_matches%rowtype;
  opponent_row record;
  modality_value public.sport_modality;
  match_type_value public.scheduled_match_type;
  age_category_value public.team_squad_age_category;
  gender_category_value public.team_squad_gender_category;
  status_value public.scheduled_match_status;
  frame_count_value integer;
  starters_count_value integer;
  visibility_at_value timestamptz;
  venue_id_value uuid;
  updated_row public.scheduled_matches%rowtype;
  counterpart_id_value uuid;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;

  select * into current_row from public.scheduled_matches where id = p_scheduled_match_id for update;
  if not found then raise exception 'SCHEDULED_MATCH_NOT_FOUND' using errcode = '23503'; end if;
  if current_row.status = 'CANCELLED' then raise exception 'SCHEDULED_MATCH_CANCELLED' using errcode = '23514'; end if;
  if not public.is_team_manager(current_row.team_id) then raise exception 'TEAM_MANAGER_REQUIRED' using errcode = '42501'; end if;

  modality_value := coalesce(nullif(p_payload ->> 'modality', '')::public.sport_modality, current_row.modality);
  match_type_value := coalesce(nullif(p_payload ->> 'match_type', '')::public.scheduled_match_type, current_row.match_type);
  age_category_value := case when p_payload ? 'age_category' then coalesce(public.normalize_schedule_age_category(p_payload ->> 'age_category'), current_row.age_category) else current_row.age_category end;
  gender_category_value := case when p_payload ? 'gender_category' then (p_payload ->> 'gender_category')::public.team_squad_gender_category else current_row.gender_category end;
  status_value := coalesce(nullif(coalesce(p_payload #>> '{visibility,status}', p_payload ->> 'status'), '')::public.scheduled_match_status, current_row.status);
  frame_count_value := coalesce(nullif(p_payload ->> 'match_frame_count', '')::integer, current_row.match_frame_count);
  if frame_count_value not in (1, 2) then raise exception 'INVALID_MATCH_FRAME_COUNT' using errcode = '23514'; end if;

  starters_count_value := coalesce(nullif(p_payload ->> 'starters_count', '')::integer, current_row.starters_count, public.get_default_starters_count(modality_value));
  if starters_count_value <= 0 then raise exception 'INVALID_STARTERS_COUNT' using errcode = '23514'; end if;

  visibility_at_value := coalesce(nullif(coalesce(p_payload #>> '{visibility,team_visibility_at}', p_payload ->> 'team_visibility_at'), '')::timestamptz, current_row.team_visibility_at, case when status_value in ('CONFIRMED_INTERNAL', 'RELEASED_TO_TEAM') then now() else null end);

  if nullif(p_payload #>> '{venue,venue_id}', '') is not null then venue_id_value := (p_payload #>> '{venue,venue_id}')::uuid;
  elsif nullif(p_payload ->> 'venue_id', '') is not null then venue_id_value := (p_payload ->> 'venue_id')::uuid;
  else venue_id_value := current_row.venue_id; end if;

  if p_payload ? 'opponent' then
    select * into opponent_row from public.resolve_schedule_opponent(current_row.team_id, coalesce(p_payload -> 'opponent', '{}'::jsonb));
  else
    select current_row.opponent_type as opponent_type, current_row.opponent_team_id as opponent_team_id, current_row.local_opponent_id as local_opponent_id, current_row.opponent_name as opponent_name into opponent_row;
  end if;

  update public.scheduled_matches
  set opponent_type = opponent_row.opponent_type,
      opponent_team_id = opponent_row.opponent_team_id,
      local_opponent_id = opponent_row.local_opponent_id,
      opponent_name = opponent_row.opponent_name,
      match_date = coalesce(nullif(p_payload ->> 'match_date', '')::date, match_date),
      match_time = coalesce(nullif(p_payload ->> 'match_time', '')::time, match_time),
      modality = modality_value,
      match_type = match_type_value,
      age_category = age_category_value,
      gender_category = gender_category_value,
      organization_name = case when p_payload ? 'organization_name' then nullif(btrim(coalesce(p_payload ->> 'organization_name', '')), '') else organization_name end,
      venue_id = venue_id_value,
      venue_name_snapshot = case when p_payload ? 'venue' or p_payload ? 'venue_name_snapshot' then nullif(btrim(coalesce(p_payload #>> '{venue,name_snapshot}', p_payload ->> 'venue_name_snapshot', '')), '') else venue_name_snapshot end,
      venue_address_snapshot = case when p_payload ? 'venue' or p_payload ? 'venue_address_snapshot' then nullif(btrim(coalesce(p_payload #>> '{venue,address_snapshot}', p_payload ->> 'venue_address_snapshot', '')), '') else venue_address_snapshot end,
      match_frame_count = frame_count_value,
      starters_count = starters_count_value,
      status = status_value,
      team_visibility_at = visibility_at_value,
      publish_match_announcement = case when p_payload ? 'announcement' then coalesce((p_payload #>> '{announcement,publish_match_announcement}')::boolean, false) else publish_match_announcement end,
      announcement_publish_at = case when p_payload ? 'announcement' then nullif(p_payload #>> '{announcement,announcement_publish_at}', '')::timestamptz else announcement_publish_at end,
      announcement_platforms = case when p_payload ? 'announcement' then coalesce(p_payload #> '{announcement,platforms}', '[]'::jsonb) else announcement_platforms end,
      confirmed_by_user_id = case when status_value in ('CONFIRMED_INTERNAL', 'RELEASED_TO_TEAM') then coalesce(confirmed_by_user_id, auth.uid()) else confirmed_by_user_id end,
      confirmed_at = case when status_value in ('CONFIRMED_INTERNAL', 'RELEASED_TO_TEAM') then coalesce(confirmed_at, now()) else confirmed_at end,
      notes = case when p_payload ? 'notes' then nullif(btrim(coalesce(p_payload ->> 'notes', '')), '') else notes end
  where id = p_scheduled_match_id
  returning * into updated_row;

  counterpart_id_value := public.sync_scheduled_match_counterpart(updated_row.id);

  update public.matches m
  set starters_count = updated_row.starters_count,
      match_date = updated_row.match_date,
      match_time = updated_row.match_time,
      match_type = updated_row.match_type,
      modality = updated_row.modality,
      age_category = updated_row.age_category,
      gender_category = updated_row.gender_category,
      venue_id = updated_row.venue_id,
      venue_name_snapshot = updated_row.venue_name_snapshot,
      venue_address_snapshot = updated_row.venue_address_snapshot,
      organization_name = updated_row.organization_name
  where m.scheduled_match_id in (updated_row.id, counterpart_id_value)
    and m.status = 'DRAFT';

  select * into updated_row from public.scheduled_matches where id = updated_row.id;
  return jsonb_build_object('scheduled_match', to_jsonb(updated_row), 'counterpart_scheduled_match_id', counterpart_id_value);
end;
$$;


ALTER FUNCTION "public"."update_scheduled_match"("p_scheduled_match_id" "uuid", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."upsert_my_push_token"("p_payload" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  provider_value text := upper(nullif(btrim(coalesce(p_payload ->> 'provider', 'EXPO')), ''));
  token_value text := nullif(btrim(coalesce(p_payload ->> 'token', '')), '');
  platform_value text := upper(nullif(btrim(coalesce(p_payload ->> 'platform', 'UNKNOWN')), ''));
  push_token_row public.user_push_tokens%rowtype;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;

  if token_value is null then
    raise exception 'PUSH_TOKEN_REQUIRED' using errcode = '22023';
  end if;

  if provider_value is null then
    provider_value := 'EXPO';
  end if;

  if platform_value is null or platform_value not in ('IOS', 'ANDROID', 'WEB', 'UNKNOWN') then
    platform_value := 'UNKNOWN';
  end if;

  if provider_value not in ('EXPO') then
    raise exception 'UNSUPPORTED_PUSH_PROVIDER' using errcode = '22023';
  end if;

  insert into public.user_push_tokens (
    user_id,
    provider,
    token,
    platform,
    device_id,
    app_version,
    enabled,
    last_seen_at,
    disabled_at,
    disabled_reason
  )
  values (
    auth.uid(),
    provider_value,
    token_value,
    platform_value,
    nullif(btrim(coalesce(p_payload ->> 'device_id', '')), ''),
    nullif(btrim(coalesce(p_payload ->> 'app_version', '')), ''),
    true,
    now(),
    null,
    null
  )
  on conflict (provider, token)
  do update set
    user_id = excluded.user_id,
    platform = excluded.platform,
    device_id = excluded.device_id,
    app_version = excluded.app_version,
    enabled = true,
    last_seen_at = now(),
    disabled_at = null,
    disabled_reason = null,
    updated_at = now()
  returning * into push_token_row;

  return jsonb_build_object(
    'push_token_id', push_token_row.id,
    'enabled', push_token_row.enabled,
    'provider', push_token_row.provider,
    'platform', push_token_row.platform
  );
end;
$$;


ALTER FUNCTION "public"."upsert_my_push_token"("p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."vote_team_presidency_election"("p_election_id" "uuid", "p_vote" "public"."team_presidency_election_vote") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  current_user_id uuid;
  current_voter_team_member_id uuid;
  election_row public.team_presidency_elections%rowtype;
  candidate_user_id uuid;
  eligible_vote_count integer;
  accepted_vote_count integer;
  rejected_vote_count integer;
  approval_threshold integer;
  next_status public.team_presidency_election_status;
begin
  current_user_id := auth.uid();

  if current_user_id is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select * into election_row
  from public.team_presidency_elections
  where id = p_election_id;

  if election_row.id is null then
    raise exception 'TEAM_PRESIDENCY_ELECTION_NOT_FOUND';
  end if;

  if election_row.status <> 'PENDING' then
    raise exception 'TEAM_PRESIDENCY_ELECTION_NOT_PENDING';
  end if;

  if election_row.expires_at <= now() then
    update public.team_presidency_elections
    set status = 'EXPIRED',
        resolved_at = now()
    where id = election_row.id;

    raise exception 'TEAM_PRESIDENCY_ELECTION_EXPIRED';
  end if;

  select tm.id into current_voter_team_member_id
  from public.team_members tm
  join public.users u on u.person_id = tm.person_id
  where u.id = current_user_id
    and tm.team_id = election_row.team_id
    and tm.membership_status = 'ACTIVE'
  limit 1;

  if current_voter_team_member_id is null then
    raise exception 'TEAM_MEMBER_NOT_FOUND';
  end if;

  if current_voter_team_member_id = election_row.candidate_team_member_id then
    raise exception 'TEAM_PRESIDENCY_ELECTION_CANDIDATE_CANNOT_VOTE';
  end if;

  if not public.is_active_director_team_member(current_voter_team_member_id, election_row.team_id) then
    raise exception 'TEAM_PRESIDENCY_ELECTION_VOTER_DIRECTOR_REQUIRED';
  end if;

  insert into public.team_presidency_election_votes (
    election_id,
    vote,
    voter_team_member_id
  )
  values (
    election_row.id,
    p_vote,
    current_voter_team_member_id
  )
  on conflict (election_id, voter_team_member_id)
  do update set
    vote = excluded.vote,
    voted_at = now(),
    updated_at = now();

  update public.notifications
  set status = 'ARCHIVED',
      read_at = coalesce(read_at, now()),
      archived_at = coalesce(archived_at, now())
  where recipient_user_id = current_user_id
    and type = 'TEAM_PRESIDENCY_ELECTION_OPENED'
    and payload ->> 'presidency_election_id' = election_row.id::text
    and status <> 'ARCHIVED';

  select u.id into candidate_user_id
  from public.team_members tm
  join public.users u on u.person_id = tm.person_id
  where tm.id = election_row.candidate_team_member_id
  limit 1;

  select count(distinct tm.id) into eligible_vote_count
  from public.team_members tm
  join public.users u on u.person_id = tm.person_id and u.deleted_at is null
  join public.user_team_roles utr on utr.user_id = u.id
    and utr.team_id = tm.team_id
    and utr.role = 'DIRECTOR'
    and utr.revoked_at is null
  where tm.team_id = election_row.team_id
    and tm.membership_status = 'ACTIVE'
    and tm.id <> election_row.candidate_team_member_id;

  approval_threshold := floor(eligible_vote_count / 2.0)::integer + 1;

  select count(*) filter (where vote = 'ACCEPTED'),
         count(*) filter (where vote = 'REJECTED')
  into accepted_vote_count, rejected_vote_count
  from public.team_presidency_election_votes
  where election_id = election_row.id;

  next_status := 'PENDING';

  if accepted_vote_count >= approval_threshold then
    next_status := 'APPROVED';
  elsif rejected_vote_count >= approval_threshold then
    next_status := 'REJECTED';
  end if;

  if next_status in ('APPROVED', 'REJECTED') then
    update public.team_presidency_elections
    set status = next_status,
        resolved_at = now()
    where id = election_row.id;

    update public.notifications
    set status = 'ARCHIVED',
        read_at = coalesce(read_at, now()),
        archived_at = coalesce(archived_at, now())
    where type = 'TEAM_PRESIDENCY_ELECTION_OPENED'
      and payload ->> 'presidency_election_id' = election_row.id::text
      and status <> 'ARCHIVED';
  end if;

  if next_status = 'APPROVED' and candidate_user_id is not null then
    perform public.promote_team_member_to_president(
      election_row.team_id,
      election_row.candidate_team_member_id,
      current_user_id
    );

    perform public.create_notification(
      candidate_user_id,
      'TEAM_PRESIDENCY_ELECTION_APPROVED',
      'Você é o novo presidente',
      'Parabéns, você é o novo presidente do time.',
      '/notifications?presidency_election_id=' || election_row.id::text,
      jsonb_build_object(
        'team_id', election_row.team_id,
        'presidency_election_id', election_row.id,
        'notification_context', 'TEAM_PRESIDENCY_ELECTION_APPROVED'
      )
    );
  end if;

  return jsonb_build_object(
    'presidency_election', jsonb_build_object(
      'id', election_row.id,
      'status', next_status,
      'accepted_votes', accepted_vote_count,
      'rejected_votes', rejected_vote_count,
      'eligible_votes', eligible_vote_count,
      'approval_threshold', approval_threshold
    )
  );
end;
$$;


ALTER FUNCTION "public"."vote_team_presidency_election"("p_election_id" "uuid", "p_vote" "public"."team_presidency_election_vote") OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."app_admins" (
    "user_id" "uuid" NOT NULL,
    "granted_by_user_id" "uuid",
    "reason" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "revoked_at" timestamp with time zone
);


ALTER TABLE "public"."app_admins" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."local_opponents" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "team_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "search_name" "text" NOT NULL,
    "crest_media_id" "uuid",
    "contact_name" "text",
    "contact_phone" "text",
    "notes" "text",
    "metadata" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "created_by_user_id" "uuid",
    "archived_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_local_opponents_contact_name_not_blank_when_present" CHECK ((("contact_name" IS NULL) OR ("btrim"("contact_name") <> ''::"text"))),
    CONSTRAINT "ck_local_opponents_contact_phone_not_blank_when_present" CHECK ((("contact_phone" IS NULL) OR ("btrim"("contact_phone") <> ''::"text"))),
    CONSTRAINT "ck_local_opponents_name_not_blank" CHECK (("btrim"("name") <> ''::"text")),
    CONSTRAINT "ck_local_opponents_notes_not_blank_when_present" CHECK ((("notes" IS NULL) OR ("btrim"("notes") <> ''::"text")))
);


ALTER TABLE "public"."local_opponents" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."match_attendance_responses" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "scheduled_match_id" "uuid" NOT NULL,
    "team_id" "uuid" NOT NULL,
    "team_member_id" "uuid" NOT NULL,
    "response_status" "public"."attendance_response_status" DEFAULT 'PENDING'::"public"."attendance_response_status" NOT NULL,
    "notes" "text",
    "responded_by_user_id" "uuid",
    "responded_at" timestamp with time zone,
    "confirmed_no_show_by_user_id" "uuid",
    "confirmed_no_show_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_match_attendance_responses_no_show_actor_consistency" CHECK (((("response_status" = 'CONFIRMED_NO_SHOW'::"public"."attendance_response_status") AND ("confirmed_no_show_by_user_id" IS NOT NULL) AND ("confirmed_no_show_at" IS NOT NULL)) OR ("response_status" <> 'CONFIRMED_NO_SHOW'::"public"."attendance_response_status"))),
    CONSTRAINT "ck_match_attendance_responses_notes_not_blank_when_present" CHECK ((("notes" IS NULL) OR ("btrim"("notes") <> ''::"text"))),
    CONSTRAINT "ck_match_attendance_responses_responded_at_consistency" CHECK (((("response_status" = 'PENDING'::"public"."attendance_response_status") AND ("responded_at" IS NULL)) OR (("response_status" <> 'PENDING'::"public"."attendance_response_status") AND ("responded_at" IS NOT NULL))))
);


ALTER TABLE "public"."match_attendance_responses" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."match_events" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "match_id" "uuid" NOT NULL,
    "period_phase" "public"."match_period_phase",
    "event_type" "public"."match_event_type" NOT NULL,
    "occurred_at" timestamp with time zone,
    "clock_second" integer,
    "event_order" integer,
    "participant_side" "public"."participant_side" NOT NULL,
    "context_side" "public"."event_context_side",
    "time_confidence" "public"."match_event_time_confidence",
    "is_time_reviewed" boolean DEFAULT false NOT NULL,
    "canonicalized_at" timestamp with time zone,
    "primary_match_player_id" "uuid",
    "secondary_match_player_id" "uuid",
    "primary_match_opponent_player_id" "uuid",
    "secondary_match_opponent_player_id" "uuid",
    "origin_x" numeric,
    "origin_y" numeric,
    "target_x" numeric,
    "target_y" numeric,
    "body_part" "public"."body_part",
    "shot_outcome" "public"."shot_outcome",
    "save_difficulty" "public"."save_difficulty",
    "marking_failure_match_player_id" "uuid",
    "raw_clock_second" integer,
    "completion_stage" "public"."event_completion_stage" DEFAULT 'MINIMAL'::"public"."event_completion_stage" NOT NULL,
    "is_quick_mode" boolean DEFAULT false NOT NULL,
    "metadata" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "created_by_user_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_match_events_clock_second_non_negative" CHECK ((("clock_second" IS NULL) OR ("clock_second" >= 0))),
    CONSTRAINT "ck_match_events_event_order_positive" CHECK ((("event_order" IS NULL) OR ("event_order" > 0))),
    CONSTRAINT "ck_match_events_home_actor_consistency" CHECK ((("participant_side" <> 'HOME'::"public"."participant_side") OR ("primary_match_opponent_player_id" IS NULL))),
    CONSTRAINT "ck_match_events_opponent_actor_consistency" CHECK ((("participant_side" <> 'OPPONENT'::"public"."participant_side") OR ("primary_match_player_id" IS NULL))),
    CONSTRAINT "ck_match_events_origin_x_range" CHECK ((("origin_x" IS NULL) OR (("origin_x" >= (0)::numeric) AND ("origin_x" <= (100)::numeric)))),
    CONSTRAINT "ck_match_events_origin_y_range" CHECK ((("origin_y" IS NULL) OR (("origin_y" >= (0)::numeric) AND ("origin_y" <= (100)::numeric)))),
    CONSTRAINT "ck_match_events_raw_clock_second_non_negative" CHECK ((("raw_clock_second" IS NULL) OR ("raw_clock_second" >= 0))),
    CONSTRAINT "ck_match_events_target_x_range" CHECK ((("target_x" IS NULL) OR (("target_x" >= (0)::numeric) AND ("target_x" <= (100)::numeric)))),
    CONSTRAINT "ck_match_events_target_y_range" CHECK ((("target_y" IS NULL) OR (("target_y" >= (0)::numeric) AND ("target_y" <= (100)::numeric))))
);


ALTER TABLE "public"."match_events" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."match_opponent_players" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "match_id" "uuid" NOT NULL,
    "local_opponent_id" "uuid",
    "local_opponent_player_id" "uuid",
    "shirt_number" integer NOT NULL,
    "display_name_snapshot" "text",
    "photo_media_asset_id" "uuid",
    "is_starter" boolean DEFAULT false NOT NULL,
    "removed_at" timestamp with time zone,
    "removed_by_user_id" "uuid",
    "removal_reason" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_match_opponent_players_display_name_not_blank_when_present" CHECK ((("display_name_snapshot" IS NULL) OR ("btrim"("display_name_snapshot") <> ''::"text"))),
    CONSTRAINT "ck_match_opponent_players_removal_reason_not_blank_when_present" CHECK ((("removal_reason" IS NULL) OR ("btrim"("removal_reason") <> ''::"text"))),
    CONSTRAINT "ck_match_opponent_players_shirt_number_positive" CHECK (("shirt_number" > 0))
);


ALTER TABLE "public"."match_opponent_players" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."match_players" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "match_id" "uuid" NOT NULL,
    "team_id" "uuid" NOT NULL,
    "team_member_id" "uuid",
    "player_id" "uuid" NOT NULL,
    "shirt_number" integer NOT NULL,
    "is_starter" boolean DEFAULT false NOT NULL,
    "is_goalkeeper" boolean DEFAULT false NOT NULL,
    "is_team_player" boolean DEFAULT true NOT NULL,
    "initial_court_x" numeric(6,3),
    "initial_court_y" numeric(6,3),
    "removed_at" timestamp with time zone,
    "removed_by_user_id" "uuid",
    "removal_reason" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_match_players_initial_court_x_range" CHECK ((("initial_court_x" IS NULL) OR (("initial_court_x" >= (0)::numeric) AND ("initial_court_x" <= (100)::numeric)))),
    CONSTRAINT "ck_match_players_initial_court_y_range" CHECK ((("initial_court_y" IS NULL) OR (("initial_court_y" >= (0)::numeric) AND ("initial_court_y" <= (100)::numeric)))),
    CONSTRAINT "ck_match_players_removal_reason_not_blank_when_present" CHECK ((("removal_reason" IS NULL) OR ("btrim"("removal_reason") <> ''::"text"))),
    CONSTRAINT "ck_match_players_shirt_number_positive" CHECK (("shirt_number" > 0)),
    CONSTRAINT "ck_match_players_starter_position_consistency" CHECK ((("is_starter" = false) OR (("initial_court_x" IS NOT NULL) AND ("initial_court_y" IS NOT NULL))))
);


ALTER TABLE "public"."match_players" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."match_players_positions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "match_player_id" "uuid" NOT NULL,
    "modality_position_id" "uuid" NOT NULL,
    "is_initial" boolean DEFAULT true NOT NULL,
    "court_x" numeric(6,3),
    "court_y" numeric(6,3),
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_match_players_positions_court_x_range" CHECK ((("court_x" IS NULL) OR (("court_x" >= (0)::numeric) AND ("court_x" <= (100)::numeric)))),
    CONSTRAINT "ck_match_players_positions_court_y_range" CHECK ((("court_y" IS NULL) OR (("court_y" >= (0)::numeric) AND ("court_y" <= (100)::numeric))))
);


ALTER TABLE "public"."match_players_positions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."match_staff" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "match_id" "uuid" NOT NULL,
    "team_id" "uuid" NOT NULL,
    "person_id" "uuid" NOT NULL,
    "staff_role" "public"."staff_role" NOT NULL,
    "created_from_default" boolean DEFAULT false NOT NULL,
    "created_by_user_id" "uuid",
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_match_staff_notes_not_blank_when_present" CHECK ((("notes" IS NULL) OR ("btrim"("notes") <> ''::"text")))
);


ALTER TABLE "public"."match_staff" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."matches" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "team_id" "uuid" NOT NULL,
    "scheduled_match_id" "uuid",
    "opponent_type" "public"."match_opponent_type" NOT NULL,
    "opponent_team_id" "uuid",
    "local_opponent_id" "uuid",
    "opponent_name_snapshot" "text" NOT NULL,
    "venue_id" "uuid",
    "venue_name_snapshot" "text",
    "venue_address_snapshot" "text",
    "match_date" "date" NOT NULL,
    "match_time" time without time zone,
    "status" "public"."match_status" DEFAULT 'DRAFT'::"public"."match_status" NOT NULL,
    "operation_phase" "public"."match_operation_phase" DEFAULT 'READY_TO_START'::"public"."match_operation_phase" NOT NULL,
    "analysis_status" "public"."match_analysis_status" DEFAULT 'NOT_STARTED'::"public"."match_analysis_status" NOT NULL,
    "match_type" "public"."scheduled_match_type" DEFAULT 'FRIENDLY'::"public"."scheduled_match_type" NOT NULL,
    "modality" "public"."sport_modality" DEFAULT 'FUTSAL'::"public"."sport_modality" NOT NULL,
    "age_category" "public"."team_squad_age_category" NOT NULL,
    "organization_name" "text",
    "starters_count" integer NOT NULL,
    "frame_type" "public"."match_frame_type" NOT NULL,
    "home_score" integer DEFAULT 0 NOT NULL,
    "opponent_score" integer DEFAULT 0 NOT NULL,
    "started_at" timestamp with time zone,
    "ended_at" timestamp with time zone,
    "cancelled_at" timestamp with time zone,
    "created_by_user_id" "uuid" NOT NULL,
    "cancelled_by_user_id" "uuid",
    "video_url" "text",
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "gender_category" "public"."team_squad_gender_category" NOT NULL,
    CONSTRAINT "ck_matches_cancelled_time_consistency" CHECK ((("status" <> 'CANCELLED'::"public"."match_status") OR ("cancelled_at" IS NOT NULL))),
    CONSTRAINT "ck_matches_completed_time_consistency" CHECK ((("status" <> 'COMPLETED'::"public"."match_status") OR ("ended_at" IS NOT NULL))),
    CONSTRAINT "ck_matches_in_progress_time_consistency" CHECK ((("status" <> 'IN_PROGRESS'::"public"."match_status") OR ("started_at" IS NOT NULL))),
    CONSTRAINT "ck_matches_notes_not_blank_when_present" CHECK ((("notes" IS NULL) OR ("btrim"("notes") <> ''::"text"))),
    CONSTRAINT "ck_matches_operation_phase_vs_status" CHECK (((("operation_phase" = 'READY_TO_START'::"public"."match_operation_phase") AND ("status" = 'DRAFT'::"public"."match_status")) OR (("operation_phase" = ANY (ARRAY['FIRST_HALF_LIVE'::"public"."match_operation_phase", 'FIRST_HALF_PAUSED'::"public"."match_operation_phase", 'HALFTIME'::"public"."match_operation_phase", 'SECOND_HALF_LIVE'::"public"."match_operation_phase", 'SECOND_HALF_PAUSED'::"public"."match_operation_phase"])) AND ("status" = 'IN_PROGRESS'::"public"."match_status")) OR (("operation_phase" = 'COMPLETED'::"public"."match_operation_phase") AND ("status" = 'COMPLETED'::"public"."match_status")) OR (("operation_phase" = 'CANCELLED'::"public"."match_operation_phase") AND ("status" = 'CANCELLED'::"public"."match_status")))),
    CONSTRAINT "ck_matches_opponent_name_snapshot_not_blank" CHECK (("btrim"("opponent_name_snapshot") <> ''::"text")),
    CONSTRAINT "ck_matches_opponent_type_consistency" CHECK (((("opponent_type" = 'APP_TEAM'::"public"."match_opponent_type") AND ("opponent_team_id" IS NOT NULL) AND ("local_opponent_id" IS NULL)) OR (("opponent_type" = 'LOCAL_OPPONENT'::"public"."match_opponent_type") AND ("opponent_team_id" IS NULL)))),
    CONSTRAINT "ck_matches_score_non_negative" CHECK ((("home_score" >= 0) AND ("opponent_score" >= 0))),
    CONSTRAINT "ck_matches_starters_count_positive" CHECK (("starters_count" > 0)),
    CONSTRAINT "ck_matches_time_order" CHECK ((("started_at" IS NULL) OR ("ended_at" IS NULL) OR ("ended_at" >= "started_at"))),
    CONSTRAINT "ck_matches_video_url_not_blank_when_present" CHECK ((("video_url" IS NULL) OR ("btrim"("video_url") <> ''::"text")))
);


ALTER TABLE "public"."matches" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."media_assets" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "owner_user_id" "uuid",
    "domain" "text" NOT NULL,
    "purpose" "text" NOT NULL,
    "storage_bucket" "text",
    "storage_path" "text",
    "public_url" "text",
    "mime_type" "text",
    "byte_size" bigint,
    "status" "public"."media_asset_status" DEFAULT 'TEMPORARY'::"public"."media_asset_status" NOT NULL,
    "is_temporary" boolean DEFAULT true NOT NULL,
    "upload_token" "text",
    "expires_at" timestamp with time zone,
    "consumed_at" timestamp with time zone,
    "metadata" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_media_assets_domain_not_blank" CHECK (("btrim"("domain") <> ''::"text")),
    CONSTRAINT "ck_media_assets_purpose_not_blank" CHECK (("btrim"("purpose") <> ''::"text")),
    CONSTRAINT "ck_media_assets_storage_bucket_not_blank_when_present" CHECK ((("storage_bucket" IS NULL) OR ("btrim"("storage_bucket") <> ''::"text"))),
    CONSTRAINT "ck_media_assets_storage_path_not_blank_when_present" CHECK ((("storage_path" IS NULL) OR ("btrim"("storage_path") <> ''::"text")))
);


ALTER TABLE "public"."media_assets" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."modality_positions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "modality" "public"."sport_modality" NOT NULL,
    "code" "text" NOT NULL,
    "label" "text" NOT NULL,
    "sort_order" integer,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_modality_positions_code_not_blank" CHECK (("btrim"("code") <> ''::"text")),
    CONSTRAINT "ck_modality_positions_label_not_blank" CHECK (("btrim"("label") <> ''::"text"))
);


ALTER TABLE "public"."modality_positions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."notification_push_outbox" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "notification_id" "uuid" NOT NULL,
    "recipient_user_id" "uuid" NOT NULL,
    "provider" "text" DEFAULT 'EXPO'::"text" NOT NULL,
    "status" "text" DEFAULT 'PENDING'::"text" NOT NULL,
    "attempts" integer DEFAULT 0 NOT NULL,
    "next_attempt_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "last_attempt_at" timestamp with time zone,
    "locked_at" timestamp with time zone,
    "sent_at" timestamp with time zone,
    "error_code" "text",
    "error_message" "text",
    "payload" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_notification_push_outbox_attempts_non_negative" CHECK (("attempts" >= 0)),
    CONSTRAINT "ck_notification_push_outbox_error_code_not_blank_when_present" CHECK ((("error_code" IS NULL) OR ("btrim"("error_code") <> ''::"text"))),
    CONSTRAINT "ck_notification_push_outbox_error_message_not_blank_when_presen" CHECK ((("error_message" IS NULL) OR ("btrim"("error_message") <> ''::"text"))),
    CONSTRAINT "ck_notification_push_outbox_provider" CHECK (("provider" = 'EXPO'::"text")),
    CONSTRAINT "ck_notification_push_outbox_status" CHECK (("status" = ANY (ARRAY['PENDING'::"text", 'PROCESSING'::"text", 'SENT'::"text", 'FAILED'::"text", 'SKIPPED'::"text"])))
);


ALTER TABLE "public"."notification_push_outbox" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."notifications" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "recipient_user_id" "uuid" NOT NULL,
    "type" "public"."notification_type" NOT NULL,
    "title" "text" NOT NULL,
    "body" "text",
    "status" "public"."notification_status" DEFAULT 'UNREAD'::"public"."notification_status" NOT NULL,
    "action_url" "text",
    "payload" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "read_at" timestamp with time zone,
    "archived_at" timestamp with time zone,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_notifications_action_url_not_blank_when_present" CHECK ((("action_url" IS NULL) OR ("btrim"("action_url") <> ''::"text"))),
    CONSTRAINT "ck_notifications_archived_status_consistency" CHECK (((("status" = 'ARCHIVED'::"public"."notification_status") AND ("archived_at" IS NOT NULL)) OR (("status" <> 'ARCHIVED'::"public"."notification_status") AND ("archived_at" IS NULL)))),
    CONSTRAINT "ck_notifications_body_not_blank_when_present" CHECK ((("body" IS NULL) OR ("btrim"("body") <> ''::"text"))),
    CONSTRAINT "ck_notifications_title_not_blank" CHECK (("btrim"("title") <> ''::"text")),
    CONSTRAINT "ck_notifications_unread_read_at_consistency" CHECK (((("status" = 'UNREAD'::"public"."notification_status") AND ("read_at" IS NULL)) OR ("status" = ANY (ARRAY['READ'::"public"."notification_status", 'ARCHIVED'::"public"."notification_status"]))))
);


ALTER TABLE "public"."notifications" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."person_claim_merge_items" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "merge_id" "uuid" NOT NULL,
    "operation" "public"."person_claim_merge_item_operation" NOT NULL,
    "table_name" "text" NOT NULL,
    "record_id" "uuid",
    "record_pk" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "column_name" "text",
    "old_value" "jsonb",
    "new_value" "jsonb",
    "applied_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "reverted_at" timestamp with time zone,
    CONSTRAINT "ck_person_claim_merge_items_column_name_not_blank" CHECK ((("column_name" IS NULL) OR ("btrim"("column_name") <> ''::"text"))),
    CONSTRAINT "ck_person_claim_merge_items_record_reference" CHECK ((("record_id" IS NOT NULL) OR ("record_pk" <> '{}'::"jsonb"))),
    CONSTRAINT "ck_person_claim_merge_items_table_name_not_blank" CHECK (("btrim"("table_name") <> ''::"text"))
);


ALTER TABLE "public"."person_claim_merge_items" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."person_claim_merges" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "claim_request_id" "uuid" NOT NULL,
    "team_id" "uuid" NOT NULL,
    "source_person_id" "uuid" NOT NULL,
    "target_person_id" "uuid" NOT NULL,
    "source_player_id" "uuid",
    "target_player_id" "uuid",
    "source_team_member_id" "uuid" NOT NULL,
    "target_team_member_id" "uuid",
    "requested_by_user_id" "uuid" NOT NULL,
    "approved_by_user_id" "uuid" NOT NULL,
    "status" "public"."person_claim_merge_status" DEFAULT 'APPLIED'::"public"."person_claim_merge_status" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "applied_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "reverted_at" timestamp with time zone,
    "reverted_by_user_id" "uuid",
    "rollback_reason" "text",
    CONSTRAINT "ck_person_claim_merges_not_same_person" CHECK (("source_person_id" <> "target_person_id")),
    CONSTRAINT "ck_person_claim_merges_not_same_team_member" CHECK (("source_team_member_id" <> "target_team_member_id")),
    CONSTRAINT "ck_person_claim_merges_reverted_consistency" CHECK (((("status" = 'REVERTED'::"public"."person_claim_merge_status") AND ("reverted_at" IS NOT NULL) AND ("reverted_by_user_id" IS NOT NULL)) OR ("status" <> 'REVERTED'::"public"."person_claim_merge_status"))),
    CONSTRAINT "ck_person_claim_merges_rollback_reason_not_blank" CHECK ((("rollback_reason" IS NULL) OR ("btrim"("rollback_reason") <> ''::"text")))
);


ALTER TABLE "public"."person_claim_merges" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."person_claim_request_notifications" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "claim_request_id" "uuid" NOT NULL,
    "notification_id" "uuid",
    "recipient_user_id" "uuid" NOT NULL,
    "recipient_role" "public"."team_role",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."person_claim_request_notifications" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."person_claim_requests" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "team_id" "uuid" NOT NULL,
    "requester_user_id" "uuid" NOT NULL,
    "requester_person_id" "uuid" NOT NULL,
    "source_person_id" "uuid" NOT NULL,
    "source_player_id" "uuid",
    "source_team_member_id" "uuid" NOT NULL,
    "source_team_player_id" "uuid",
    "claim_mode" "public"."person_claim_mode" NOT NULL,
    "status" "public"."person_claim_request_status" DEFAULT 'PENDING'::"public"."person_claim_request_status" NOT NULL,
    "requested_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "cancelled_at" timestamp with time zone,
    "cancelled_by_user_id" "uuid",
    "resolved_at" timestamp with time zone,
    "resolved_by_user_id" "uuid",
    "rejection_reason" "text",
    "requester_snapshot" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "source_snapshot" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_person_claim_requests_cancelled_consistency" CHECK (((("status" = 'CANCELLED'::"public"."person_claim_request_status") AND ("cancelled_at" IS NOT NULL) AND ("cancelled_by_user_id" IS NOT NULL)) OR ("status" <> 'CANCELLED'::"public"."person_claim_request_status"))),
    CONSTRAINT "ck_person_claim_requests_not_same_person" CHECK (("requester_person_id" <> "source_person_id")),
    CONSTRAINT "ck_person_claim_requests_pending_consistency" CHECK (((("status" = 'PENDING'::"public"."person_claim_request_status") AND ("cancelled_at" IS NULL) AND ("resolved_at" IS NULL)) OR ("status" <> 'PENDING'::"public"."person_claim_request_status"))),
    CONSTRAINT "ck_person_claim_requests_rejection_reason_not_blank" CHECK ((("rejection_reason" IS NULL) OR ("btrim"("rejection_reason") <> ''::"text"))),
    CONSTRAINT "ck_person_claim_requests_resolved_consistency" CHECK (((("status" = ANY (ARRAY['APPROVED'::"public"."person_claim_request_status", 'REJECTED'::"public"."person_claim_request_status"])) AND ("resolved_at" IS NOT NULL) AND ("resolved_by_user_id" IS NOT NULL)) OR ("status" <> ALL (ARRAY['APPROVED'::"public"."person_claim_request_status", 'REJECTED'::"public"."person_claim_request_status"]))))
);


ALTER TABLE "public"."person_claim_requests" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."person_social_connections" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "person_id" "uuid" NOT NULL,
    "platform" "public"."social_platform" NOT NULL,
    "handle" "text",
    "channel_url" "text",
    "connection_status" "public"."social_connection_status" DEFAULT 'PENDING'::"public"."social_connection_status" NOT NULL,
    "is_visible" boolean DEFAULT true NOT NULL,
    "display_order" integer DEFAULT 0 NOT NULL,
    "last_validated_at" timestamp with time zone,
    "external_account_id" "text",
    "access_token_ref" "text",
    "refresh_token_ref" "text",
    "token_expires_at" timestamp with time zone,
    "created_by_user_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_person_social_connections_channel_url_not_blank_when_present" CHECK ((("channel_url" IS NULL) OR ("btrim"("channel_url") <> ''::"text"))),
    CONSTRAINT "ck_person_social_connections_display_order_non_negative" CHECK (("display_order" >= 0)),
    CONSTRAINT "ck_person_social_connections_handle_not_blank_when_present" CHECK ((("handle" IS NULL) OR ("btrim"("handle") <> ''::"text"))),
    CONSTRAINT "ck_person_social_connections_handle_or_channel_url_required" CHECK (((NULLIF("btrim"(COALESCE("handle", ''::"text")), ''::"text") IS NOT NULL) OR (NULLIF("btrim"(COALESCE("channel_url", ''::"text")), ''::"text") IS NOT NULL)))
);


ALTER TABLE "public"."person_social_connections" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."persons" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "full_name" "text",
    "nickname" "text" NOT NULL,
    "avatar_media_id" "uuid",
    "search_name" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "gender" "public"."person_gender",
    "merge_status" "public"."operational_merge_status" DEFAULT 'ACTIVE'::"public"."operational_merge_status" NOT NULL,
    "merged_into_person_id" "uuid",
    "merged_at" timestamp with time zone,
    "birth_date" "date",
    CONSTRAINT "ck_persons_birth_date_not_future" CHECK ((("birth_date" IS NULL) OR ("birth_date" <= CURRENT_DATE))),
    CONSTRAINT "ck_persons_full_name_not_blank_when_present" CHECK ((("full_name" IS NULL) OR ("btrim"("full_name") <> ''::"text"))),
    CONSTRAINT "ck_persons_merge_not_self" CHECK ((("merged_into_person_id" IS NULL) OR ("merged_into_person_id" <> "id"))),
    CONSTRAINT "ck_persons_merged_state_consistency" CHECK (((("merge_status" = 'MERGED'::"public"."operational_merge_status") AND ("merged_into_person_id" IS NOT NULL) AND ("merged_at" IS NOT NULL)) OR ("merge_status" <> 'MERGED'::"public"."operational_merge_status"))),
    CONSTRAINT "ck_persons_nickname_not_blank" CHECK (("btrim"("nickname") <> ''::"text")),
    CONSTRAINT "ck_persons_search_name_not_blank" CHECK (("btrim"("search_name") <> ''::"text"))
);


ALTER TABLE "public"."persons" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."player_modalities" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "player_id" "uuid" NOT NULL,
    "modality" "public"."sport_modality" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."player_modalities" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."player_positions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "player_id" "uuid" NOT NULL,
    "modality_position_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."player_positions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."players" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "person_id" "uuid" NOT NULL,
    "dominant_foot" "public"."dominant_foot",
    "birth_date" "date",
    "height_cm" integer,
    "weight_kg" numeric(5,2),
    "profile_completeness_status" "public"."player_profile_completeness_status" DEFAULT 'INCOMPLETE'::"public"."player_profile_completeness_status" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "merge_status" "public"."operational_merge_status" DEFAULT 'ACTIVE'::"public"."operational_merge_status" NOT NULL,
    "merged_into_player_id" "uuid",
    "merged_at" timestamp with time zone,
    CONSTRAINT "ck_players_birth_date_not_future" CHECK ((("birth_date" IS NULL) OR ("birth_date" <= CURRENT_DATE))),
    CONSTRAINT "ck_players_height_cm_positive" CHECK ((("height_cm" IS NULL) OR ("height_cm" > 0))),
    CONSTRAINT "ck_players_merge_not_self" CHECK ((("merged_into_player_id" IS NULL) OR ("merged_into_player_id" <> "id"))),
    CONSTRAINT "ck_players_merged_state_consistency" CHECK (((("merge_status" = 'MERGED'::"public"."operational_merge_status") AND ("merged_into_player_id" IS NOT NULL) AND ("merged_at" IS NOT NULL)) OR ("merge_status" <> 'MERGED'::"public"."operational_merge_status"))),
    CONSTRAINT "ck_players_weight_kg_positive" CHECK ((("weight_kg" IS NULL) OR ("weight_kg" > (0)::numeric)))
);


ALTER TABLE "public"."players" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."scheduled_matches" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "team_id" "uuid" NOT NULL,
    "origin_type" "public"."scheduled_match_origin_type" DEFAULT 'PLANNED'::"public"."scheduled_match_origin_type" NOT NULL,
    "opponent_type" "public"."scheduled_match_opponent_type" NOT NULL,
    "opponent_team_id" "uuid",
    "local_opponent_id" "uuid",
    "opponent_name" "text" NOT NULL,
    "match_date" "date" NOT NULL,
    "match_time" time without time zone NOT NULL,
    "modality" "public"."sport_modality" NOT NULL,
    "match_type" "public"."scheduled_match_type" DEFAULT 'FRIENDLY'::"public"."scheduled_match_type" NOT NULL,
    "age_category" "public"."team_squad_age_category" NOT NULL,
    "organization_name" "text",
    "venue_id" "uuid",
    "venue_name_snapshot" "text",
    "venue_address_snapshot" "text",
    "home_match_capability_snapshot" "public"."home_match_capability",
    "match_frame_count" integer DEFAULT 1 NOT NULL,
    "starters_count" integer NOT NULL,
    "status" "public"."scheduled_match_status" DEFAULT 'PLANNED'::"public"."scheduled_match_status" NOT NULL,
    "team_visibility_at" timestamp with time zone,
    "publish_match_announcement" boolean DEFAULT false NOT NULL,
    "announcement_publish_at" timestamp with time zone,
    "announcement_platforms" "jsonb",
    "created_by_user_id" "uuid" NOT NULL,
    "confirmed_by_user_id" "uuid",
    "confirmed_at" timestamp with time zone,
    "cancelled_by_user_id" "uuid",
    "cancelled_at" timestamp with time zone,
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "schedule_group_id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "counterpart_scheduled_match_id" "uuid",
    "gender_category" "public"."team_squad_gender_category" NOT NULL,
    CONSTRAINT "ck_scheduled_matches_announcement_publish_at_consistency" CHECK ((("publish_match_announcement" = false) OR ("announcement_publish_at" IS NOT NULL))),
    CONSTRAINT "ck_scheduled_matches_cancelled_consistency" CHECK ((("status" <> 'CANCELLED'::"public"."scheduled_match_status") OR ("cancelled_at" IS NOT NULL))),
    CONSTRAINT "ck_scheduled_matches_confirmed_consistency" CHECK ((("status" <> ALL (ARRAY['CONFIRMED_INTERNAL'::"public"."scheduled_match_status", 'RELEASED_TO_TEAM'::"public"."scheduled_match_status"])) OR ("confirmed_at" IS NOT NULL))),
    CONSTRAINT "ck_scheduled_matches_counterpart_not_self" CHECK ((("counterpart_scheduled_match_id" IS NULL) OR ("counterpart_scheduled_match_id" <> "id"))),
    CONSTRAINT "ck_scheduled_matches_frame_count_allowed" CHECK (("match_frame_count" = ANY (ARRAY[1, 2]))),
    CONSTRAINT "ck_scheduled_matches_notes_not_blank_when_present" CHECK ((("notes" IS NULL) OR ("btrim"("notes") <> ''::"text"))),
    CONSTRAINT "ck_scheduled_matches_opponent_name_not_blank" CHECK (("btrim"("opponent_name") <> ''::"text")),
    CONSTRAINT "ck_scheduled_matches_opponent_type_consistency" CHECK (((("opponent_type" = 'APP_TEAM'::"public"."scheduled_match_opponent_type") AND ("opponent_team_id" IS NOT NULL) AND ("local_opponent_id" IS NULL)) OR (("opponent_type" = 'LOCAL_OPPONENT'::"public"."scheduled_match_opponent_type") AND ("opponent_team_id" IS NULL)))),
    CONSTRAINT "ck_scheduled_matches_organization_name_not_blank_when_present" CHECK ((("organization_name" IS NULL) OR ("btrim"("organization_name") <> ''::"text"))),
    CONSTRAINT "ck_scheduled_matches_starters_count_positive" CHECK (("starters_count" > 0)),
    CONSTRAINT "ck_scheduled_matches_visibility_consistency" CHECK ((("status" <> ALL (ARRAY['CONFIRMED_INTERNAL'::"public"."scheduled_match_status", 'RELEASED_TO_TEAM'::"public"."scheduled_match_status"])) OR ("team_visibility_at" IS NOT NULL)))
);


ALTER TABLE "public"."scheduled_matches" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."social_connection_secrets" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "secret_ref" "text" DEFAULT ("gen_random_uuid"())::"text" NOT NULL,
    "platform" "public"."social_platform" NOT NULL,
    "secret_kind" "public"."social_secret_kind" NOT NULL,
    "encrypted_secret" "text" NOT NULL,
    "key_version" "text",
    "metadata" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "created_by_user_id" "uuid",
    "last_used_at" timestamp with time zone,
    "revoked_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_social_connection_secrets_encrypted_secret_not_blank" CHECK (("btrim"("encrypted_secret") <> ''::"text")),
    CONSTRAINT "ck_social_connection_secrets_key_version_not_blank_when_present" CHECK ((("key_version" IS NULL) OR ("btrim"("key_version") <> ''::"text"))),
    CONSTRAINT "ck_social_connection_secrets_secret_ref_not_blank" CHECK (("btrim"("secret_ref") <> ''::"text"))
);


ALTER TABLE "public"."social_connection_secrets" OWNER TO "postgres";


COMMENT ON TABLE "public"."social_connection_secrets" IS 'Acesso apenas via service_role (Edge Functions). RLS habilitada sem policies e intencional.';



CREATE TABLE IF NOT EXISTS "public"."team_contact_squads" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "team_contact_id" "uuid" NOT NULL,
    "team_squad_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."team_contact_squads" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."team_contacts" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "team_id" "uuid" NOT NULL,
    "person_id" "uuid",
    "user_id" "uuid",
    "display_name" "text" NOT NULL,
    "contact_phone" "text" NOT NULL,
    "contact_email" "text",
    "notes" "text",
    "status" "text" DEFAULT 'ACTIVE'::"text" NOT NULL,
    "created_by_user_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_team_contacts_contact_phone_not_blank" CHECK (("btrim"("contact_phone") <> ''::"text")),
    CONSTRAINT "ck_team_contacts_display_name_not_blank" CHECK (("btrim"("display_name") <> ''::"text")),
    CONSTRAINT "ck_team_contacts_email_not_blank_when_present" CHECK ((("contact_email" IS NULL) OR ("btrim"("contact_email") <> ''::"text"))),
    CONSTRAINT "ck_team_contacts_status" CHECK (("status" = ANY (ARRAY['ACTIVE'::"text", 'ARCHIVED'::"text"])))
);


ALTER TABLE "public"."team_contacts" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."team_join_requests" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "team_id" "uuid" NOT NULL,
    "requester_user_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "status" "public"."team_join_request_status" DEFAULT 'PENDING'::"public"."team_join_request_status" NOT NULL,
    "source_context" "public"."join_request_source",
    "requested_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "responded_at" timestamp with time zone,
    "responded_by_user_id" "uuid",
    "approved_membership_mode" "public"."approved_membership_mode",
    "rejection_reason" "text",
    "cancelled_at" timestamp with time zone,
    CONSTRAINT "ck_team_join_requests_approved_mode_consistency" CHECK (((("status" = 'APPROVED'::"public"."team_join_request_status") AND ("approved_membership_mode" IS NOT NULL)) OR (("status" <> 'APPROVED'::"public"."team_join_request_status") AND ("approved_membership_mode" IS NULL)))),
    CONSTRAINT "ck_team_join_requests_cancelled_at_consistency" CHECK (((("status" = 'CANCELLED'::"public"."team_join_request_status") AND ("cancelled_at" IS NOT NULL)) OR (("status" <> 'CANCELLED'::"public"."team_join_request_status") AND ("cancelled_at" IS NULL)))),
    CONSTRAINT "ck_team_join_requests_rejection_reason_not_blank_when_present" CHECK ((("rejection_reason" IS NULL) OR ("btrim"("rejection_reason") <> ''::"text"))),
    CONSTRAINT "ck_team_join_requests_rejection_reason_status_consistency" CHECK ((("status" = 'REJECTED'::"public"."team_join_request_status") OR (("status" <> 'REJECTED'::"public"."team_join_request_status") AND ("rejection_reason" IS NULL)))),
    CONSTRAINT "ck_team_join_requests_requested_cancelled_order" CHECK ((("cancelled_at" IS NULL) OR ("cancelled_at" >= "requested_at"))),
    CONSTRAINT "ck_team_join_requests_requested_responded_order" CHECK ((("responded_at" IS NULL) OR ("responded_at" >= "requested_at"))),
    CONSTRAINT "ck_team_join_requests_response_consistency" CHECK (((("status" = ANY (ARRAY['APPROVED'::"public"."team_join_request_status", 'REJECTED'::"public"."team_join_request_status"])) AND ("responded_at" IS NOT NULL)) OR ("status" <> ALL (ARRAY['APPROVED'::"public"."team_join_request_status", 'REJECTED'::"public"."team_join_request_status"]))))
);


ALTER TABLE "public"."team_join_requests" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."team_members" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "team_id" "uuid" NOT NULL,
    "person_id" "uuid" NOT NULL,
    "membership_status" "public"."team_membership_status" DEFAULT 'ACTIVE'::"public"."team_membership_status" NOT NULL,
    "joined_at" timestamp with time zone,
    "left_at" timestamp with time zone,
    "created_by_user_id" "uuid",
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "merge_status" "public"."operational_merge_status" DEFAULT 'ACTIVE'::"public"."operational_merge_status" NOT NULL,
    "merged_into_team_member_id" "uuid",
    "merged_at" timestamp with time zone,
    CONSTRAINT "ck_team_members_left_at_after_joined_at" CHECK ((("joined_at" IS NULL) OR ("left_at" IS NULL) OR ("left_at" >= "joined_at"))),
    CONSTRAINT "ck_team_members_merge_not_self" CHECK ((("merged_into_team_member_id" IS NULL) OR ("merged_into_team_member_id" <> "id"))),
    CONSTRAINT "ck_team_members_merged_state_consistency" CHECK (((("merge_status" = 'MERGED'::"public"."operational_merge_status") AND ("merged_into_team_member_id" IS NOT NULL) AND ("merged_at" IS NOT NULL)) OR ("merge_status" <> 'MERGED'::"public"."operational_merge_status"))),
    CONSTRAINT "ck_team_members_notes_not_blank_when_present" CHECK ((("notes" IS NULL) OR ("btrim"("notes") <> ''::"text")))
);


ALTER TABLE "public"."team_members" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."team_modalities" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "team_id" "uuid" NOT NULL,
    "modality" "public"."sport_modality" NOT NULL,
    "created_by_user_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "default_match_frame_count" smallint DEFAULT 1 NOT NULL,
    CONSTRAINT "ck_team_modalities_default_match_frame_count" CHECK (("default_match_frame_count" = ANY (ARRAY[1, 2])))
);


ALTER TABLE "public"."team_modalities" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."team_player_frame_defaults" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "team_id" "uuid" NOT NULL,
    "player_id" "uuid" NOT NULL,
    "modality" "public"."sport_modality" NOT NULL,
    "default_frame_type" "public"."default_frame_type" DEFAULT 'UNASSIGNED'::"public"."default_frame_type" NOT NULL,
    "created_by_user_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."team_player_frame_defaults" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."team_players" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "team_member_id" "uuid" NOT NULL,
    "player_id" "uuid" NOT NULL,
    "status" "public"."team_player_status" DEFAULT 'ACTIVE'::"public"."team_player_status" NOT NULL,
    "joined_at" timestamp with time zone,
    "left_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_team_players_left_at_after_joined_at" CHECK ((("joined_at" IS NULL) OR ("left_at" IS NULL) OR ("left_at" >= "joined_at")))
);


ALTER TABLE "public"."team_players" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."team_presidency_election_votes" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "election_id" "uuid" NOT NULL,
    "voter_team_member_id" "uuid" NOT NULL,
    "vote" "public"."team_presidency_election_vote" NOT NULL,
    "voted_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."team_presidency_election_votes" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."team_presidency_elections" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "team_id" "uuid" NOT NULL,
    "candidate_team_member_id" "uuid" NOT NULL,
    "created_by_team_member_id" "uuid" NOT NULL,
    "status" "public"."team_presidency_election_status" DEFAULT 'PENDING'::"public"."team_presidency_election_status" NOT NULL,
    "opened_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "expires_at" timestamp with time zone DEFAULT ("now"() + '3 days'::interval) NOT NULL,
    "resolved_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_team_presidency_elections_distinct_members" CHECK (("candidate_team_member_id" <> "created_by_team_member_id")),
    CONSTRAINT "ck_team_presidency_elections_expires_after_opened" CHECK (("expires_at" > "opened_at")),
    CONSTRAINT "ck_team_presidency_elections_resolved_status" CHECK (((("status" = ANY (ARRAY['APPROVED'::"public"."team_presidency_election_status", 'REJECTED'::"public"."team_presidency_election_status", 'CANCELLED'::"public"."team_presidency_election_status", 'EXPIRED'::"public"."team_presidency_election_status"])) AND ("resolved_at" IS NOT NULL)) OR (("status" = 'PENDING'::"public"."team_presidency_election_status") AND ("resolved_at" IS NULL))))
);


ALTER TABLE "public"."team_presidency_elections" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."team_settings" (
    "team_id" "uuid" NOT NULL,
    "default_theme_id" "uuid",
    "default_language_mode" "public"."language_mode",
    "reactions_enabled" boolean DEFAULT true NOT NULL,
    "comments_enabled" boolean DEFAULT true NOT NULL,
    "public_feed_enabled" boolean DEFAULT true NOT NULL,
    "default_publish_team_events" boolean DEFAULT false NOT NULL,
    "ui_primary_color_source" "public"."team_color_source",
    "ui_secondary_color_source" "public"."team_color_source",
    "ui_background_color_source" "public"."team_color_source",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "ui_surface_base_color" "text",
    "ui_surface_card_color" "text",
    "ui_text_primary_color" "text",
    "ui_text_muted_color" "text",
    "ui_accent_primary_color" "text",
    "ui_accent_on_primary_color" "text",
    "ui_border_default_color" "text",
    CONSTRAINT "ck_team_settings_ui_accent_on_primary_color_hex" CHECK ((("ui_accent_on_primary_color" IS NULL) OR ("ui_accent_on_primary_color" ~* '^#[0-9A-F]{6}$'::"text"))),
    CONSTRAINT "ck_team_settings_ui_accent_primary_color_hex" CHECK ((("ui_accent_primary_color" IS NULL) OR ("ui_accent_primary_color" ~* '^#[0-9A-F]{6}$'::"text"))),
    CONSTRAINT "ck_team_settings_ui_border_default_color_hex" CHECK ((("ui_border_default_color" IS NULL) OR ("ui_border_default_color" ~* '^#[0-9A-F]{6}$'::"text"))),
    CONSTRAINT "ck_team_settings_ui_surface_base_color_hex" CHECK ((("ui_surface_base_color" IS NULL) OR ("ui_surface_base_color" ~* '^#[0-9A-F]{6}$'::"text"))),
    CONSTRAINT "ck_team_settings_ui_surface_card_color_hex" CHECK ((("ui_surface_card_color" IS NULL) OR ("ui_surface_card_color" ~* '^#[0-9A-F]{6}$'::"text"))),
    CONSTRAINT "ck_team_settings_ui_text_muted_color_hex" CHECK ((("ui_text_muted_color" IS NULL) OR ("ui_text_muted_color" ~* '^#[0-9A-F]{6}$'::"text"))),
    CONSTRAINT "ck_team_settings_ui_text_primary_color_hex" CHECK ((("ui_text_primary_color" IS NULL) OR ("ui_text_primary_color" ~* '^#[0-9A-F]{6}$'::"text")))
);


ALTER TABLE "public"."team_settings" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."team_social_connections" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "team_id" "uuid" NOT NULL,
    "platform" "public"."social_platform" NOT NULL,
    "handle" "text",
    "channel_url" "text",
    "connection_status" "public"."social_connection_status" DEFAULT 'PENDING'::"public"."social_connection_status" NOT NULL,
    "external_account_id" "text",
    "access_token_ref" "text",
    "refresh_token_ref" "text",
    "token_expires_at" timestamp with time zone,
    "publish_events_enabled" boolean DEFAULT false NOT NULL,
    "last_validated_at" timestamp with time zone,
    "last_publish_at" timestamp with time zone,
    "created_by_user_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_team_social_connections_channel_url_not_blank_when_present" CHECK ((("channel_url" IS NULL) OR ("btrim"("channel_url") <> ''::"text"))),
    CONSTRAINT "ck_team_social_connections_handle_not_blank_when_present" CHECK ((("handle" IS NULL) OR ("btrim"("handle") <> ''::"text"))),
    CONSTRAINT "ck_team_social_connections_publish_requires_connected" CHECK ((("publish_events_enabled" = false) OR ("connection_status" = 'CONNECTED'::"public"."social_connection_status")))
);


ALTER TABLE "public"."team_social_connections" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."team_squad_player_frame_assignments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "team_squad_id" "uuid" NOT NULL,
    "team_player_id" "uuid" NOT NULL,
    "frame_type" "public"."default_frame_type" NOT NULL,
    "status" "public"."team_squad_player_status" DEFAULT 'ACTIVE'::"public"."team_squad_player_status" NOT NULL,
    "joined_at" timestamp with time zone,
    "left_at" timestamp with time zone,
    "created_by_user_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "default_jersey_number" smallint,
    CONSTRAINT "ck_team_squad_player_frame_assignments_default_jersey_number_po" CHECK ((("default_jersey_number" IS NULL) OR ("default_jersey_number" > 0))),
    CONSTRAINT "ck_team_squad_player_frame_assignments_frame_type" CHECK (("frame_type" = ANY (ARRAY['FIRST_FRAME'::"public"."default_frame_type", 'SECOND_FRAME'::"public"."default_frame_type"]))),
    CONSTRAINT "ck_team_squad_player_frame_assignments_left_at_after_joined_at" CHECK ((("joined_at" IS NULL) OR ("left_at" IS NULL) OR ("left_at" >= "joined_at")))
);


ALTER TABLE "public"."team_squad_player_frame_assignments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."team_squad_player_frame_positions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "team_squad_player_frame_assignment_id" "uuid" NOT NULL,
    "modality_position_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."team_squad_player_frame_positions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."team_squad_players" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "team_squad_id" "uuid" NOT NULL,
    "team_player_id" "uuid" NOT NULL,
    "status" "public"."team_squad_player_status" DEFAULT 'ACTIVE'::"public"."team_squad_player_status" NOT NULL,
    "joined_at" timestamp with time zone,
    "left_at" timestamp with time zone,
    "default_jersey_number" smallint,
    "created_by_user_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_team_squad_players_default_jersey_number_positive" CHECK ((("default_jersey_number" IS NULL) OR ("default_jersey_number" > 0))),
    CONSTRAINT "ck_team_squad_players_left_at_after_joined_at" CHECK ((("joined_at" IS NULL) OR ("left_at" IS NULL) OR ("left_at" >= "joined_at")))
);


ALTER TABLE "public"."team_squad_players" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."team_squad_staff_assignments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "team_squad_id" "uuid" NOT NULL,
    "team_member_id" "uuid" NOT NULL,
    "role" "public"."team_role" NOT NULL,
    "status" "public"."team_squad_staff_assignment_status" DEFAULT 'ACTIVE'::"public"."team_squad_staff_assignment_status" NOT NULL,
    "assigned_at" timestamp with time zone,
    "ended_at" timestamp with time zone,
    "created_by_user_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_team_squad_staff_assignments_ended_at_after_assigned_at" CHECK ((("assigned_at" IS NULL) OR ("ended_at" IS NULL) OR ("ended_at" >= "assigned_at")))
);


ALTER TABLE "public"."team_squad_staff_assignments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."team_squad_staff_frame_assignments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "team_squad_id" "uuid" NOT NULL,
    "team_member_id" "uuid" NOT NULL,
    "role" "public"."team_role" DEFAULT 'COMMITTEE'::"public"."team_role" NOT NULL,
    "staff_function" "public"."team_squad_staff_function" NOT NULL,
    "frame_type" "public"."default_frame_type" NOT NULL,
    "status" "public"."team_squad_staff_assignment_status" DEFAULT 'ACTIVE'::"public"."team_squad_staff_assignment_status" NOT NULL,
    "assigned_at" timestamp with time zone,
    "ended_at" timestamp with time zone,
    "created_by_user_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_team_squad_staff_frame_assignments_committee_role" CHECK (("role" = 'COMMITTEE'::"public"."team_role")),
    CONSTRAINT "ck_team_squad_staff_frame_assignments_ended_at_after_assigned_a" CHECK ((("assigned_at" IS NULL) OR ("ended_at" IS NULL) OR ("ended_at" >= "assigned_at"))),
    CONSTRAINT "ck_team_squad_staff_frame_assignments_frame_type" CHECK (("frame_type" = ANY (ARRAY['FIRST_FRAME'::"public"."default_frame_type", 'SECOND_FRAME'::"public"."default_frame_type"])))
);


ALTER TABLE "public"."team_squad_staff_frame_assignments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."team_squads" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "team_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "modality" "public"."sport_modality" NOT NULL,
    "age_category" "public"."team_squad_age_category" DEFAULT 'OPEN'::"public"."team_squad_age_category" NOT NULL,
    "gender_category" "public"."team_squad_gender_category" DEFAULT 'NOT_APPLICABLE'::"public"."team_squad_gender_category" NOT NULL,
    "status" "public"."team_squad_status" DEFAULT 'ACTIVE'::"public"."team_squad_status" NOT NULL,
    "display_order" integer DEFAULT 0 NOT NULL,
    "created_by_user_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_team_squads_display_order_non_negative" CHECK (("display_order" >= 0)),
    CONSTRAINT "ck_team_squads_name_not_blank" CHECK (("btrim"("name") <> ''::"text"))
);


ALTER TABLE "public"."team_squads" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."team_view_preferences" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "team_id" "uuid" NOT NULL,
    "selected_modality" "public"."sport_modality",
    "selected_squad_id" "uuid",
    "selected_gender" "public"."team_squad_gender_category",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."team_view_preferences" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."teams" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "slug" "text" NOT NULL,
    "crest_media_id" "uuid",
    "first_color" "text",
    "second_color" "text",
    "third_color" "text",
    "home_match_capability" "public"."home_match_capability" DEFAULT 'NOT_DEFINED_YET'::"public"."home_match_capability" NOT NULL,
    "region_state" "text",
    "region_city" "text",
    "region_zone" "text",
    "primary_venue_id" "uuid",
    "created_by_user_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "founded_year" smallint,
    "founded_month" smallint,
    "founded_day" smallint,
    "region_district" "text",
    "latitude" numeric(10,7),
    "longitude" numeric(10,7),
    "geocode_precision" "text",
    "geocoded_at" timestamp with time zone,
    CONSTRAINT "ck_teams_coordinates_pair" CHECK (((("latitude" IS NULL) AND ("longitude" IS NULL)) OR (("latitude" IS NOT NULL) AND ("longitude" IS NOT NULL)))),
    CONSTRAINT "ck_teams_first_color_not_blank_when_present" CHECK ((("first_color" IS NULL) OR ("btrim"("first_color") <> ''::"text"))),
    CONSTRAINT "ck_teams_founded_day_range" CHECK ((("founded_day" IS NULL) OR (("founded_day" >= 1) AND ("founded_day" <= 31)))),
    CONSTRAINT "ck_teams_founded_day_requires_month_and_year" CHECK ((("founded_day" IS NULL) OR (("founded_month" IS NOT NULL) AND ("founded_year" IS NOT NULL)))),
    CONSTRAINT "ck_teams_founded_month_range" CHECK ((("founded_month" IS NULL) OR (("founded_month" >= 1) AND ("founded_month" <= 12)))),
    CONSTRAINT "ck_teams_founded_month_requires_year" CHECK ((("founded_month" IS NULL) OR ("founded_year" IS NOT NULL))),
    CONSTRAINT "ck_teams_founded_year_range" CHECK ((("founded_year" IS NULL) OR (("founded_year" >= 1800) AND ("founded_year" <= 2100)))),
    CONSTRAINT "ck_teams_geocode_precision" CHECK ((("geocode_precision" IS NULL) OR ("geocode_precision" = ANY (ARRAY['CITY'::"text", 'DISTRICT'::"text", 'VENUE'::"text"])))),
    CONSTRAINT "ck_teams_latitude_range" CHECK ((("latitude" IS NULL) OR (("latitude" >= ('-90'::integer)::numeric) AND ("latitude" <= (90)::numeric)))),
    CONSTRAINT "ck_teams_longitude_range" CHECK ((("longitude" IS NULL) OR (("longitude" >= ('-180'::integer)::numeric) AND ("longitude" <= (180)::numeric)))),
    CONSTRAINT "ck_teams_name_not_blank" CHECK (("btrim"("name") <> ''::"text")),
    CONSTRAINT "ck_teams_region_district_not_blank_when_present" CHECK ((("region_district" IS NULL) OR ("btrim"("region_district") <> ''::"text"))),
    CONSTRAINT "ck_teams_second_color_not_blank_when_present" CHECK ((("second_color" IS NULL) OR ("btrim"("second_color") <> ''::"text"))),
    CONSTRAINT "ck_teams_slug_not_blank" CHECK (("btrim"("slug") <> ''::"text")),
    CONSTRAINT "ck_teams_third_color_not_blank_when_present" CHECK ((("third_color" IS NULL) OR ("btrim"("third_color") <> ''::"text")))
);


ALTER TABLE "public"."teams" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."user_preferences" (
    "user_id" "uuid" NOT NULL,
    "preferred_language_mode" "public"."language_mode" DEFAULT 'VARZEA'::"public"."language_mode" NOT NULL,
    "preferred_theme_id" "uuid",
    "profile_visibility" "public"."profile_visibility" DEFAULT 'PUBLIC'::"public"."profile_visibility" NOT NULL,
    "name_display_public" "public"."name_display" DEFAULT 'NAME'::"public"."name_display" NOT NULL,
    "name_display_followers" "public"."name_display" DEFAULT 'NAME'::"public"."name_display" NOT NULL,
    "name_display_team" "public"."name_display" DEFAULT 'NICKNAME'::"public"."name_display" NOT NULL,
    "region_prompt_dismissed_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "ui_surface_base_color" "text",
    "ui_surface_card_color" "text",
    "ui_text_primary_color" "text",
    "ui_text_muted_color" "text",
    "ui_accent_primary_color" "text",
    "ui_accent_on_primary_color" "text",
    "ui_border_default_color" "text",
    "theme_source_team_id" "uuid"
);


ALTER TABLE "public"."user_preferences" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."user_push_tokens" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "provider" "text" NOT NULL,
    "token" "text" NOT NULL,
    "platform" "text" NOT NULL,
    "device_id" "text",
    "app_version" "text",
    "enabled" boolean DEFAULT true NOT NULL,
    "last_seen_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "disabled_at" timestamp with time zone,
    "disabled_reason" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_user_push_tokens_app_version_not_blank_when_present" CHECK ((("app_version" IS NULL) OR ("btrim"("app_version") <> ''::"text"))),
    CONSTRAINT "ck_user_push_tokens_device_id_not_blank_when_present" CHECK ((("device_id" IS NULL) OR ("btrim"("device_id") <> ''::"text"))),
    CONSTRAINT "ck_user_push_tokens_disabled_consistency" CHECK (((("enabled" = true) AND ("disabled_at" IS NULL)) OR ("enabled" = false))),
    CONSTRAINT "ck_user_push_tokens_platform" CHECK (("platform" = ANY (ARRAY['IOS'::"text", 'ANDROID'::"text", 'WEB'::"text", 'UNKNOWN'::"text"]))),
    CONSTRAINT "ck_user_push_tokens_provider" CHECK (("provider" = 'EXPO'::"text")),
    CONSTRAINT "ck_user_push_tokens_token_not_blank" CHECK (("btrim"("token") <> ''::"text"))
);


ALTER TABLE "public"."user_push_tokens" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."user_team_roles" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "team_id" "uuid" NOT NULL,
    "role" "public"."team_role" NOT NULL,
    "granted_by_user_id" "uuid",
    "granted_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "revoked_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."user_team_roles" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."users" (
    "id" "uuid" NOT NULL,
    "person_id" "uuid" NOT NULL,
    "username" "text",
    "display_name" "text",
    "avatar_url" "text",
    "contact_phone" "text",
    "region_state" "text",
    "region_city" "text",
    "region_zone" "text",
    "terms_accepted_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "start_path_completed_at" timestamp with time zone,
    "last_start_path_choice" "public"."start_path_choice",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "deleted_at" timestamp with time zone,
    CONSTRAINT "ck_users_contact_phone_not_blank_when_present" CHECK ((("contact_phone" IS NULL) OR ("btrim"("contact_phone") <> ''::"text"))),
    CONSTRAINT "ck_users_display_name_not_blank_when_present" CHECK ((("display_name" IS NULL) OR ("btrim"("display_name") <> ''::"text"))),
    CONSTRAINT "ck_users_region_city_not_blank_when_present" CHECK ((("region_city" IS NULL) OR ("btrim"("region_city") <> ''::"text"))),
    CONSTRAINT "ck_users_region_state_not_blank_when_present" CHECK ((("region_state" IS NULL) OR ("btrim"("region_state") <> ''::"text"))),
    CONSTRAINT "ck_users_region_zone_not_blank_when_present" CHECK ((("region_zone" IS NULL) OR ("btrim"("region_zone") <> ''::"text"))),
    CONSTRAINT "ck_users_username_not_blank_when_present" CHECK ((("username" IS NULL) OR ("btrim"("username") <> ''::"text")))
);


ALTER TABLE "public"."users" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."venues" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "owner_team_id" "uuid",
    "created_by_user_id" "uuid",
    "region_state" "text",
    "region_city" "text",
    "region_zone" "text",
    "address_line" "text",
    "address_number" "text",
    "address_district" "text",
    "postal_code" "text",
    "latitude" numeric(10,7),
    "longitude" numeric(10,7),
    "external_place_provider" "text",
    "external_place_id" "text",
    "metadata" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ck_venues_name_not_blank" CHECK (("btrim"("name") <> ''::"text"))
);


ALTER TABLE "public"."venues" OWNER TO "postgres";


ALTER TABLE ONLY "public"."app_admins"
    ADD CONSTRAINT "app_admins_pkey" PRIMARY KEY ("user_id");



ALTER TABLE ONLY "public"."local_opponents"
    ADD CONSTRAINT "local_opponents_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."match_attendance_responses"
    ADD CONSTRAINT "match_attendance_responses_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."match_events"
    ADD CONSTRAINT "match_events_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."match_opponent_players"
    ADD CONSTRAINT "match_opponent_players_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."match_players"
    ADD CONSTRAINT "match_players_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."match_players_positions"
    ADD CONSTRAINT "match_players_positions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."match_staff"
    ADD CONSTRAINT "match_staff_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."matches"
    ADD CONSTRAINT "matches_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."media_assets"
    ADD CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."media_assets"
    ADD CONSTRAINT "media_assets_upload_token_key" UNIQUE ("upload_token");



ALTER TABLE ONLY "public"."modality_positions"
    ADD CONSTRAINT "modality_positions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."notification_push_outbox"
    ADD CONSTRAINT "notification_push_outbox_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."notifications"
    ADD CONSTRAINT "notifications_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."person_claim_merge_items"
    ADD CONSTRAINT "person_claim_merge_items_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."person_claim_merges"
    ADD CONSTRAINT "person_claim_merges_claim_request_id_key" UNIQUE ("claim_request_id");



ALTER TABLE ONLY "public"."person_claim_merges"
    ADD CONSTRAINT "person_claim_merges_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."person_claim_request_notifications"
    ADD CONSTRAINT "person_claim_request_notifications_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."person_claim_requests"
    ADD CONSTRAINT "person_claim_requests_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."person_social_connections"
    ADD CONSTRAINT "person_social_connections_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."persons"
    ADD CONSTRAINT "persons_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."player_modalities"
    ADD CONSTRAINT "player_modalities_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."player_positions"
    ADD CONSTRAINT "player_positions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."players"
    ADD CONSTRAINT "players_person_id_key" UNIQUE ("person_id");



ALTER TABLE ONLY "public"."players"
    ADD CONSTRAINT "players_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."scheduled_matches"
    ADD CONSTRAINT "scheduled_matches_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."social_connection_secrets"
    ADD CONSTRAINT "social_connection_secrets_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."social_connection_secrets"
    ADD CONSTRAINT "social_connection_secrets_secret_ref_key" UNIQUE ("secret_ref");



ALTER TABLE ONLY "public"."team_contact_squads"
    ADD CONSTRAINT "team_contact_squads_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."team_contacts"
    ADD CONSTRAINT "team_contacts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."team_join_requests"
    ADD CONSTRAINT "team_join_requests_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."team_members"
    ADD CONSTRAINT "team_members_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."team_modalities"
    ADD CONSTRAINT "team_modalities_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."team_player_frame_defaults"
    ADD CONSTRAINT "team_player_frame_defaults_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."team_players"
    ADD CONSTRAINT "team_players_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."team_presidency_election_votes"
    ADD CONSTRAINT "team_presidency_election_votes_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."team_presidency_elections"
    ADD CONSTRAINT "team_presidency_elections_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."team_settings"
    ADD CONSTRAINT "team_settings_pkey" PRIMARY KEY ("team_id");



ALTER TABLE ONLY "public"."team_social_connections"
    ADD CONSTRAINT "team_social_connections_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."team_squad_player_frame_assignments"
    ADD CONSTRAINT "team_squad_player_frame_assignments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."team_squad_player_frame_positions"
    ADD CONSTRAINT "team_squad_player_frame_positions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."team_squad_players"
    ADD CONSTRAINT "team_squad_players_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."team_squad_staff_assignments"
    ADD CONSTRAINT "team_squad_staff_assignments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."team_squad_staff_frame_assignments"
    ADD CONSTRAINT "team_squad_staff_frame_assignments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."team_squads"
    ADD CONSTRAINT "team_squads_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."team_view_preferences"
    ADD CONSTRAINT "team_view_preferences_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."teams"
    ADD CONSTRAINT "teams_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."teams"
    ADD CONSTRAINT "teams_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."modality_positions"
    ADD CONSTRAINT "uq_modality_positions_modality_code" UNIQUE ("modality", "code");



ALTER TABLE ONLY "public"."notification_push_outbox"
    ADD CONSTRAINT "uq_notification_push_outbox_notification_provider" UNIQUE ("notification_id", "provider");



ALTER TABLE ONLY "public"."person_claim_request_notifications"
    ADD CONSTRAINT "uq_person_claim_request_notifications_recipient" UNIQUE ("claim_request_id", "recipient_user_id");



ALTER TABLE ONLY "public"."person_social_connections"
    ADD CONSTRAINT "uq_person_social_connections_person_platform" UNIQUE ("person_id", "platform");



ALTER TABLE ONLY "public"."player_modalities"
    ADD CONSTRAINT "uq_player_modalities_player_modality" UNIQUE ("player_id", "modality");



ALTER TABLE ONLY "public"."player_positions"
    ADD CONSTRAINT "uq_player_positions_player_modality_position" UNIQUE ("player_id", "modality_position_id");



ALTER TABLE ONLY "public"."team_contact_squads"
    ADD CONSTRAINT "uq_team_contact_squads_contact_squad" UNIQUE ("team_contact_id", "team_squad_id");



ALTER TABLE ONLY "public"."team_modalities"
    ADD CONSTRAINT "uq_team_modalities_team_modality" UNIQUE ("team_id", "modality");



ALTER TABLE ONLY "public"."team_player_frame_defaults"
    ADD CONSTRAINT "uq_team_player_frame_defaults_team_player_modality" UNIQUE ("team_id", "player_id", "modality");



ALTER TABLE ONLY "public"."team_social_connections"
    ADD CONSTRAINT "uq_team_social_connections_team_platform" UNIQUE ("team_id", "platform");



ALTER TABLE ONLY "public"."team_squad_player_frame_positions"
    ADD CONSTRAINT "uq_team_squad_player_frame_positions_assignment_position" UNIQUE ("team_squad_player_frame_assignment_id", "modality_position_id");



ALTER TABLE ONLY "public"."team_view_preferences"
    ADD CONSTRAINT "uq_team_view_preferences_user_team" UNIQUE ("user_id", "team_id");



ALTER TABLE ONLY "public"."user_push_tokens"
    ADD CONSTRAINT "uq_user_push_tokens_provider_token" UNIQUE ("provider", "token");



ALTER TABLE ONLY "public"."user_preferences"
    ADD CONSTRAINT "user_preferences_pkey" PRIMARY KEY ("user_id");



ALTER TABLE ONLY "public"."user_push_tokens"
    ADD CONSTRAINT "user_push_tokens_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."user_team_roles"
    ADD CONSTRAINT "user_team_roles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."users"
    ADD CONSTRAINT "users_person_id_key" UNIQUE ("person_id");



ALTER TABLE ONLY "public"."users"
    ADD CONSTRAINT "users_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."users"
    ADD CONSTRAINT "users_username_key" UNIQUE ("username");



ALTER TABLE ONLY "public"."venues"
    ADD CONSTRAINT "venues_pkey" PRIMARY KEY ("id");



CREATE INDEX "idx_app_admins_active" ON "public"."app_admins" USING "btree" ("user_id") WHERE ("revoked_at" IS NULL);



CREATE INDEX "idx_local_opponents_crest_media_id" ON "public"."local_opponents" USING "btree" ("crest_media_id");



CREATE INDEX "idx_local_opponents_team_search" ON "public"."local_opponents" USING "btree" ("team_id", "search_name");



CREATE INDEX "idx_match_attendance_responses_response_status" ON "public"."match_attendance_responses" USING "btree" ("response_status");



CREATE INDEX "idx_match_attendance_responses_scheduled_match_status" ON "public"."match_attendance_responses" USING "btree" ("scheduled_match_id", "response_status");



CREATE INDEX "idx_match_attendance_responses_team_id_status" ON "public"."match_attendance_responses" USING "btree" ("team_id", "response_status");



CREATE INDEX "idx_match_attendance_responses_team_member_id" ON "public"."match_attendance_responses" USING "btree" ("team_member_id");



CREATE INDEX "idx_match_events_marking_failure_match_player_id" ON "public"."match_events" USING "btree" ("marking_failure_match_player_id");



CREATE INDEX "idx_match_events_match_event_type" ON "public"."match_events" USING "btree" ("match_id", "event_type");



CREATE INDEX "idx_match_events_match_participant_side" ON "public"."match_events" USING "btree" ("match_id", "participant_side");



CREATE INDEX "idx_match_events_match_time" ON "public"."match_events" USING "btree" ("match_id", "clock_second", "event_order");



CREATE INDEX "idx_match_events_metadata_source" ON "public"."match_events" USING "btree" ((("metadata" ->> 'source'::"text")));



CREATE INDEX "idx_match_events_primary_match_opponent_player_id" ON "public"."match_events" USING "btree" ("primary_match_opponent_player_id");



CREATE INDEX "idx_match_events_primary_match_player_id" ON "public"."match_events" USING "btree" ("primary_match_player_id");



CREATE INDEX "idx_match_events_secondary_match_opponent_player_id" ON "public"."match_events" USING "btree" ("secondary_match_opponent_player_id");



CREATE INDEX "idx_match_events_secondary_match_player_id" ON "public"."match_events" USING "btree" ("secondary_match_player_id");



CREATE INDEX "idx_match_opponent_players_local_opponent_id" ON "public"."match_opponent_players" USING "btree" ("local_opponent_id");



CREATE INDEX "idx_match_opponent_players_photo_media_asset_id" ON "public"."match_opponent_players" USING "btree" ("photo_media_asset_id");



CREATE INDEX "idx_match_opponent_players_shirt_number" ON "public"."match_opponent_players" USING "btree" ("match_id", "shirt_number");



CREATE INDEX "idx_match_players_match_id_is_starter" ON "public"."match_players" USING "btree" ("match_id", "is_starter");



CREATE INDEX "idx_match_players_match_id_team_id" ON "public"."match_players" USING "btree" ("match_id", "team_id");



CREATE INDEX "idx_match_players_player_id" ON "public"."match_players" USING "btree" ("player_id");



CREATE INDEX "idx_match_players_positions_modality_position_id" ON "public"."match_players_positions" USING "btree" ("modality_position_id");



CREATE INDEX "idx_match_players_team_id" ON "public"."match_players" USING "btree" ("team_id");



CREATE INDEX "idx_match_players_team_member_id" ON "public"."match_players" USING "btree" ("team_member_id");



CREATE INDEX "idx_match_staff_person_id" ON "public"."match_staff" USING "btree" ("person_id");



CREATE INDEX "idx_match_staff_staff_role" ON "public"."match_staff" USING "btree" ("staff_role");



CREATE INDEX "idx_match_staff_team_id" ON "public"."match_staff" USING "btree" ("team_id");



CREATE INDEX "idx_matches_analysis_status" ON "public"."matches" USING "btree" ("analysis_status");



CREATE INDEX "idx_matches_frame_type" ON "public"."matches" USING "btree" ("frame_type");



CREATE INDEX "idx_matches_local_opponent_id" ON "public"."matches" USING "btree" ("local_opponent_id");



CREATE INDEX "idx_matches_match_date" ON "public"."matches" USING "btree" ("match_date");



CREATE INDEX "idx_matches_opponent_team_id" ON "public"."matches" USING "btree" ("opponent_team_id");



CREATE INDEX "idx_matches_scheduled_match_id" ON "public"."matches" USING "btree" ("scheduled_match_id");



CREATE INDEX "idx_matches_team_id_modality" ON "public"."matches" USING "btree" ("team_id", "modality");



CREATE INDEX "idx_matches_team_id_status" ON "public"."matches" USING "btree" ("team_id", "status");



CREATE INDEX "idx_matches_venue_id" ON "public"."matches" USING "btree" ("venue_id");



CREATE INDEX "idx_media_assets_domain_purpose" ON "public"."media_assets" USING "btree" ("domain", "purpose");



CREATE INDEX "idx_media_assets_owner_user_id" ON "public"."media_assets" USING "btree" ("owner_user_id");



CREATE INDEX "idx_modality_positions_is_active" ON "public"."modality_positions" USING "btree" ("is_active");



CREATE INDEX "idx_modality_positions_modality_sort_order" ON "public"."modality_positions" USING "btree" ("modality", "sort_order");



CREATE INDEX "idx_notification_push_outbox_pending" ON "public"."notification_push_outbox" USING "btree" ("status", "next_attempt_at", "created_at") WHERE ("status" = ANY (ARRAY['PENDING'::"text", 'FAILED'::"text"]));



CREATE INDEX "idx_notification_push_outbox_recipient" ON "public"."notification_push_outbox" USING "btree" ("recipient_user_id", "created_at" DESC);



CREATE INDEX "idx_notifications_created_at" ON "public"."notifications" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_notifications_recipient_status_created_at" ON "public"."notifications" USING "btree" ("recipient_user_id", "status", "created_at" DESC);



CREATE INDEX "idx_notifications_type" ON "public"."notifications" USING "btree" ("type");



CREATE INDEX "idx_person_claim_merge_items_merge_id" ON "public"."person_claim_merge_items" USING "btree" ("merge_id");



CREATE INDEX "idx_person_claim_merge_items_table_record" ON "public"."person_claim_merge_items" USING "btree" ("table_name", "record_id");



CREATE INDEX "idx_person_claim_merges_approved_by_user_id" ON "public"."person_claim_merges" USING "btree" ("approved_by_user_id");



CREATE INDEX "idx_person_claim_merges_requested_by_user_id" ON "public"."person_claim_merges" USING "btree" ("requested_by_user_id");



CREATE INDEX "idx_person_claim_merges_reverted_by_user_id" ON "public"."person_claim_merges" USING "btree" ("reverted_by_user_id") WHERE ("reverted_by_user_id" IS NOT NULL);



CREATE INDEX "idx_person_claim_merges_source_person_id" ON "public"."person_claim_merges" USING "btree" ("source_person_id");



CREATE INDEX "idx_person_claim_merges_source_player_id" ON "public"."person_claim_merges" USING "btree" ("source_player_id") WHERE ("source_player_id" IS NOT NULL);



CREATE INDEX "idx_person_claim_merges_source_team_member_id" ON "public"."person_claim_merges" USING "btree" ("source_team_member_id");



CREATE INDEX "idx_person_claim_merges_status" ON "public"."person_claim_merges" USING "btree" ("status");



CREATE INDEX "idx_person_claim_merges_target_person_id" ON "public"."person_claim_merges" USING "btree" ("target_person_id");



CREATE INDEX "idx_person_claim_merges_target_player_id" ON "public"."person_claim_merges" USING "btree" ("target_player_id") WHERE ("target_player_id" IS NOT NULL);



CREATE INDEX "idx_person_claim_merges_target_team_member_id" ON "public"."person_claim_merges" USING "btree" ("target_team_member_id");



CREATE INDEX "idx_person_claim_merges_team_id" ON "public"."person_claim_merges" USING "btree" ("team_id");



CREATE INDEX "idx_person_claim_request_notifications_notification_id" ON "public"."person_claim_request_notifications" USING "btree" ("notification_id") WHERE ("notification_id" IS NOT NULL);



CREATE INDEX "idx_person_claim_request_notifications_recipient_user_id" ON "public"."person_claim_request_notifications" USING "btree" ("recipient_user_id");



CREATE INDEX "idx_person_claim_requests_cancelled_by_user_id" ON "public"."person_claim_requests" USING "btree" ("cancelled_by_user_id") WHERE ("cancelled_by_user_id" IS NOT NULL);



CREATE INDEX "idx_person_claim_requests_requester_person_id" ON "public"."person_claim_requests" USING "btree" ("requester_person_id");



CREATE INDEX "idx_person_claim_requests_requester_user_id" ON "public"."person_claim_requests" USING "btree" ("requester_user_id");



CREATE INDEX "idx_person_claim_requests_resolved_by_user_id" ON "public"."person_claim_requests" USING "btree" ("resolved_by_user_id") WHERE ("resolved_by_user_id" IS NOT NULL);



CREATE INDEX "idx_person_claim_requests_source_person_id" ON "public"."person_claim_requests" USING "btree" ("source_person_id");



CREATE INDEX "idx_person_claim_requests_source_player_id" ON "public"."person_claim_requests" USING "btree" ("source_player_id") WHERE ("source_player_id" IS NOT NULL);



CREATE INDEX "idx_person_claim_requests_source_team_member_id" ON "public"."person_claim_requests" USING "btree" ("source_team_member_id");



CREATE INDEX "idx_person_claim_requests_source_team_player_id" ON "public"."person_claim_requests" USING "btree" ("source_team_player_id") WHERE ("source_team_player_id" IS NOT NULL);



CREATE INDEX "idx_person_claim_requests_status" ON "public"."person_claim_requests" USING "btree" ("status");



CREATE INDEX "idx_person_claim_requests_team_id" ON "public"."person_claim_requests" USING "btree" ("team_id");



CREATE INDEX "idx_person_social_connections_access_token_ref" ON "public"."person_social_connections" USING "btree" ("access_token_ref");



CREATE INDEX "idx_person_social_connections_platform" ON "public"."person_social_connections" USING "btree" ("platform");



CREATE INDEX "idx_person_social_connections_refresh_token_ref" ON "public"."person_social_connections" USING "btree" ("refresh_token_ref");



CREATE INDEX "idx_person_social_connections_visible_order" ON "public"."person_social_connections" USING "btree" ("person_id", "is_visible", "display_order");



CREATE INDEX "idx_persons_avatar_media_id" ON "public"."persons" USING "btree" ("avatar_media_id") WHERE ("avatar_media_id" IS NOT NULL);



CREATE INDEX "idx_persons_full_name" ON "public"."persons" USING "btree" ("full_name");



CREATE INDEX "idx_persons_gender" ON "public"."persons" USING "btree" ("gender");



CREATE INDEX "idx_persons_merge_status" ON "public"."persons" USING "btree" ("merge_status");



CREATE INDEX "idx_persons_merged_into_person_id" ON "public"."persons" USING "btree" ("merged_into_person_id") WHERE ("merged_into_person_id" IS NOT NULL);



CREATE INDEX "idx_persons_nickname" ON "public"."persons" USING "btree" ("nickname");



CREATE INDEX "idx_persons_search_name" ON "public"."persons" USING "btree" ("search_name");



CREATE INDEX "idx_player_modalities_modality" ON "public"."player_modalities" USING "btree" ("modality");



CREATE INDEX "idx_player_positions_modality_position_id" ON "public"."player_positions" USING "btree" ("modality_position_id");



CREATE INDEX "idx_players_birth_date" ON "public"."players" USING "btree" ("birth_date");



CREATE INDEX "idx_players_merge_status" ON "public"."players" USING "btree" ("merge_status");



CREATE INDEX "idx_players_merged_into_player_id" ON "public"."players" USING "btree" ("merged_into_player_id") WHERE ("merged_into_player_id" IS NOT NULL);



CREATE INDEX "idx_players_profile_completeness_status" ON "public"."players" USING "btree" ("profile_completeness_status");



CREATE INDEX "idx_scheduled_matches_counterpart_id" ON "public"."scheduled_matches" USING "btree" ("counterpart_scheduled_match_id");



CREATE INDEX "idx_scheduled_matches_local_opponent_id" ON "public"."scheduled_matches" USING "btree" ("local_opponent_id");



CREATE INDEX "idx_scheduled_matches_opponent_team_id" ON "public"."scheduled_matches" USING "btree" ("opponent_team_id");



CREATE INDEX "idx_scheduled_matches_origin_type" ON "public"."scheduled_matches" USING "btree" ("origin_type");



CREATE INDEX "idx_scheduled_matches_schedule_group_id" ON "public"."scheduled_matches" USING "btree" ("schedule_group_id");



CREATE INDEX "idx_scheduled_matches_team_context" ON "public"."scheduled_matches" USING "btree" ("team_id", "modality", "age_category", "gender_category", "match_date");



CREATE INDEX "idx_scheduled_matches_team_id_match_date" ON "public"."scheduled_matches" USING "btree" ("team_id", "match_date");



CREATE INDEX "idx_scheduled_matches_team_id_status" ON "public"."scheduled_matches" USING "btree" ("team_id", "status");



CREATE INDEX "idx_scheduled_matches_team_visibility_at" ON "public"."scheduled_matches" USING "btree" ("team_id", "team_visibility_at");



CREATE INDEX "idx_scheduled_matches_venue_id" ON "public"."scheduled_matches" USING "btree" ("venue_id");



CREATE INDEX "idx_social_connection_secrets_created_by_user_id" ON "public"."social_connection_secrets" USING "btree" ("created_by_user_id");



CREATE INDEX "idx_social_connection_secrets_platform" ON "public"."social_connection_secrets" USING "btree" ("platform");



CREATE INDEX "idx_social_connection_secrets_revoked_at" ON "public"."social_connection_secrets" USING "btree" ("revoked_at");



CREATE INDEX "idx_social_connection_secrets_secret_kind" ON "public"."social_connection_secrets" USING "btree" ("secret_kind");



CREATE INDEX "idx_team_contact_squads_squad_id" ON "public"."team_contact_squads" USING "btree" ("team_squad_id");



CREATE INDEX "idx_team_contacts_person_id" ON "public"."team_contacts" USING "btree" ("person_id");



CREATE INDEX "idx_team_contacts_status" ON "public"."team_contacts" USING "btree" ("status");



CREATE INDEX "idx_team_contacts_team_id" ON "public"."team_contacts" USING "btree" ("team_id");



CREATE INDEX "idx_team_contacts_user_id" ON "public"."team_contacts" USING "btree" ("user_id");



CREATE INDEX "idx_team_join_requests_requested_at" ON "public"."team_join_requests" USING "btree" ("requested_at" DESC);



CREATE INDEX "idx_team_join_requests_requester_user_id" ON "public"."team_join_requests" USING "btree" ("requester_user_id");



CREATE INDEX "idx_team_join_requests_team_id" ON "public"."team_join_requests" USING "btree" ("team_id");



CREATE INDEX "idx_team_members_created_by_user_id" ON "public"."team_members" USING "btree" ("created_by_user_id");



CREATE INDEX "idx_team_members_membership_status" ON "public"."team_members" USING "btree" ("membership_status");



CREATE INDEX "idx_team_members_merge_status" ON "public"."team_members" USING "btree" ("merge_status");



CREATE INDEX "idx_team_members_merged_into_team_member_id" ON "public"."team_members" USING "btree" ("merged_into_team_member_id") WHERE ("merged_into_team_member_id" IS NOT NULL);



CREATE INDEX "idx_team_members_person_id" ON "public"."team_members" USING "btree" ("person_id");



CREATE INDEX "idx_team_members_team_id" ON "public"."team_members" USING "btree" ("team_id");



CREATE INDEX "idx_team_modalities_modality" ON "public"."team_modalities" USING "btree" ("modality");



CREATE INDEX "idx_team_player_frame_defaults_default_frame_type" ON "public"."team_player_frame_defaults" USING "btree" ("default_frame_type");



CREATE INDEX "idx_team_player_frame_defaults_player_id" ON "public"."team_player_frame_defaults" USING "btree" ("player_id");



CREATE INDEX "idx_team_player_frame_defaults_team_id_modality" ON "public"."team_player_frame_defaults" USING "btree" ("team_id", "modality");



CREATE INDEX "idx_team_players_joined_at" ON "public"."team_players" USING "btree" ("joined_at");



CREATE INDEX "idx_team_players_player_id" ON "public"."team_players" USING "btree" ("player_id");



CREATE INDEX "idx_team_players_status" ON "public"."team_players" USING "btree" ("status");



CREATE INDEX "idx_team_players_team_member_id" ON "public"."team_players" USING "btree" ("team_member_id");



CREATE INDEX "idx_team_presidency_election_votes_voter_team_member_id" ON "public"."team_presidency_election_votes" USING "btree" ("voter_team_member_id");



CREATE INDEX "idx_team_presidency_elections_candidate_team_member_id" ON "public"."team_presidency_elections" USING "btree" ("candidate_team_member_id");



CREATE INDEX "idx_team_presidency_elections_created_by_team_member_id" ON "public"."team_presidency_elections" USING "btree" ("created_by_team_member_id");



CREATE INDEX "idx_team_presidency_elections_status_expires_at" ON "public"."team_presidency_elections" USING "btree" ("status", "expires_at");



CREATE INDEX "idx_team_presidency_elections_team_id" ON "public"."team_presidency_elections" USING "btree" ("team_id");



CREATE INDEX "idx_team_social_connections_access_token_ref" ON "public"."team_social_connections" USING "btree" ("access_token_ref");



CREATE INDEX "idx_team_social_connections_platform" ON "public"."team_social_connections" USING "btree" ("platform");



CREATE INDEX "idx_team_social_connections_refresh_token_ref" ON "public"."team_social_connections" USING "btree" ("refresh_token_ref");



CREATE INDEX "idx_team_squad_player_frame_assignments_status" ON "public"."team_squad_player_frame_assignments" USING "btree" ("status");



CREATE INDEX "idx_team_squad_player_frame_assignments_team_player_id" ON "public"."team_squad_player_frame_assignments" USING "btree" ("team_player_id");



CREATE INDEX "idx_team_squad_player_frame_assignments_team_squad_id" ON "public"."team_squad_player_frame_assignments" USING "btree" ("team_squad_id");



CREATE INDEX "idx_team_squad_player_frame_positions_position_id" ON "public"."team_squad_player_frame_positions" USING "btree" ("modality_position_id");



CREATE INDEX "idx_team_squad_players_status" ON "public"."team_squad_players" USING "btree" ("status");



CREATE INDEX "idx_team_squad_players_team_player_id" ON "public"."team_squad_players" USING "btree" ("team_player_id");



CREATE INDEX "idx_team_squad_players_team_squad_id" ON "public"."team_squad_players" USING "btree" ("team_squad_id");



CREATE INDEX "idx_team_squad_staff_assignments_role" ON "public"."team_squad_staff_assignments" USING "btree" ("role");



CREATE INDEX "idx_team_squad_staff_assignments_status" ON "public"."team_squad_staff_assignments" USING "btree" ("status");



CREATE INDEX "idx_team_squad_staff_assignments_team_member_id" ON "public"."team_squad_staff_assignments" USING "btree" ("team_member_id");



CREATE INDEX "idx_team_squad_staff_assignments_team_squad_id" ON "public"."team_squad_staff_assignments" USING "btree" ("team_squad_id");



CREATE INDEX "idx_team_squad_staff_frame_assignments_frame_type" ON "public"."team_squad_staff_frame_assignments" USING "btree" ("frame_type");



CREATE INDEX "idx_team_squad_staff_frame_assignments_function" ON "public"."team_squad_staff_frame_assignments" USING "btree" ("staff_function");



CREATE INDEX "idx_team_squad_staff_frame_assignments_status" ON "public"."team_squad_staff_frame_assignments" USING "btree" ("status");



CREATE INDEX "idx_team_squad_staff_frame_assignments_team_member_id" ON "public"."team_squad_staff_frame_assignments" USING "btree" ("team_member_id");



CREATE INDEX "idx_team_squad_staff_frame_assignments_team_squad_id" ON "public"."team_squad_staff_frame_assignments" USING "btree" ("team_squad_id");



CREATE INDEX "idx_team_squads_status" ON "public"."team_squads" USING "btree" ("status");



CREATE INDEX "idx_team_squads_team_id_modality" ON "public"."team_squads" USING "btree" ("team_id", "modality");



CREATE INDEX "idx_team_view_preferences_selected_squad_id" ON "public"."team_view_preferences" USING "btree" ("selected_squad_id");



CREATE INDEX "idx_team_view_preferences_team_id" ON "public"."team_view_preferences" USING "btree" ("team_id");



CREATE INDEX "idx_teams_coordinates" ON "public"."teams" USING "btree" ("latitude", "longitude") WHERE (("latitude" IS NOT NULL) AND ("longitude" IS NOT NULL));



CREATE INDEX "idx_teams_created_by_user_id" ON "public"."teams" USING "btree" ("created_by_user_id");



CREATE INDEX "idx_teams_crest_media_id" ON "public"."teams" USING "btree" ("crest_media_id") WHERE ("crest_media_id" IS NOT NULL);



CREATE INDEX "idx_teams_name" ON "public"."teams" USING "btree" ("name");



CREATE INDEX "idx_teams_primary_venue_id" ON "public"."teams" USING "btree" ("primary_venue_id") WHERE ("primary_venue_id" IS NOT NULL);



CREATE INDEX "idx_teams_region" ON "public"."teams" USING "btree" ("region_state", "region_city", "region_zone");



CREATE INDEX "idx_teams_region_district" ON "public"."teams" USING "btree" ("region_state", "region_city", "region_district");



CREATE INDEX "idx_user_preferences_preferred_language_mode" ON "public"."user_preferences" USING "btree" ("preferred_language_mode");



CREATE INDEX "idx_user_preferences_profile_visibility" ON "public"."user_preferences" USING "btree" ("profile_visibility");



CREATE INDEX "idx_user_preferences_theme_source_team_id" ON "public"."user_preferences" USING "btree" ("theme_source_team_id") WHERE ("theme_source_team_id" IS NOT NULL);



CREATE INDEX "idx_user_push_tokens_last_seen_at" ON "public"."user_push_tokens" USING "btree" ("last_seen_at" DESC);



CREATE INDEX "idx_user_push_tokens_user_enabled" ON "public"."user_push_tokens" USING "btree" ("user_id", "enabled");



CREATE INDEX "idx_user_team_roles_role" ON "public"."user_team_roles" USING "btree" ("role");



CREATE INDEX "idx_user_team_roles_team_id" ON "public"."user_team_roles" USING "btree" ("team_id");



CREATE INDEX "idx_user_team_roles_user_id" ON "public"."user_team_roles" USING "btree" ("user_id");



CREATE INDEX "idx_users_contact_phone_digits" ON "public"."users" USING "btree" ("public"."normalize_login_phone_digits"("contact_phone")) WHERE ("contact_phone" IS NOT NULL);



CREATE INDEX "idx_users_deleted_at" ON "public"."users" USING "btree" ("deleted_at");



CREATE INDEX "idx_users_start_path_choice" ON "public"."users" USING "btree" ("last_start_path_choice");



CREATE INDEX "idx_venues_external_place" ON "public"."venues" USING "btree" ("external_place_provider", "external_place_id");



CREATE INDEX "idx_venues_owner_team_id" ON "public"."venues" USING "btree" ("owner_team_id");



CREATE INDEX "idx_venues_region" ON "public"."venues" USING "btree" ("region_state", "region_city", "region_zone");



CREATE UNIQUE INDEX "uq_local_opponents_team_search_active" ON "public"."local_opponents" USING "btree" ("team_id", "search_name") WHERE ("archived_at" IS NULL);



CREATE UNIQUE INDEX "uq_match_attendance_responses_scheduled_match_team_member" ON "public"."match_attendance_responses" USING "btree" ("scheduled_match_id", "team_member_id");



CREATE UNIQUE INDEX "uq_match_opponent_players_match_shirt_number_active" ON "public"."match_opponent_players" USING "btree" ("match_id", "shirt_number") WHERE ("removed_at" IS NULL);



CREATE UNIQUE INDEX "uq_match_players_match_team_player_active" ON "public"."match_players" USING "btree" ("match_id", "team_id", "player_id") WHERE ("removed_at" IS NULL);



CREATE UNIQUE INDEX "uq_match_players_match_team_shirt_number_active" ON "public"."match_players" USING "btree" ("match_id", "team_id", "shirt_number") WHERE ("removed_at" IS NULL);



CREATE UNIQUE INDEX "uq_match_players_positions_match_player_modality_position" ON "public"."match_players_positions" USING "btree" ("match_player_id", "modality_position_id");



CREATE UNIQUE INDEX "uq_match_staff_match_team_role" ON "public"."match_staff" USING "btree" ("match_id", "team_id", "staff_role");



CREATE UNIQUE INDEX "uq_matches_scheduled_match_frame" ON "public"."matches" USING "btree" ("scheduled_match_id", "frame_type") WHERE ("scheduled_match_id" IS NOT NULL);



CREATE UNIQUE INDEX "uq_person_claim_requests_pending_source" ON "public"."person_claim_requests" USING "btree" ("team_id", "requester_user_id", "source_person_id", COALESCE("source_player_id", '00000000-0000-0000-0000-000000000000'::"uuid")) WHERE ("status" = 'PENDING'::"public"."person_claim_request_status");



CREATE UNIQUE INDEX "uq_scheduled_matches_counterpart_id" ON "public"."scheduled_matches" USING "btree" ("counterpart_scheduled_match_id") WHERE ("counterpart_scheduled_match_id" IS NOT NULL);



CREATE UNIQUE INDEX "uq_team_members_active_team_person" ON "public"."team_members" USING "btree" ("team_id", "person_id") WHERE ("membership_status" = 'ACTIVE'::"public"."team_membership_status");



CREATE UNIQUE INDEX "uq_team_players_active_team_member" ON "public"."team_players" USING "btree" ("team_member_id") WHERE ("status" = 'ACTIVE'::"public"."team_player_status");



CREATE UNIQUE INDEX "uq_team_presidency_election_votes_election_voter" ON "public"."team_presidency_election_votes" USING "btree" ("election_id", "voter_team_member_id");



CREATE UNIQUE INDEX "uq_team_presidency_elections_one_pending_per_team" ON "public"."team_presidency_elections" USING "btree" ("team_id") WHERE ("status" = 'PENDING'::"public"."team_presidency_election_status");



CREATE UNIQUE INDEX "uq_team_squad_player_frame_assignments_active_context" ON "public"."team_squad_player_frame_assignments" USING "btree" ("team_squad_id", "team_player_id", "frame_type") WHERE ("status" = 'ACTIVE'::"public"."team_squad_player_status");



CREATE UNIQUE INDEX "uq_team_squad_player_frame_assignments_active_jersey" ON "public"."team_squad_player_frame_assignments" USING "btree" ("team_squad_id", "frame_type", "default_jersey_number") WHERE (("status" = 'ACTIVE'::"public"."team_squad_player_status") AND ("default_jersey_number" IS NOT NULL));



CREATE UNIQUE INDEX "uq_team_squad_players_active_squad_player" ON "public"."team_squad_players" USING "btree" ("team_squad_id", "team_player_id") WHERE ("status" = 'ACTIVE'::"public"."team_squad_player_status");



CREATE UNIQUE INDEX "uq_team_squad_staff_assignments_active_squad_member_role" ON "public"."team_squad_staff_assignments" USING "btree" ("team_squad_id", "team_member_id", "role") WHERE ("status" = 'ACTIVE'::"public"."team_squad_staff_assignment_status");



CREATE UNIQUE INDEX "uq_team_squad_staff_frame_assignments_active_context" ON "public"."team_squad_staff_frame_assignments" USING "btree" ("team_squad_id", "team_member_id", "role", "staff_function", "frame_type") WHERE ("status" = 'ACTIVE'::"public"."team_squad_staff_assignment_status");



CREATE UNIQUE INDEX "uq_team_squads_active_context" ON "public"."team_squads" USING "btree" ("team_id", "modality", "age_category", "gender_category") WHERE ("status" = 'ACTIVE'::"public"."team_squad_status");



CREATE UNIQUE INDEX "uq_user_team_roles_active_role" ON "public"."user_team_roles" USING "btree" ("user_id", "team_id", "role") WHERE ("revoked_at" IS NULL);



CREATE OR REPLACE TRIGGER "trg_local_opponents_touch_updated_at" BEFORE UPDATE ON "public"."local_opponents" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_match_attendance_responses_touch_updated_at" BEFORE UPDATE ON "public"."match_attendance_responses" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_match_events_touch_updated_at" BEFORE UPDATE ON "public"."match_events" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_match_opponent_players_touch_updated_at" BEFORE UPDATE ON "public"."match_opponent_players" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_match_players_touch_updated_at" BEFORE UPDATE ON "public"."match_players" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_match_staff_touch_updated_at" BEFORE UPDATE ON "public"."match_staff" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_matches_touch_updated_at" BEFORE UPDATE ON "public"."matches" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_media_assets_touch_updated_at" BEFORE UPDATE ON "public"."media_assets" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_modality_positions_touch_updated_at" BEFORE UPDATE ON "public"."modality_positions" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_notification_push_outbox_touch_updated_at" BEFORE UPDATE ON "public"."notification_push_outbox" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_notifications_touch_updated_at" BEFORE UPDATE ON "public"."notifications" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_person_claim_merges_apply_match_history" AFTER INSERT ON "public"."person_claim_merges" FOR EACH ROW EXECUTE FUNCTION "public"."apply_person_claim_match_history_merge_from_row"();



CREATE OR REPLACE TRIGGER "trg_person_claim_requests_touch_updated_at" BEFORE UPDATE ON "public"."person_claim_requests" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_person_social_connections_touch_updated_at" BEFORE UPDATE ON "public"."person_social_connections" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_persons_cleanup_replaced_avatar_media" AFTER UPDATE OF "avatar_media_id" ON "public"."persons" FOR EACH ROW WHEN (("old"."avatar_media_id" IS DISTINCT FROM "new"."avatar_media_id")) EXECUTE FUNCTION "public"."cleanup_replaced_person_avatar_media_assets"();



CREATE OR REPLACE TRIGGER "trg_persons_delete_dependent_media_assets" AFTER DELETE ON "public"."persons" FOR EACH ROW EXECUTE FUNCTION "public"."delete_person_dependent_media_assets"();



CREATE OR REPLACE TRIGGER "trg_persons_touch_updated_at" BEFORE UPDATE ON "public"."persons" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_player_modalities_recalculate_profile_completeness" AFTER INSERT OR DELETE OR UPDATE ON "public"."player_modalities" FOR EACH ROW EXECUTE FUNCTION "public"."trg_recalculate_player_profile_completeness"();



CREATE OR REPLACE TRIGGER "trg_player_positions_recalculate_profile_completeness" AFTER INSERT OR DELETE OR UPDATE ON "public"."player_positions" FOR EACH ROW EXECUTE FUNCTION "public"."trg_recalculate_player_profile_completeness"();



CREATE OR REPLACE TRIGGER "trg_players_recalculate_profile_completeness" AFTER UPDATE OF "dominant_foot", "birth_date", "height_cm", "weight_kg" ON "public"."players" FOR EACH ROW EXECUTE FUNCTION "public"."trg_recalculate_player_profile_completeness_from_players"();



CREATE OR REPLACE TRIGGER "trg_players_touch_updated_at" BEFORE UPDATE ON "public"."players" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_scheduled_matches_touch_updated_at" BEFORE UPDATE ON "public"."scheduled_matches" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_social_connection_secrets_touch_updated_at" BEFORE UPDATE ON "public"."social_connection_secrets" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_team_contact_squads_same_team" BEFORE INSERT OR UPDATE OF "team_contact_id", "team_squad_id" ON "public"."team_contact_squads" FOR EACH ROW EXECUTE FUNCTION "public"."ensure_team_contact_squad_same_team"();



CREATE OR REPLACE TRIGGER "trg_team_contacts_touch_updated_at" BEFORE UPDATE ON "public"."team_contacts" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_team_join_requests_touch_updated_at" BEFORE UPDATE ON "public"."team_join_requests" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_team_members_touch_updated_at" BEFORE UPDATE ON "public"."team_members" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_team_modalities_touch_updated_at" BEFORE UPDATE ON "public"."team_modalities" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_team_player_frame_defaults_sync_assignments" AFTER INSERT OR UPDATE OF "default_frame_type" ON "public"."team_player_frame_defaults" FOR EACH ROW EXECUTE FUNCTION "public"."sync_team_player_frame_default_to_assignments"();



CREATE OR REPLACE TRIGGER "trg_team_player_frame_defaults_touch_updated_at" BEFORE UPDATE ON "public"."team_player_frame_defaults" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_team_players_touch_updated_at" BEFORE UPDATE ON "public"."team_players" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_team_players_validate_person" BEFORE INSERT OR UPDATE ON "public"."team_players" FOR EACH ROW EXECUTE FUNCTION "public"."ensure_team_player_person_consistency"();



CREATE OR REPLACE TRIGGER "trg_team_presidency_election_votes_touch_updated_at" BEFORE UPDATE ON "public"."team_presidency_election_votes" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_team_presidency_election_votes_valid" BEFORE INSERT OR UPDATE OF "election_id", "voter_team_member_id", "vote" ON "public"."team_presidency_election_votes" FOR EACH ROW EXECUTE FUNCTION "public"."ensure_team_presidency_election_vote_valid"();



CREATE OR REPLACE TRIGGER "trg_team_presidency_elections_touch_updated_at" BEFORE UPDATE ON "public"."team_presidency_elections" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_team_presidency_elections_valid" BEFORE INSERT OR UPDATE OF "team_id", "candidate_team_member_id", "created_by_team_member_id" ON "public"."team_presidency_elections" FOR EACH ROW EXECUTE FUNCTION "public"."ensure_team_presidency_election_valid"();



CREATE OR REPLACE TRIGGER "trg_team_settings_touch_updated_at" BEFORE UPDATE ON "public"."team_settings" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_team_social_connections_touch_updated_at" BEFORE UPDATE ON "public"."team_social_connections" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_team_squad_player_frame_assignments_same_team" BEFORE INSERT OR UPDATE OF "team_squad_id", "team_player_id" ON "public"."team_squad_player_frame_assignments" FOR EACH ROW EXECUTE FUNCTION "public"."ensure_team_squad_player_frame_assignment_same_team"();



CREATE OR REPLACE TRIGGER "trg_team_squad_player_frame_assignments_touch_updated_at" BEFORE UPDATE ON "public"."team_squad_player_frame_assignments" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_team_squad_player_frame_positions_same_modality" BEFORE INSERT OR UPDATE OF "team_squad_player_frame_assignment_id", "modality_position_id" ON "public"."team_squad_player_frame_positions" FOR EACH ROW EXECUTE FUNCTION "public"."ensure_team_squad_player_frame_position_modality"();



CREATE OR REPLACE TRIGGER "trg_team_squad_players_same_team" BEFORE INSERT OR UPDATE ON "public"."team_squad_players" FOR EACH ROW EXECUTE FUNCTION "public"."ensure_team_squad_player_same_team"();



CREATE OR REPLACE TRIGGER "trg_team_squad_players_touch_updated_at" BEFORE UPDATE ON "public"."team_squad_players" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_team_squad_staff_assignments_same_team" BEFORE INSERT OR UPDATE ON "public"."team_squad_staff_assignments" FOR EACH ROW EXECUTE FUNCTION "public"."ensure_team_squad_staff_assignment_same_team"();



CREATE OR REPLACE TRIGGER "trg_team_squad_staff_assignments_touch_updated_at" BEFORE UPDATE ON "public"."team_squad_staff_assignments" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_team_squad_staff_frame_assignments_same_team" BEFORE INSERT OR UPDATE OF "team_squad_id", "team_member_id" ON "public"."team_squad_staff_frame_assignments" FOR EACH ROW EXECUTE FUNCTION "public"."ensure_team_squad_staff_frame_assignment_same_team"();



CREATE OR REPLACE TRIGGER "trg_team_squad_staff_frame_assignments_touch_updated_at" BEFORE UPDATE ON "public"."team_squad_staff_frame_assignments" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_team_squads_sync_presidents_to_staff_assignments" AFTER INSERT OR UPDATE OF "team_id", "status" ON "public"."team_squads" FOR EACH ROW EXECUTE FUNCTION "public"."sync_team_presidents_to_active_squads_from_squad"();



CREATE OR REPLACE TRIGGER "trg_team_squads_touch_updated_at" BEFORE UPDATE ON "public"."team_squads" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_team_view_preferences_touch_updated_at" BEFORE UPDATE ON "public"."team_view_preferences" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_teams_delete_dependent_media_assets" AFTER DELETE ON "public"."teams" FOR EACH ROW EXECUTE FUNCTION "public"."delete_team_dependent_media_assets"();



CREATE OR REPLACE TRIGGER "trg_teams_touch_updated_at" BEFORE UPDATE ON "public"."teams" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_user_preferences_touch_updated_at" BEFORE UPDATE ON "public"."user_preferences" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_user_push_tokens_touch_updated_at" BEFORE UPDATE ON "public"."user_push_tokens" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_user_team_roles_prevent_invalid_conflicts" BEFORE INSERT OR UPDATE OF "role", "revoked_at" ON "public"."user_team_roles" FOR EACH ROW EXECUTE FUNCTION "public"."prevent_invalid_active_role_conflicts"();



CREATE OR REPLACE TRIGGER "trg_user_team_roles_sync_presidents_to_staff_assignments" AFTER INSERT OR UPDATE OF "user_id", "team_id", "role", "revoked_at" ON "public"."user_team_roles" FOR EACH ROW EXECUTE FUNCTION "public"."sync_team_presidents_to_active_squads_from_role"();



CREATE OR REPLACE TRIGGER "trg_user_team_roles_touch_updated_at" BEFORE UPDATE ON "public"."user_team_roles" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_users_guard_identity_columns" BEFORE UPDATE ON "public"."users" FOR EACH ROW EXECUTE FUNCTION "public"."guard_users_identity_columns"();



CREATE OR REPLACE TRIGGER "trg_users_touch_updated_at" BEFORE UPDATE ON "public"."users" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "trg_venues_touch_updated_at" BEFORE UPDATE ON "public"."venues" FOR EACH ROW EXECUTE FUNCTION "public"."touch_updated_at"();



ALTER TABLE ONLY "public"."app_admins"
    ADD CONSTRAINT "app_admins_granted_by_user_id_fkey" FOREIGN KEY ("granted_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."app_admins"
    ADD CONSTRAINT "app_admins_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."person_social_connections"
    ADD CONSTRAINT "fk_person_social_connections_access_token_ref" FOREIGN KEY ("access_token_ref") REFERENCES "public"."social_connection_secrets"("secret_ref") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."person_social_connections"
    ADD CONSTRAINT "fk_person_social_connections_refresh_token_ref" FOREIGN KEY ("refresh_token_ref") REFERENCES "public"."social_connection_secrets"("secret_ref") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."persons"
    ADD CONSTRAINT "fk_persons_avatar_media" FOREIGN KEY ("avatar_media_id") REFERENCES "public"."media_assets"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."team_social_connections"
    ADD CONSTRAINT "fk_team_social_connections_access_token_ref" FOREIGN KEY ("access_token_ref") REFERENCES "public"."social_connection_secrets"("secret_ref") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."team_social_connections"
    ADD CONSTRAINT "fk_team_social_connections_refresh_token_ref" FOREIGN KEY ("refresh_token_ref") REFERENCES "public"."social_connection_secrets"("secret_ref") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."venues"
    ADD CONSTRAINT "fk_venues_owner_team" FOREIGN KEY ("owner_team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."local_opponents"
    ADD CONSTRAINT "local_opponents_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."local_opponents"
    ADD CONSTRAINT "local_opponents_crest_media_id_fkey" FOREIGN KEY ("crest_media_id") REFERENCES "public"."media_assets"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."local_opponents"
    ADD CONSTRAINT "local_opponents_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."match_attendance_responses"
    ADD CONSTRAINT "match_attendance_responses_confirmed_no_show_by_user_id_fkey" FOREIGN KEY ("confirmed_no_show_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."match_attendance_responses"
    ADD CONSTRAINT "match_attendance_responses_responded_by_user_id_fkey" FOREIGN KEY ("responded_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."match_attendance_responses"
    ADD CONSTRAINT "match_attendance_responses_scheduled_match_id_fkey" FOREIGN KEY ("scheduled_match_id") REFERENCES "public"."scheduled_matches"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."match_attendance_responses"
    ADD CONSTRAINT "match_attendance_responses_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."match_attendance_responses"
    ADD CONSTRAINT "match_attendance_responses_team_member_id_fkey" FOREIGN KEY ("team_member_id") REFERENCES "public"."team_members"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."match_events"
    ADD CONSTRAINT "match_events_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."match_events"
    ADD CONSTRAINT "match_events_marking_failure_match_player_id_fkey" FOREIGN KEY ("marking_failure_match_player_id") REFERENCES "public"."match_players"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."match_events"
    ADD CONSTRAINT "match_events_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."match_events"
    ADD CONSTRAINT "match_events_primary_match_opponent_player_id_fkey" FOREIGN KEY ("primary_match_opponent_player_id") REFERENCES "public"."match_opponent_players"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."match_events"
    ADD CONSTRAINT "match_events_primary_match_player_id_fkey" FOREIGN KEY ("primary_match_player_id") REFERENCES "public"."match_players"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."match_events"
    ADD CONSTRAINT "match_events_secondary_match_opponent_player_id_fkey" FOREIGN KEY ("secondary_match_opponent_player_id") REFERENCES "public"."match_opponent_players"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."match_events"
    ADD CONSTRAINT "match_events_secondary_match_player_id_fkey" FOREIGN KEY ("secondary_match_player_id") REFERENCES "public"."match_players"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."match_opponent_players"
    ADD CONSTRAINT "match_opponent_players_local_opponent_id_fkey" FOREIGN KEY ("local_opponent_id") REFERENCES "public"."local_opponents"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."match_opponent_players"
    ADD CONSTRAINT "match_opponent_players_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."match_opponent_players"
    ADD CONSTRAINT "match_opponent_players_photo_media_asset_id_fkey" FOREIGN KEY ("photo_media_asset_id") REFERENCES "public"."media_assets"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."match_opponent_players"
    ADD CONSTRAINT "match_opponent_players_removed_by_user_id_fkey" FOREIGN KEY ("removed_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."match_players"
    ADD CONSTRAINT "match_players_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."match_players"
    ADD CONSTRAINT "match_players_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."match_players_positions"
    ADD CONSTRAINT "match_players_positions_match_player_id_fkey" FOREIGN KEY ("match_player_id") REFERENCES "public"."match_players"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."match_players_positions"
    ADD CONSTRAINT "match_players_positions_modality_position_id_fkey" FOREIGN KEY ("modality_position_id") REFERENCES "public"."modality_positions"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."match_players"
    ADD CONSTRAINT "match_players_removed_by_user_id_fkey" FOREIGN KEY ("removed_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."match_players"
    ADD CONSTRAINT "match_players_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."match_players"
    ADD CONSTRAINT "match_players_team_member_id_fkey" FOREIGN KEY ("team_member_id") REFERENCES "public"."team_members"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."match_staff"
    ADD CONSTRAINT "match_staff_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."match_staff"
    ADD CONSTRAINT "match_staff_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."match_staff"
    ADD CONSTRAINT "match_staff_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "public"."persons"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."match_staff"
    ADD CONSTRAINT "match_staff_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."matches"
    ADD CONSTRAINT "matches_cancelled_by_user_id_fkey" FOREIGN KEY ("cancelled_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."matches"
    ADD CONSTRAINT "matches_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."matches"
    ADD CONSTRAINT "matches_local_opponent_id_fkey" FOREIGN KEY ("local_opponent_id") REFERENCES "public"."local_opponents"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."matches"
    ADD CONSTRAINT "matches_opponent_team_id_fkey" FOREIGN KEY ("opponent_team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."matches"
    ADD CONSTRAINT "matches_scheduled_match_id_fkey" FOREIGN KEY ("scheduled_match_id") REFERENCES "public"."scheduled_matches"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."matches"
    ADD CONSTRAINT "matches_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."matches"
    ADD CONSTRAINT "matches_venue_id_fkey" FOREIGN KEY ("venue_id") REFERENCES "public"."venues"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."media_assets"
    ADD CONSTRAINT "media_assets_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."notification_push_outbox"
    ADD CONSTRAINT "notification_push_outbox_notification_id_fkey" FOREIGN KEY ("notification_id") REFERENCES "public"."notifications"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."notification_push_outbox"
    ADD CONSTRAINT "notification_push_outbox_recipient_user_id_fkey" FOREIGN KEY ("recipient_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."notifications"
    ADD CONSTRAINT "notifications_recipient_user_id_fkey" FOREIGN KEY ("recipient_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."person_claim_merge_items"
    ADD CONSTRAINT "person_claim_merge_items_merge_id_fkey" FOREIGN KEY ("merge_id") REFERENCES "public"."person_claim_merges"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."person_claim_merges"
    ADD CONSTRAINT "person_claim_merges_approved_by_user_id_fkey" FOREIGN KEY ("approved_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."person_claim_merges"
    ADD CONSTRAINT "person_claim_merges_claim_request_id_fkey" FOREIGN KEY ("claim_request_id") REFERENCES "public"."person_claim_requests"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."person_claim_merges"
    ADD CONSTRAINT "person_claim_merges_requested_by_user_id_fkey" FOREIGN KEY ("requested_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."person_claim_merges"
    ADD CONSTRAINT "person_claim_merges_reverted_by_user_id_fkey" FOREIGN KEY ("reverted_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."person_claim_merges"
    ADD CONSTRAINT "person_claim_merges_source_person_id_fkey" FOREIGN KEY ("source_person_id") REFERENCES "public"."persons"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."person_claim_merges"
    ADD CONSTRAINT "person_claim_merges_source_player_id_fkey" FOREIGN KEY ("source_player_id") REFERENCES "public"."players"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."person_claim_merges"
    ADD CONSTRAINT "person_claim_merges_source_team_member_id_fkey" FOREIGN KEY ("source_team_member_id") REFERENCES "public"."team_members"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."person_claim_merges"
    ADD CONSTRAINT "person_claim_merges_target_person_id_fkey" FOREIGN KEY ("target_person_id") REFERENCES "public"."persons"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."person_claim_merges"
    ADD CONSTRAINT "person_claim_merges_target_player_id_fkey" FOREIGN KEY ("target_player_id") REFERENCES "public"."players"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."person_claim_merges"
    ADD CONSTRAINT "person_claim_merges_target_team_member_id_fkey" FOREIGN KEY ("target_team_member_id") REFERENCES "public"."team_members"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."person_claim_merges"
    ADD CONSTRAINT "person_claim_merges_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."person_claim_request_notifications"
    ADD CONSTRAINT "person_claim_request_notifications_claim_request_id_fkey" FOREIGN KEY ("claim_request_id") REFERENCES "public"."person_claim_requests"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."person_claim_request_notifications"
    ADD CONSTRAINT "person_claim_request_notifications_notification_id_fkey" FOREIGN KEY ("notification_id") REFERENCES "public"."notifications"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."person_claim_request_notifications"
    ADD CONSTRAINT "person_claim_request_notifications_recipient_user_id_fkey" FOREIGN KEY ("recipient_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."person_claim_requests"
    ADD CONSTRAINT "person_claim_requests_cancelled_by_user_id_fkey" FOREIGN KEY ("cancelled_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."person_claim_requests"
    ADD CONSTRAINT "person_claim_requests_requester_person_id_fkey" FOREIGN KEY ("requester_person_id") REFERENCES "public"."persons"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."person_claim_requests"
    ADD CONSTRAINT "person_claim_requests_requester_user_id_fkey" FOREIGN KEY ("requester_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."person_claim_requests"
    ADD CONSTRAINT "person_claim_requests_resolved_by_user_id_fkey" FOREIGN KEY ("resolved_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."person_claim_requests"
    ADD CONSTRAINT "person_claim_requests_source_person_id_fkey" FOREIGN KEY ("source_person_id") REFERENCES "public"."persons"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."person_claim_requests"
    ADD CONSTRAINT "person_claim_requests_source_player_id_fkey" FOREIGN KEY ("source_player_id") REFERENCES "public"."players"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."person_claim_requests"
    ADD CONSTRAINT "person_claim_requests_source_team_member_id_fkey" FOREIGN KEY ("source_team_member_id") REFERENCES "public"."team_members"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."person_claim_requests"
    ADD CONSTRAINT "person_claim_requests_source_team_player_id_fkey" FOREIGN KEY ("source_team_player_id") REFERENCES "public"."team_players"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."person_claim_requests"
    ADD CONSTRAINT "person_claim_requests_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."person_social_connections"
    ADD CONSTRAINT "person_social_connections_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."person_social_connections"
    ADD CONSTRAINT "person_social_connections_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "public"."persons"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."persons"
    ADD CONSTRAINT "persons_merged_into_person_id_fkey" FOREIGN KEY ("merged_into_person_id") REFERENCES "public"."persons"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."player_modalities"
    ADD CONSTRAINT "player_modalities_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."player_positions"
    ADD CONSTRAINT "player_positions_modality_position_id_fkey" FOREIGN KEY ("modality_position_id") REFERENCES "public"."modality_positions"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."player_positions"
    ADD CONSTRAINT "player_positions_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."players"
    ADD CONSTRAINT "players_merged_into_player_id_fkey" FOREIGN KEY ("merged_into_player_id") REFERENCES "public"."players"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."players"
    ADD CONSTRAINT "players_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "public"."persons"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."scheduled_matches"
    ADD CONSTRAINT "scheduled_matches_cancelled_by_user_id_fkey" FOREIGN KEY ("cancelled_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."scheduled_matches"
    ADD CONSTRAINT "scheduled_matches_confirmed_by_user_id_fkey" FOREIGN KEY ("confirmed_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."scheduled_matches"
    ADD CONSTRAINT "scheduled_matches_counterpart_scheduled_match_id_fkey" FOREIGN KEY ("counterpart_scheduled_match_id") REFERENCES "public"."scheduled_matches"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."scheduled_matches"
    ADD CONSTRAINT "scheduled_matches_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."scheduled_matches"
    ADD CONSTRAINT "scheduled_matches_local_opponent_id_fkey" FOREIGN KEY ("local_opponent_id") REFERENCES "public"."local_opponents"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."scheduled_matches"
    ADD CONSTRAINT "scheduled_matches_opponent_team_id_fkey" FOREIGN KEY ("opponent_team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."scheduled_matches"
    ADD CONSTRAINT "scheduled_matches_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."scheduled_matches"
    ADD CONSTRAINT "scheduled_matches_venue_id_fkey" FOREIGN KEY ("venue_id") REFERENCES "public"."venues"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."social_connection_secrets"
    ADD CONSTRAINT "social_connection_secrets_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."team_contact_squads"
    ADD CONSTRAINT "team_contact_squads_team_contact_id_fkey" FOREIGN KEY ("team_contact_id") REFERENCES "public"."team_contacts"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_contact_squads"
    ADD CONSTRAINT "team_contact_squads_team_squad_id_fkey" FOREIGN KEY ("team_squad_id") REFERENCES "public"."team_squads"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_contacts"
    ADD CONSTRAINT "team_contacts_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."team_contacts"
    ADD CONSTRAINT "team_contacts_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "public"."persons"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."team_contacts"
    ADD CONSTRAINT "team_contacts_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_contacts"
    ADD CONSTRAINT "team_contacts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."team_join_requests"
    ADD CONSTRAINT "team_join_requests_requester_user_id_fkey" FOREIGN KEY ("requester_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."team_join_requests"
    ADD CONSTRAINT "team_join_requests_responded_by_user_id_fkey" FOREIGN KEY ("responded_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."team_join_requests"
    ADD CONSTRAINT "team_join_requests_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_members"
    ADD CONSTRAINT "team_members_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."team_members"
    ADD CONSTRAINT "team_members_merged_into_team_member_id_fkey" FOREIGN KEY ("merged_into_team_member_id") REFERENCES "public"."team_members"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."team_members"
    ADD CONSTRAINT "team_members_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "public"."persons"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."team_members"
    ADD CONSTRAINT "team_members_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_modalities"
    ADD CONSTRAINT "team_modalities_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."team_modalities"
    ADD CONSTRAINT "team_modalities_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_player_frame_defaults"
    ADD CONSTRAINT "team_player_frame_defaults_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."team_player_frame_defaults"
    ADD CONSTRAINT "team_player_frame_defaults_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."team_player_frame_defaults"
    ADD CONSTRAINT "team_player_frame_defaults_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."team_players"
    ADD CONSTRAINT "team_players_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."team_players"
    ADD CONSTRAINT "team_players_team_member_id_fkey" FOREIGN KEY ("team_member_id") REFERENCES "public"."team_members"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_presidency_election_votes"
    ADD CONSTRAINT "team_presidency_election_votes_election_id_fkey" FOREIGN KEY ("election_id") REFERENCES "public"."team_presidency_elections"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_presidency_election_votes"
    ADD CONSTRAINT "team_presidency_election_votes_voter_team_member_id_fkey" FOREIGN KEY ("voter_team_member_id") REFERENCES "public"."team_members"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_presidency_elections"
    ADD CONSTRAINT "team_presidency_elections_candidate_team_member_id_fkey" FOREIGN KEY ("candidate_team_member_id") REFERENCES "public"."team_members"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_presidency_elections"
    ADD CONSTRAINT "team_presidency_elections_created_by_team_member_id_fkey" FOREIGN KEY ("created_by_team_member_id") REFERENCES "public"."team_members"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_presidency_elections"
    ADD CONSTRAINT "team_presidency_elections_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_settings"
    ADD CONSTRAINT "team_settings_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_social_connections"
    ADD CONSTRAINT "team_social_connections_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."team_social_connections"
    ADD CONSTRAINT "team_social_connections_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_squad_player_frame_assignments"
    ADD CONSTRAINT "team_squad_player_frame_assignments_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."team_squad_player_frame_assignments"
    ADD CONSTRAINT "team_squad_player_frame_assignments_team_player_id_fkey" FOREIGN KEY ("team_player_id") REFERENCES "public"."team_players"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_squad_player_frame_assignments"
    ADD CONSTRAINT "team_squad_player_frame_assignments_team_squad_id_fkey" FOREIGN KEY ("team_squad_id") REFERENCES "public"."team_squads"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_squad_player_frame_positions"
    ADD CONSTRAINT "team_squad_player_frame_posit_team_squad_player_frame_assi_fkey" FOREIGN KEY ("team_squad_player_frame_assignment_id") REFERENCES "public"."team_squad_player_frame_assignments"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_squad_player_frame_positions"
    ADD CONSTRAINT "team_squad_player_frame_positions_modality_position_id_fkey" FOREIGN KEY ("modality_position_id") REFERENCES "public"."modality_positions"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."team_squad_players"
    ADD CONSTRAINT "team_squad_players_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."team_squad_players"
    ADD CONSTRAINT "team_squad_players_team_player_id_fkey" FOREIGN KEY ("team_player_id") REFERENCES "public"."team_players"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_squad_players"
    ADD CONSTRAINT "team_squad_players_team_squad_id_fkey" FOREIGN KEY ("team_squad_id") REFERENCES "public"."team_squads"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_squad_staff_assignments"
    ADD CONSTRAINT "team_squad_staff_assignments_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."team_squad_staff_assignments"
    ADD CONSTRAINT "team_squad_staff_assignments_team_member_id_fkey" FOREIGN KEY ("team_member_id") REFERENCES "public"."team_members"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_squad_staff_assignments"
    ADD CONSTRAINT "team_squad_staff_assignments_team_squad_id_fkey" FOREIGN KEY ("team_squad_id") REFERENCES "public"."team_squads"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_squad_staff_frame_assignments"
    ADD CONSTRAINT "team_squad_staff_frame_assignments_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."team_squad_staff_frame_assignments"
    ADD CONSTRAINT "team_squad_staff_frame_assignments_team_member_id_fkey" FOREIGN KEY ("team_member_id") REFERENCES "public"."team_members"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_squad_staff_frame_assignments"
    ADD CONSTRAINT "team_squad_staff_frame_assignments_team_squad_id_fkey" FOREIGN KEY ("team_squad_id") REFERENCES "public"."team_squads"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_squads"
    ADD CONSTRAINT "team_squads_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."team_squads"
    ADD CONSTRAINT "team_squads_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_view_preferences"
    ADD CONSTRAINT "team_view_preferences_selected_squad_id_fkey" FOREIGN KEY ("selected_squad_id") REFERENCES "public"."team_squads"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."team_view_preferences"
    ADD CONSTRAINT "team_view_preferences_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_view_preferences"
    ADD CONSTRAINT "team_view_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."teams"
    ADD CONSTRAINT "teams_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."teams"
    ADD CONSTRAINT "teams_crest_media_id_fkey" FOREIGN KEY ("crest_media_id") REFERENCES "public"."media_assets"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."teams"
    ADD CONSTRAINT "teams_primary_venue_id_fkey" FOREIGN KEY ("primary_venue_id") REFERENCES "public"."venues"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."user_preferences"
    ADD CONSTRAINT "user_preferences_theme_source_team_id_fkey" FOREIGN KEY ("theme_source_team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."user_preferences"
    ADD CONSTRAINT "user_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."user_push_tokens"
    ADD CONSTRAINT "user_push_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."user_team_roles"
    ADD CONSTRAINT "user_team_roles_granted_by_user_id_fkey" FOREIGN KEY ("granted_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



ALTER TABLE ONLY "public"."user_team_roles"
    ADD CONSTRAINT "user_team_roles_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON UPDATE CASCADE ON DELETE CASCADE;



ALTER TABLE ONLY "public"."user_team_roles"
    ADD CONSTRAINT "user_team_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."users"
    ADD CONSTRAINT "users_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."users"
    ADD CONSTRAINT "users_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "public"."persons"("id") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."venues"
    ADD CONSTRAINT "venues_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON UPDATE CASCADE ON DELETE SET NULL;



CREATE POLICY "App admins can delete app admins" ON "public"."app_admins" FOR DELETE TO "authenticated" USING (( SELECT "public"."is_app_admin"() AS "is_app_admin"));



CREATE POLICY "App admins can insert app admins" ON "public"."app_admins" FOR INSERT TO "authenticated" WITH CHECK (( SELECT "public"."is_app_admin"() AS "is_app_admin"));



CREATE POLICY "App admins can read app admins" ON "public"."app_admins" FOR SELECT TO "authenticated" USING (( SELECT "public"."is_app_admin"() AS "is_app_admin"));



CREATE POLICY "App admins can update app admins" ON "public"."app_admins" FOR UPDATE TO "authenticated" USING (( SELECT "public"."is_app_admin"() AS "is_app_admin")) WITH CHECK (( SELECT "public"."is_app_admin"() AS "is_app_admin"));



CREATE POLICY "Authenticated users can create venues" ON "public"."venues" FOR INSERT TO "authenticated" WITH CHECK ((("created_by_user_id" = ( SELECT "auth"."uid"() AS "uid")) AND (("owner_team_id" IS NULL) OR "public"."is_team_manager"("owner_team_id"))));



CREATE POLICY "Authenticated users can read modality positions" ON "public"."modality_positions" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Authenticated users can read persons" ON "public"."persons" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Authenticated users can read player modalities" ON "public"."player_modalities" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Authenticated users can read player positions" ON "public"."player_positions" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Authenticated users can read players" ON "public"."players" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Authenticated users can read team modalities" ON "public"."team_modalities" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Authenticated users can read team settings" ON "public"."team_settings" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Authenticated users can read team social connections" ON "public"."team_social_connections" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Authenticated users can read teams" ON "public"."teams" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Authenticated users can read venues" ON "public"."venues" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Authenticated users can read visible person social connections" ON "public"."person_social_connections" FOR SELECT TO "authenticated" USING ((("is_visible" = true) OR (EXISTS ( SELECT 1
   FROM "public"."users" "u"
  WHERE (("u"."id" = ( SELECT "auth"."uid"() AS "uid")) AND ("u"."person_id" = "person_social_connections"."person_id"))))));



CREATE POLICY "Claim merge item participants can read" ON "public"."person_claim_merge_items" FOR SELECT TO "authenticated" USING ((( SELECT "public"."is_app_admin"() AS "is_app_admin") OR (EXISTS ( SELECT 1
   FROM ("public"."person_claim_merges" "pcm"
     LEFT JOIN "public"."person_claim_request_notifications" "pcrn" ON ((("pcrn"."claim_request_id" = "pcm"."claim_request_id") AND ("pcrn"."recipient_user_id" = ( SELECT "auth"."uid"() AS "uid")))))
  WHERE (("pcm"."id" = "person_claim_merge_items"."merge_id") AND (("pcm"."requested_by_user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ("pcm"."approved_by_user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ("pcrn"."id" IS NOT NULL)))))));



CREATE POLICY "Claim merge participants can read" ON "public"."person_claim_merges" FOR SELECT TO "authenticated" USING ((( SELECT "public"."is_app_admin"() AS "is_app_admin") OR ("requested_by_user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ("approved_by_user_id" = ( SELECT "auth"."uid"() AS "uid")) OR (EXISTS ( SELECT 1
   FROM "public"."person_claim_request_notifications" "pcrn"
  WHERE (("pcrn"."claim_request_id" = "person_claim_merges"."claim_request_id") AND ("pcrn"."recipient_user_id" = ( SELECT "auth"."uid"() AS "uid")))))));



CREATE POLICY "Claim request recipients can read notification links" ON "public"."person_claim_request_notifications" FOR SELECT TO "authenticated" USING ((("recipient_user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "public"."is_app_admin"() AS "is_app_admin")));



CREATE POLICY "Claim request requester and recipients can read" ON "public"."person_claim_requests" FOR SELECT TO "authenticated" USING ((( SELECT "public"."is_app_admin"() AS "is_app_admin") OR ("requester_user_id" = ( SELECT "auth"."uid"() AS "uid")) OR (EXISTS ( SELECT 1
   FROM "public"."person_claim_request_notifications" "pcrn"
  WHERE (("pcrn"."claim_request_id" = "person_claim_requests"."id") AND ("pcrn"."recipient_user_id" = ( SELECT "auth"."uid"() AS "uid")))))));



CREATE POLICY "No direct delete on notification push outbox" ON "public"."notification_push_outbox" FOR DELETE TO "authenticated" USING (false);



CREATE POLICY "No direct insert on notification push outbox" ON "public"."notification_push_outbox" FOR INSERT TO "authenticated" WITH CHECK (false);



CREATE POLICY "No direct select on notification push outbox" ON "public"."notification_push_outbox" FOR SELECT TO "authenticated" USING (false);



CREATE POLICY "No direct update on notification push outbox" ON "public"."notification_push_outbox" FOR UPDATE TO "authenticated" USING (false) WITH CHECK (false);



CREATE POLICY "Team managers can delete team modalities" ON "public"."team_modalities" FOR DELETE TO "authenticated" USING ("public"."is_team_manager"("team_id"));



CREATE POLICY "Team managers can delete team settings" ON "public"."team_settings" FOR DELETE TO "authenticated" USING ("public"."is_team_manager"("team_id"));



CREATE POLICY "Team managers can delete team social connections" ON "public"."team_social_connections" FOR DELETE TO "authenticated" USING ("public"."is_team_manager"("team_id"));



CREATE POLICY "Team managers can delete team squad players" ON "public"."team_squad_players" FOR DELETE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."team_squads" "ts"
  WHERE (("ts"."id" = "team_squad_players"."team_squad_id") AND "public"."is_team_manager"("ts"."team_id")))));



CREATE POLICY "Team managers can delete team squads" ON "public"."team_squads" FOR DELETE TO "authenticated" USING ("public"."is_team_manager"("team_id"));



CREATE POLICY "Team managers can delete venues" ON "public"."venues" FOR DELETE TO "authenticated" USING ((("owner_team_id" IS NOT NULL) AND "public"."is_team_manager"("owner_team_id")));



CREATE POLICY "Team managers can insert team modalities" ON "public"."team_modalities" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_team_manager"("team_id"));



CREATE POLICY "Team managers can insert team settings" ON "public"."team_settings" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_team_manager"("team_id"));



CREATE POLICY "Team managers can insert team social connections" ON "public"."team_social_connections" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_team_manager"("team_id"));



CREATE POLICY "Team managers can insert team squad players" ON "public"."team_squad_players" FOR INSERT TO "authenticated" WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."team_squads" "ts"
  WHERE (("ts"."id" = "team_squad_players"."team_squad_id") AND "public"."is_team_manager"("ts"."team_id")))));



CREATE POLICY "Team managers can insert team squads" ON "public"."team_squads" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_team_manager"("team_id"));



CREATE POLICY "Team managers can update team modalities" ON "public"."team_modalities" FOR UPDATE TO "authenticated" USING ("public"."is_team_manager"("team_id")) WITH CHECK ("public"."is_team_manager"("team_id"));



CREATE POLICY "Team managers can update team settings" ON "public"."team_settings" FOR UPDATE TO "authenticated" USING ("public"."is_team_manager"("team_id")) WITH CHECK ("public"."is_team_manager"("team_id"));



CREATE POLICY "Team managers can update team social connections" ON "public"."team_social_connections" FOR UPDATE TO "authenticated" USING ("public"."is_team_manager"("team_id")) WITH CHECK ("public"."is_team_manager"("team_id"));



CREATE POLICY "Team managers can update team squad players" ON "public"."team_squad_players" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."team_squads" "ts"
  WHERE (("ts"."id" = "team_squad_players"."team_squad_id") AND "public"."is_team_manager"("ts"."team_id"))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."team_squads" "ts"
  WHERE (("ts"."id" = "team_squad_players"."team_squad_id") AND "public"."is_team_manager"("ts"."team_id")))));



CREATE POLICY "Team managers can update team squads" ON "public"."team_squads" FOR UPDATE TO "authenticated" USING ("public"."is_team_manager"("team_id")) WITH CHECK ("public"."is_team_manager"("team_id"));



CREATE POLICY "Team managers can update teams" ON "public"."teams" FOR UPDATE TO "authenticated" USING ("public"."is_team_manager"("id")) WITH CHECK ("public"."is_team_manager"("id"));



CREATE POLICY "Team managers can update venues" ON "public"."venues" FOR UPDATE TO "authenticated" USING (((("owner_team_id" IS NOT NULL) AND "public"."is_team_manager"("owner_team_id")) OR (("owner_team_id" IS NULL) AND ("created_by_user_id" = ( SELECT "auth"."uid"() AS "uid"))))) WITH CHECK (((("owner_team_id" IS NOT NULL) AND "public"."is_team_manager"("owner_team_id")) OR (("owner_team_id" IS NULL) AND ("created_by_user_id" = ( SELECT "auth"."uid"() AS "uid")))));



CREATE POLICY "Team members can read attendance" ON "public"."match_attendance_responses" FOR SELECT TO "authenticated" USING ("public"."is_team_member"("team_id"));



CREATE POLICY "Team members can read local opponents" ON "public"."local_opponents" FOR SELECT TO "authenticated" USING ("public"."is_team_member"("team_id"));



CREATE POLICY "Team members can read match events" ON "public"."match_events" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."matches" "m"
  WHERE (("m"."id" = "match_events"."match_id") AND "public"."is_team_member"("m"."team_id")))));



CREATE POLICY "Team members can read match opponent players" ON "public"."match_opponent_players" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."matches" "m"
  WHERE (("m"."id" = "match_opponent_players"."match_id") AND "public"."is_team_member"("m"."team_id")))));



CREATE POLICY "Team members can read match player positions" ON "public"."match_players_positions" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."match_players" "mp"
  WHERE (("mp"."id" = "match_players_positions"."match_player_id") AND "public"."is_team_member"("mp"."team_id")))));



CREATE POLICY "Team members can read match players" ON "public"."match_players" FOR SELECT TO "authenticated" USING ("public"."is_team_member"("team_id"));



CREATE POLICY "Team members can read match staff" ON "public"."match_staff" FOR SELECT TO "authenticated" USING ("public"."is_team_member"("team_id"));



CREATE POLICY "Team members can read matches" ON "public"."matches" FOR SELECT TO "authenticated" USING ("public"."is_team_member"("team_id"));



CREATE POLICY "Team members can read player frame defaults" ON "public"."team_player_frame_defaults" FOR SELECT TO "authenticated" USING (("public"."is_team_member"("team_id") OR "public"."is_team_manager"("team_id")));



CREATE POLICY "Team members can read scheduled matches" ON "public"."scheduled_matches" FOR SELECT TO "authenticated" USING ("public"."is_team_member"("team_id"));



CREATE POLICY "Team members can read team contact squads" ON "public"."team_contact_squads" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."team_contacts" "tc"
  WHERE (("tc"."id" = "team_contact_squads"."team_contact_id") AND ("public"."is_team_member"("tc"."team_id") OR "public"."is_team_manager"("tc"."team_id"))))));



CREATE POLICY "Team members can read team contacts" ON "public"."team_contacts" FOR SELECT TO "authenticated" USING (("public"."is_team_member"("team_id") OR "public"."is_team_manager"("team_id")));



CREATE POLICY "Team members can read team members" ON "public"."team_members" FOR SELECT TO "authenticated" USING (("public"."is_team_member"("team_id") OR "public"."is_team_manager"("team_id")));



CREATE POLICY "Team members can read team players" ON "public"."team_players" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."team_members" "tm"
  WHERE (("tm"."id" = "team_players"."team_member_id") AND ("public"."is_team_member"("tm"."team_id") OR "public"."is_team_manager"("tm"."team_id"))))));



CREATE POLICY "Team members can read team presidency election votes" ON "public"."team_presidency_election_votes" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."team_presidency_elections" "tpe"
  WHERE (("tpe"."id" = "team_presidency_election_votes"."election_id") AND ("public"."is_team_member"("tpe"."team_id") OR "public"."is_team_manager"("tpe"."team_id"))))));



CREATE POLICY "Team members can read team presidency elections" ON "public"."team_presidency_elections" FOR SELECT TO "authenticated" USING (("public"."is_team_member"("team_id") OR "public"."is_team_manager"("team_id")));



CREATE POLICY "Team members can read team squad player frame assignments" ON "public"."team_squad_player_frame_assignments" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."team_squads" "ts"
  WHERE (("ts"."id" = "team_squad_player_frame_assignments"."team_squad_id") AND "public"."is_team_member"("ts"."team_id")))));



CREATE POLICY "Team members can read team squad player frame positions" ON "public"."team_squad_player_frame_positions" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM ("public"."team_squad_player_frame_assignments" "tspfa"
     JOIN "public"."team_squads" "ts" ON (("ts"."id" = "tspfa"."team_squad_id")))
  WHERE (("tspfa"."id" = "team_squad_player_frame_positions"."team_squad_player_frame_assignment_id") AND "public"."is_team_member"("ts"."team_id")))));



CREATE POLICY "Team members can read team squad players" ON "public"."team_squad_players" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."team_squads" "ts"
  WHERE (("ts"."id" = "team_squad_players"."team_squad_id") AND ("public"."is_team_member"("ts"."team_id") OR "public"."is_team_manager"("ts"."team_id"))))));



CREATE POLICY "Team members can read team squad staff assignments" ON "public"."team_squad_staff_assignments" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."team_squads" "ts"
  WHERE (("ts"."id" = "team_squad_staff_assignments"."team_squad_id") AND ("public"."is_team_member"("ts"."team_id") OR "public"."is_team_manager"("ts"."team_id"))))));



CREATE POLICY "Team members can read team squad staff frame assignments" ON "public"."team_squad_staff_frame_assignments" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."team_squads" "ts"
  WHERE (("ts"."id" = "team_squad_staff_frame_assignments"."team_squad_id") AND ("public"."is_team_member"("ts"."team_id") OR "public"."is_team_manager"("ts"."team_id"))))));



CREATE POLICY "Team members can read team squads" ON "public"."team_squads" FOR SELECT TO "authenticated" USING (("public"."is_team_member"("team_id") OR "public"."is_team_manager"("team_id")));



CREATE POLICY "Users can create their team view preferences" ON "public"."team_view_preferences" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND (EXISTS ( SELECT 1
   FROM ("public"."users" "u"
     JOIN "public"."team_members" "tm" ON (("tm"."person_id" = "u"."person_id")))
  WHERE (("u"."id" = ( SELECT "auth"."uid"() AS "uid")) AND ("tm"."team_id" = "team_view_preferences"."team_id") AND ("tm"."membership_status" = 'ACTIVE'::"public"."team_membership_status"))))));



CREATE POLICY "Users can delete their own media assets" ON "public"."media_assets" FOR DELETE TO "authenticated" USING ((("owner_user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "public"."is_app_admin"() AS "is_app_admin")));



CREATE POLICY "Users can delete their own player modalities" ON "public"."player_modalities" FOR DELETE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM ("public"."players" "p"
     JOIN "public"."users" "u" ON (("u"."person_id" = "p"."person_id")))
  WHERE (("p"."id" = "player_modalities"."player_id") AND ("u"."id" = ( SELECT "auth"."uid"() AS "uid"))))));



CREATE POLICY "Users can delete their own player positions" ON "public"."player_positions" FOR DELETE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM ("public"."players" "p"
     JOIN "public"."users" "u" ON (("u"."person_id" = "p"."person_id")))
  WHERE (("p"."id" = "player_positions"."player_id") AND ("u"."id" = ( SELECT "auth"."uid"() AS "uid"))))));



CREATE POLICY "Users can delete their person social connections" ON "public"."person_social_connections" FOR DELETE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."users" "u"
  WHERE (("u"."id" = ( SELECT "auth"."uid"() AS "uid")) AND ("u"."person_id" = "person_social_connections"."person_id")))));



CREATE POLICY "Users can delete their team view preferences" ON "public"."team_view_preferences" FOR DELETE TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Users can insert their own media assets" ON "public"."media_assets" FOR INSERT TO "authenticated" WITH CHECK ((("owner_user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "public"."is_app_admin"() AS "is_app_admin")));



CREATE POLICY "Users can insert their own player modalities" ON "public"."player_modalities" FOR INSERT TO "authenticated" WITH CHECK ((EXISTS ( SELECT 1
   FROM ("public"."players" "p"
     JOIN "public"."users" "u" ON (("u"."person_id" = "p"."person_id")))
  WHERE (("p"."id" = "player_modalities"."player_id") AND ("u"."id" = ( SELECT "auth"."uid"() AS "uid"))))));



CREATE POLICY "Users can insert their own player positions" ON "public"."player_positions" FOR INSERT TO "authenticated" WITH CHECK ((EXISTS ( SELECT 1
   FROM ("public"."players" "p"
     JOIN "public"."users" "u" ON (("u"."person_id" = "p"."person_id")))
  WHERE (("p"."id" = "player_positions"."player_id") AND ("u"."id" = ( SELECT "auth"."uid"() AS "uid"))))));



CREATE POLICY "Users can insert their person social connections" ON "public"."person_social_connections" FOR INSERT TO "authenticated" WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."users" "u"
  WHERE (("u"."id" = ( SELECT "auth"."uid"() AS "uid")) AND ("u"."person_id" = "person_social_connections"."person_id")))));



CREATE POLICY "Users can insert their preferences" ON "public"."user_preferences" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "public"."is_app_admin"() AS "is_app_admin")));



CREATE POLICY "Users can insert their push tokens" ON "public"."user_push_tokens" FOR INSERT TO "authenticated" WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Users can read own, crest and person avatar media" ON "public"."media_assets" FOR SELECT TO "authenticated" USING ((( SELECT "public"."is_app_admin"() AS "is_app_admin") OR ("owner_user_id" = ( SELECT "auth"."uid"() AS "uid")) OR (("domain" = 'TEAM'::"text") AND ("purpose" = 'CREST'::"text")) OR (EXISTS ( SELECT 1
   FROM "public"."teams" "t"
  WHERE ("t"."crest_media_id" = "media_assets"."id"))) OR (EXISTS ( SELECT 1
   FROM "public"."persons" "p"
  WHERE ("p"."avatar_media_id" = "media_assets"."id")))));



CREATE POLICY "Users can read their join requests" ON "public"."team_join_requests" FOR SELECT TO "authenticated" USING ((("requester_user_id" = ( SELECT "auth"."uid"() AS "uid")) OR "public"."is_team_manager"("team_id")));



CREATE POLICY "Users can read their notifications" ON "public"."notifications" FOR SELECT TO "authenticated" USING ((("recipient_user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "public"."is_app_admin"() AS "is_app_admin")));



CREATE POLICY "Users can read their preferences" ON "public"."user_preferences" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "public"."is_app_admin"() AS "is_app_admin")));



CREATE POLICY "Users can read their push tokens" ON "public"."user_push_tokens" FOR SELECT TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Users can read their team roles" ON "public"."user_team_roles" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR "public"."is_team_manager"("team_id")));



CREATE POLICY "Users can read their team view preferences" ON "public"."team_view_preferences" FOR SELECT TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Users can read themselves and roster profiles" ON "public"."users" FOR SELECT TO "authenticated" USING ((("id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "public"."is_app_admin"() AS "is_app_admin") OR (("deleted_at" IS NULL) AND (EXISTS ( SELECT 1
   FROM "public"."team_members" "target_member"
  WHERE (("target_member"."person_id" = "users"."person_id") AND ("target_member"."membership_status" = 'ACTIVE'::"public"."team_membership_status") AND ("public"."is_team_member"("target_member"."team_id") OR "public"."is_team_manager"("target_member"."team_id"))))))));



CREATE POLICY "Users can update their notifications" ON "public"."notifications" FOR UPDATE TO "authenticated" USING ((("recipient_user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "public"."is_app_admin"() AS "is_app_admin"))) WITH CHECK ((("recipient_user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "public"."is_app_admin"() AS "is_app_admin")));



CREATE POLICY "Users can update their own media assets" ON "public"."media_assets" FOR UPDATE TO "authenticated" USING ((("owner_user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "public"."is_app_admin"() AS "is_app_admin"))) WITH CHECK ((("owner_user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "public"."is_app_admin"() AS "is_app_admin")));



CREATE POLICY "Users can update their own player modalities" ON "public"."player_modalities" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM ("public"."players" "p"
     JOIN "public"."users" "u" ON (("u"."person_id" = "p"."person_id")))
  WHERE (("p"."id" = "player_modalities"."player_id") AND ("u"."id" = ( SELECT "auth"."uid"() AS "uid")))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM ("public"."players" "p"
     JOIN "public"."users" "u" ON (("u"."person_id" = "p"."person_id")))
  WHERE (("p"."id" = "player_modalities"."player_id") AND ("u"."id" = ( SELECT "auth"."uid"() AS "uid"))))));



CREATE POLICY "Users can update their own player positions" ON "public"."player_positions" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM ("public"."players" "p"
     JOIN "public"."users" "u" ON (("u"."person_id" = "p"."person_id")))
  WHERE (("p"."id" = "player_positions"."player_id") AND ("u"."id" = ( SELECT "auth"."uid"() AS "uid")))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM ("public"."players" "p"
     JOIN "public"."users" "u" ON (("u"."person_id" = "p"."person_id")))
  WHERE (("p"."id" = "player_positions"."player_id") AND ("u"."id" = ( SELECT "auth"."uid"() AS "uid"))))));



CREATE POLICY "Users can update their person social connections" ON "public"."person_social_connections" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."users" "u"
  WHERE (("u"."id" = ( SELECT "auth"."uid"() AS "uid")) AND ("u"."person_id" = "person_social_connections"."person_id"))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."users" "u"
  WHERE (("u"."id" = ( SELECT "auth"."uid"() AS "uid")) AND ("u"."person_id" = "person_social_connections"."person_id")))));



CREATE POLICY "Users can update their preferences" ON "public"."user_preferences" FOR UPDATE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "public"."is_app_admin"() AS "is_app_admin"))) WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "public"."is_app_admin"() AS "is_app_admin")));



CREATE POLICY "Users can update their push tokens" ON "public"."user_push_tokens" FOR UPDATE TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Users can update their team view preferences" ON "public"."team_view_preferences" FOR UPDATE TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Users can update themselves" ON "public"."users" FOR UPDATE TO "authenticated" USING ((("id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "public"."is_app_admin"() AS "is_app_admin"))) WITH CHECK ((("id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "public"."is_app_admin"() AS "is_app_admin")));



ALTER TABLE "public"."app_admins" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."local_opponents" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."match_attendance_responses" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."match_events" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."match_opponent_players" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."match_players" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."match_players_positions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."match_staff" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."matches" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."media_assets" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."modality_positions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."notification_push_outbox" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."notifications" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."person_claim_merge_items" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."person_claim_merges" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."person_claim_request_notifications" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."person_claim_requests" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."person_social_connections" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."persons" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."player_modalities" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."player_positions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."players" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."scheduled_matches" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."social_connection_secrets" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."team_contact_squads" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."team_contacts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."team_join_requests" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."team_members" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."team_modalities" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."team_player_frame_defaults" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."team_players" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."team_presidency_election_votes" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."team_presidency_elections" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."team_settings" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."team_social_connections" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."team_squad_player_frame_assignments" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."team_squad_player_frame_positions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."team_squad_players" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."team_squad_staff_assignments" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."team_squad_staff_frame_assignments" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."team_squads" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."team_view_preferences" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."teams" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."user_preferences" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."user_push_tokens" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."user_team_roles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."users" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."venues" ENABLE ROW LEVEL SECURITY;




ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";








GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";























































































































































































REVOKE ALL ON FUNCTION "public"."apply_match_operation_command"("p_match_id" "uuid", "p_command" "text", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."apply_match_operation_command"("p_match_id" "uuid", "p_command" "text", "p_payload" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."apply_match_operation_command"("p_match_id" "uuid", "p_command" "text", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."apply_person_claim_match_history_merge"("p_merge_id" "uuid", "p_source_person_id" "uuid", "p_target_person_id" "uuid", "p_source_player_id" "uuid", "p_target_player_id" "uuid", "p_source_team_member_id" "uuid", "p_target_team_member_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."apply_person_claim_match_history_merge"("p_merge_id" "uuid", "p_source_person_id" "uuid", "p_target_person_id" "uuid", "p_source_player_id" "uuid", "p_target_player_id" "uuid", "p_source_team_member_id" "uuid", "p_target_team_member_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."apply_person_claim_match_history_merge_from_row"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."apply_person_claim_match_history_merge_from_row"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."approve_person_claim_request"("p_claim_request_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."approve_person_claim_request"("p_claim_request_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."approve_person_claim_request"("p_claim_request_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."approve_person_claim_request_impl"("p_claim_request_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."approve_person_claim_request_impl"("p_claim_request_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."approve_team_join_request"("p_request_id" "uuid", "p_approved_membership_mode" "public"."approved_membership_mode", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."approve_team_join_request"("p_request_id" "uuid", "p_approved_membership_mode" "public"."approved_membership_mode", "p_payload" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."approve_team_join_request"("p_request_id" "uuid", "p_approved_membership_mode" "public"."approved_membership_mode", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."approve_team_join_request_core_20260728_frame_jersey"("p_request_id" "uuid", "p_approved_membership_mode" "public"."approved_membership_mode", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."approve_team_join_request_core_20260728_frame_jersey"("p_request_id" "uuid", "p_approved_membership_mode" "public"."approved_membership_mode", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."archive_join_request_operational_notifications"("p_join_request_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."archive_join_request_operational_notifications"("p_join_request_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."archive_join_request_operational_notifications"("p_join_request_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."archive_notification"("p_notification_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."archive_notification"("p_notification_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."archive_notification"("p_notification_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."archive_team_contact"("p_team_id" "uuid", "p_contact_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."archive_team_contact"("p_team_id" "uuid", "p_contact_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."archive_team_contact"("p_team_id" "uuid", "p_contact_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."bootstrap_current_user"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."bootstrap_current_user"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."bootstrap_current_user"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."build_person_claim_person_snapshot"("p_person_id" "uuid", "p_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."build_person_claim_person_snapshot"("p_person_id" "uuid", "p_user_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."can_manage_team_history_consolidations"("p_team_id" "uuid", "p_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."can_manage_team_history_consolidations"("p_team_id" "uuid", "p_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."can_manage_team_history_consolidations"("p_team_id" "uuid", "p_user_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."cancel_match"("p_match_id" "uuid", "p_reason" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."cancel_match"("p_match_id" "uuid", "p_reason" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."cancel_match"("p_match_id" "uuid", "p_reason" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."cancel_person_claim_request"("p_claim_request_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."cancel_person_claim_request"("p_claim_request_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."cancel_person_claim_request"("p_claim_request_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."cancel_scheduled_match"("p_scheduled_match_id" "uuid", "p_reason" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."cancel_scheduled_match"("p_scheduled_match_id" "uuid", "p_reason" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."cancel_scheduled_match"("p_scheduled_match_id" "uuid", "p_reason" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."cancel_team_join_request"("p_request_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."cancel_team_join_request"("p_request_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."cancel_team_join_request"("p_request_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."check_username_availability"("p_username" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."check_username_availability"("p_username" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."check_username_availability"("p_username" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."claim_notification_push_outbox"("p_limit" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."claim_notification_push_outbox"("p_limit" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."cleanup_replaced_person_avatar_media_assets"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."cleanup_replaced_person_avatar_media_assets"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."complete_my_profile"("p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."complete_my_profile"("p_payload" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."complete_my_profile"("p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."complete_notification_push_outbox"("p_outbox_id" "uuid", "p_status" "text", "p_error_code" "text", "p_error_message" "text", "p_next_attempt_at" timestamp with time zone) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."complete_notification_push_outbox"("p_outbox_id" "uuid", "p_status" "text", "p_error_code" "text", "p_error_message" "text", "p_next_attempt_at" timestamp with time zone) TO "service_role";



REVOKE ALL ON FUNCTION "public"."complete_start_path_choice"("p_choice" "public"."start_path_choice") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."complete_start_path_choice"("p_choice" "public"."start_path_choice") TO "authenticated";
GRANT ALL ON FUNCTION "public"."complete_start_path_choice"("p_choice" "public"."start_path_choice") TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_direct_match"("p_team_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_direct_match"("p_team_id" "uuid", "p_payload" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_direct_match"("p_team_id" "uuid", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_match_from_scheduled_match"("p_scheduled_match_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_match_from_scheduled_match"("p_scheduled_match_id" "uuid", "p_payload" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_match_from_scheduled_match"("p_scheduled_match_id" "uuid", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_notification"("p_recipient_user_id" "uuid", "p_type" "public"."notification_type", "p_title" "text", "p_body" "text", "p_action_url" "text", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_notification"("p_recipient_user_id" "uuid", "p_type" "public"."notification_type", "p_title" "text", "p_body" "text", "p_action_url" "text", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_person_claim_request"("p_source_team_member_id" "uuid", "p_source_team_player_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_person_claim_request"("p_source_team_member_id" "uuid", "p_source_team_player_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_person_claim_request"("p_source_team_member_id" "uuid", "p_source_team_player_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_scheduled_match"("p_team_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_scheduled_match"("p_team_id" "uuid", "p_payload" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_scheduled_match"("p_team_id" "uuid", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_team"("p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_team"("p_payload" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_team"("p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_team_join_request"("p_team_id" "uuid", "p_source_context" "public"."join_request_source") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_team_join_request"("p_team_id" "uuid", "p_source_context" "public"."join_request_source") TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_team_join_request"("p_team_id" "uuid", "p_source_context" "public"."join_request_source") TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_team_roster_quick_person"("p_team_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_team_roster_quick_person"("p_team_id" "uuid", "p_payload" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_team_roster_quick_person"("p_team_id" "uuid", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_team_roster_quick_person_core_20260728_frame_jersey"("p_team_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_team_roster_quick_person_core_20260728_frame_jersey"("p_team_id" "uuid", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_team_roster_quick_person_core_20260821_candidate_identit"("p_team_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_team_roster_quick_person_core_20260821_candidate_identit"("p_team_id" "uuid", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."delete_person_dependent_media_assets"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."delete_person_dependent_media_assets"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."delete_team_dependent_media_assets"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."delete_team_dependent_media_assets"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."disable_my_push_token"("p_token" "text", "p_reason" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."disable_my_push_token"("p_token" "text", "p_reason" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."disable_my_push_token"("p_token" "text", "p_reason" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."disable_push_tokens"("p_provider" "text", "p_tokens" "text"[], "p_reason" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."disable_push_tokens"("p_provider" "text", "p_tokens" "text"[], "p_reason" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."enqueue_notification_push"("p_notification_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."enqueue_notification_push"("p_notification_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."ensure_app_admin_person_claim_recipient"("p_claim_request_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."ensure_app_admin_person_claim_recipient"("p_claim_request_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."ensure_match_from_scheduled_match"("p_scheduled_match_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."ensure_match_from_scheduled_match"("p_scheduled_match_id" "uuid", "p_payload" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."ensure_match_from_scheduled_match"("p_scheduled_match_id" "uuid", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."ensure_team_contact_squad_same_team"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."ensure_team_contact_squad_same_team"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."ensure_team_player_person_consistency"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."ensure_team_player_person_consistency"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."ensure_team_presidency_election_valid"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."ensure_team_presidency_election_valid"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."ensure_team_presidency_election_vote_valid"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."ensure_team_presidency_election_vote_valid"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."ensure_team_squad_player_frame_assignment_same_team"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."ensure_team_squad_player_frame_assignment_same_team"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."ensure_team_squad_player_frame_position_modality"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."ensure_team_squad_player_frame_position_modality"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."ensure_team_squad_player_same_team"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."ensure_team_squad_player_same_team"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."ensure_team_squad_staff_assignment_same_team"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."ensure_team_squad_staff_assignment_same_team"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."ensure_team_squad_staff_frame_assignment_same_team"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."ensure_team_squad_staff_frame_assignment_same_team"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."finish_match"("p_match_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."finish_match"("p_match_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."finish_match"("p_match_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_default_starters_count"("p_modality" "public"."sport_modality") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_default_starters_count"("p_modality" "public"."sport_modality") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_default_starters_count"("p_modality" "public"."sport_modality") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_match_lineup"("p_match_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_match_lineup"("p_match_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_match_lineup"("p_match_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_match_live_events"("p_match_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_match_live_events"("p_match_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_match_live_events"("p_match_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_me"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_me"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_me"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_my_notifications"("p_include_archived" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_my_notifications"("p_include_archived" boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_my_notifications"("p_include_archived" boolean) TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_my_person_claim_requests"("p_include_resolved" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_my_person_claim_requests"("p_include_resolved" boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_my_person_claim_requests"("p_include_resolved" boolean) TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_my_person_profile"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_my_person_profile"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_my_person_profile"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_person_claim_request_detail"("p_claim_request_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_person_claim_request_detail"("p_claim_request_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_person_claim_request_detail"("p_claim_request_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_person_claim_source_summary"("p_team_member_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_person_claim_source_summary"("p_team_member_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_received_person_claim_requests"("p_status" "public"."person_claim_request_status") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_received_person_claim_requests"("p_status" "public"."person_claim_request_status") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_received_person_claim_requests"("p_status" "public"."person_claim_request_status") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_team_contacts"("p_team_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_team_contacts"("p_team_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_team_contacts"("p_team_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_team_join_request_queue"("p_team_id" "uuid", "p_status" "public"."team_join_request_status") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_team_join_request_queue"("p_team_id" "uuid", "p_status" "public"."team_join_request_status") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_team_join_request_queue"("p_team_id" "uuid", "p_status" "public"."team_join_request_status") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_team_person_claim_history"("p_team_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_team_person_claim_history"("p_team_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_team_person_claim_history"("p_team_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_team_scheduled_matches"("p_team_id" "uuid", "p_include_cancelled" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_team_scheduled_matches"("p_team_id" "uuid", "p_include_cancelled" boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_team_scheduled_matches"("p_team_id" "uuid", "p_include_cancelled" boolean) TO "service_role";



REVOKE ALL ON FUNCTION "public"."guard_users_identity_columns"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."guard_users_identity_columns"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."is_active_director_team_member"("p_team_member_id" "uuid", "p_team_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_active_director_team_member"("p_team_member_id" "uuid", "p_team_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."is_app_admin"("p_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_app_admin"("p_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_app_admin"("p_user_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."is_reserved_username"("p_username" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."is_reserved_username"("p_username" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_reserved_username"("p_username" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."is_team_manager"("p_team_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_team_manager"("p_team_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_team_manager"("p_team_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."is_team_member"("p_team_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_team_member"("p_team_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_team_member"("p_team_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."make_slug"("value" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."make_slug"("value" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."make_slug"("value" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."mark_notification_read"("p_notification_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."mark_notification_read"("p_notification_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."mark_notification_read"("p_notification_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."normalize_login_phone_digits"("p_value" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."normalize_login_phone_digits"("p_value" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."normalize_login_phone_digits"("p_value" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."normalize_match_frame_type"("p_value" "text", "p_frame_count" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."normalize_match_frame_type"("p_value" "text", "p_frame_count" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."normalize_match_frame_type"("p_value" "text", "p_frame_count" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."normalize_schedule_age_category"("p_value" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."normalize_schedule_age_category"("p_value" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."normalize_search_text"("value" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."normalize_search_text"("value" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."normalize_search_text"("value" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."notify_team_presidency_election_opened"("p_election_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."notify_team_presidency_election_opened"("p_election_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."person_claim_column_exists"("p_table_name" "text", "p_column_name" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."person_claim_column_exists"("p_table_name" "text", "p_column_name" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."person_claim_delete_record_from_audit"("p_table_name" "text", "p_record_id" "uuid", "p_record_pk" "jsonb", "p_new_value" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."person_claim_delete_record_from_audit"("p_table_name" "text", "p_record_id" "uuid", "p_record_pk" "jsonb", "p_new_value" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."person_claim_insert_record_from_audit"("p_table_name" "text", "p_record_id" "uuid", "p_old_value" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."person_claim_insert_record_from_audit"("p_table_name" "text", "p_record_id" "uuid", "p_old_value" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."person_claim_repoint_uuid_column"("p_merge_id" "uuid", "p_table_name" "text", "p_column_name" "text", "p_source_id" "uuid", "p_target_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."person_claim_repoint_uuid_column"("p_merge_id" "uuid", "p_table_name" "text", "p_column_name" "text", "p_source_id" "uuid", "p_target_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."person_claim_restore_column_from_json"("p_table_name" "text", "p_record_id" "uuid", "p_column_name" "text", "p_value" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."person_claim_restore_column_from_json"("p_table_name" "text", "p_record_id" "uuid", "p_column_name" "text", "p_value" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."person_claim_restore_record_from_json"("p_table_name" "text", "p_record_id" "uuid", "p_row" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."person_claim_restore_record_from_json"("p_table_name" "text", "p_record_id" "uuid", "p_row" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."person_claim_table_exists"("p_table_name" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."person_claim_table_exists"("p_table_name" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."prevent_invalid_active_role_conflicts"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."prevent_invalid_active_role_conflicts"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."promote_team_member_to_president"("p_team_id" "uuid", "p_team_member_id" "uuid", "p_granted_by_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."promote_team_member_to_president"("p_team_id" "uuid", "p_team_member_id" "uuid", "p_granted_by_user_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."recalculate_player_profile_completeness"("p_player_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."recalculate_player_profile_completeness"("p_player_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."record_person_claim_merge_item"("p_merge_id" "uuid", "p_operation" "public"."person_claim_merge_item_operation", "p_table_name" "text", "p_record_id" "uuid", "p_column_name" "text", "p_old_value" "jsonb", "p_new_value" "jsonb", "p_record_pk" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."record_person_claim_merge_item"("p_merge_id" "uuid", "p_operation" "public"."person_claim_merge_item_operation", "p_table_name" "text", "p_record_id" "uuid", "p_column_name" "text", "p_old_value" "jsonb", "p_new_value" "jsonb", "p_record_pk" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."reject_person_claim_request"("p_claim_request_id" "uuid", "p_reason" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."reject_person_claim_request"("p_claim_request_id" "uuid", "p_reason" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."reject_person_claim_request"("p_claim_request_id" "uuid", "p_reason" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."reject_person_claim_request_impl"("p_claim_request_id" "uuid", "p_reason" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."reject_person_claim_request_impl"("p_claim_request_id" "uuid", "p_reason" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."reject_team_join_request"("p_request_id" "uuid", "p_reason" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."reject_team_join_request"("p_request_id" "uuid", "p_reason" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."reject_team_join_request"("p_request_id" "uuid", "p_reason" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."release_scheduled_match"("p_scheduled_match_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."release_scheduled_match"("p_scheduled_match_id" "uuid", "p_payload" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."release_scheduled_match"("p_scheduled_match_id" "uuid", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."resolve_login_identifier"("p_identifier" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."resolve_login_identifier"("p_identifier" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."resolve_login_identifier"("p_identifier" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."resolve_login_identifier"("p_identifier" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."resolve_schedule_gender_category"("p_team_id" "uuid", "p_modality" "public"."sport_modality", "p_age_category" "public"."team_squad_age_category", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."resolve_schedule_gender_category"("p_team_id" "uuid", "p_modality" "public"."sport_modality", "p_age_category" "public"."team_squad_age_category", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."resolve_schedule_opponent"("p_team_id" "uuid", "p_opponent" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."resolve_schedule_opponent"("p_team_id" "uuid", "p_opponent" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."respond_scheduled_match_attendance"("p_scheduled_match_id" "uuid", "p_response_status" "public"."attendance_response_status", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."respond_scheduled_match_attendance"("p_scheduled_match_id" "uuid", "p_response_status" "public"."attendance_response_status", "p_payload" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."respond_scheduled_match_attendance"("p_scheduled_match_id" "uuid", "p_response_status" "public"."attendance_response_status", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."respond_scheduled_match_attendance_on_behalf"("p_scheduled_match_id" "uuid", "p_team_member_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."respond_scheduled_match_attendance_on_behalf"("p_scheduled_match_id" "uuid", "p_team_member_id" "uuid", "p_payload" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."respond_scheduled_match_attendance_on_behalf"("p_scheduled_match_id" "uuid", "p_team_member_id" "uuid", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."revert_person_claim_merge"("p_merge_id" "uuid", "p_reason" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."revert_person_claim_merge"("p_merge_id" "uuid", "p_reason" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."revert_person_claim_merge"("p_merge_id" "uuid", "p_reason" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."rls_auto_enable"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."rls_auto_enable"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."save_current_user_profile_settings"("p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."save_current_user_profile_settings"("p_payload" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."save_current_user_profile_settings"("p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."save_current_user_theme_overrides"("p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."save_current_user_theme_overrides"("p_payload" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."save_current_user_theme_overrides"("p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."save_match_lineup"("p_match_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."save_match_lineup"("p_match_id" "uuid", "p_payload" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."save_match_lineup"("p_match_id" "uuid", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."save_team_contact"("p_team_id" "uuid", "p_contact_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."save_team_contact"("p_team_id" "uuid", "p_contact_id" "uuid", "p_payload" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."save_team_contact"("p_team_id" "uuid", "p_contact_id" "uuid", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."save_team_roster_member_config"("p_team_member_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."save_team_roster_member_config"("p_team_member_id" "uuid", "p_payload" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."save_team_roster_member_config"("p_team_member_id" "uuid", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."save_team_roster_member_config_core_20260728"("p_team_member_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."save_team_roster_member_config_core_20260728"("p_team_member_id" "uuid", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."save_team_roster_member_config_core_20260728_dominant_foot"("p_team_member_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."save_team_roster_member_config_core_20260728_dominant_foot"("p_team_member_id" "uuid", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."save_team_roster_member_config_core_20260728_frame_jersey"("p_team_member_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."save_team_roster_member_config_core_20260728_frame_jersey"("p_team_member_id" "uuid", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."save_team_roster_member_config_core_20260728_operational_identi"("p_team_member_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."save_team_roster_member_config_core_20260728_operational_identi"("p_team_member_id" "uuid", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."save_team_roster_member_config_core_20260728_squad_jersey"("p_team_member_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."save_team_roster_member_config_core_20260728_squad_jersey"("p_team_member_id" "uuid", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."save_team_roster_member_config_core_20260821_existing_member_pl"("p_team_member_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."save_team_roster_member_config_core_20260821_existing_member_pl"("p_team_member_id" "uuid", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."search_quick_person_candidates"("p_team_id" "uuid", "p_query" "text", "p_limit" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."search_quick_person_candidates"("p_team_id" "uuid", "p_query" "text", "p_limit" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."search_quick_person_candidates"("p_team_id" "uuid", "p_query" "text", "p_limit" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."search_team_contact_candidates"("p_team_id" "uuid", "p_query" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."search_team_contact_candidates"("p_team_id" "uuid", "p_query" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."search_team_contact_candidates"("p_team_id" "uuid", "p_query" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."search_team_people_for_person_claim"("p_team_id" "uuid", "p_query" "text", "p_limit" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."search_team_people_for_person_claim"("p_team_id" "uuid", "p_query" "text", "p_limit" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."search_team_people_for_person_claim"("p_team_id" "uuid", "p_query" "text", "p_limit" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."search_teams_by_location"("p_latitude" numeric, "p_longitude" numeric, "p_radius_km" numeric, "p_limit" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."search_teams_by_location"("p_latitude" numeric, "p_longitude" numeric, "p_radius_km" numeric, "p_limit" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."search_teams_by_location"("p_latitude" numeric, "p_longitude" numeric, "p_radius_km" numeric, "p_limit" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."seed_match_live_events"("p_match_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."seed_match_live_events"("p_match_id" "uuid", "p_payload" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."seed_match_live_events"("p_match_id" "uuid", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."send_scheduled_match_attendance_reminders"("p_scheduled_match_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."send_scheduled_match_attendance_reminders"("p_scheduled_match_id" "uuid", "p_payload" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."send_scheduled_match_attendance_reminders"("p_scheduled_match_id" "uuid", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."start_team_presidency_election"("p_team_id" "uuid", "p_candidate_team_member_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."start_team_presidency_election"("p_team_id" "uuid", "p_candidate_team_member_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."start_team_presidency_election"("p_team_id" "uuid", "p_candidate_team_member_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."sync_scheduled_match_counterpart"("p_scheduled_match_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."sync_scheduled_match_counterpart"("p_scheduled_match_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."sync_team_player_frame_default_to_assignments"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."sync_team_player_frame_default_to_assignments"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."sync_team_presidents_to_active_squads"("p_team_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."sync_team_presidents_to_active_squads"("p_team_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."sync_team_presidents_to_active_squads_from_role"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."sync_team_presidents_to_active_squads_from_role"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."sync_team_presidents_to_active_squads_from_squad"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."sync_team_presidents_to_active_squads_from_squad"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."touch_updated_at"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."touch_updated_at"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."trg_recalculate_player_profile_completeness"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."trg_recalculate_player_profile_completeness"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."trg_recalculate_player_profile_completeness_from_players"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."trg_recalculate_player_profile_completeness_from_players"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."update_current_person_gender"("p_gender" "public"."person_gender") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_current_person_gender"("p_gender" "public"."person_gender") TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_current_person_gender"("p_gender" "public"."person_gender") TO "service_role";



REVOKE ALL ON FUNCTION "public"."update_my_player_declared_profile"("p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_my_player_declared_profile"("p_payload" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_my_player_declared_profile"("p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."update_scheduled_match"("p_scheduled_match_id" "uuid", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_scheduled_match"("p_scheduled_match_id" "uuid", "p_payload" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_scheduled_match"("p_scheduled_match_id" "uuid", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."upsert_my_push_token"("p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."upsert_my_push_token"("p_payload" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."upsert_my_push_token"("p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."vote_team_presidency_election"("p_election_id" "uuid", "p_vote" "public"."team_presidency_election_vote") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."vote_team_presidency_election"("p_election_id" "uuid", "p_vote" "public"."team_presidency_election_vote") TO "authenticated";
GRANT ALL ON FUNCTION "public"."vote_team_presidency_election"("p_election_id" "uuid", "p_vote" "public"."team_presidency_election_vote") TO "service_role";
























GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."app_admins" TO "anon";
GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,MAINTAIN,UPDATE ON TABLE "public"."app_admins" TO "authenticated";
GRANT ALL ON TABLE "public"."app_admins" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."local_opponents" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."local_opponents" TO "authenticated";
GRANT ALL ON TABLE "public"."local_opponents" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."match_attendance_responses" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."match_attendance_responses" TO "authenticated";
GRANT ALL ON TABLE "public"."match_attendance_responses" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."match_events" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."match_events" TO "authenticated";
GRANT ALL ON TABLE "public"."match_events" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."match_opponent_players" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."match_opponent_players" TO "authenticated";
GRANT ALL ON TABLE "public"."match_opponent_players" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."match_players" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."match_players" TO "authenticated";
GRANT ALL ON TABLE "public"."match_players" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."match_players_positions" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."match_players_positions" TO "authenticated";
GRANT ALL ON TABLE "public"."match_players_positions" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."match_staff" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."match_staff" TO "authenticated";
GRANT ALL ON TABLE "public"."match_staff" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."matches" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."matches" TO "authenticated";
GRANT ALL ON TABLE "public"."matches" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."media_assets" TO "anon";
GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,MAINTAIN,UPDATE ON TABLE "public"."media_assets" TO "authenticated";
GRANT ALL ON TABLE "public"."media_assets" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."modality_positions" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."modality_positions" TO "authenticated";
GRANT ALL ON TABLE "public"."modality_positions" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."notification_push_outbox" TO "anon";
GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,MAINTAIN,UPDATE ON TABLE "public"."notification_push_outbox" TO "authenticated";
GRANT ALL ON TABLE "public"."notification_push_outbox" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."notifications" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN,UPDATE ON TABLE "public"."notifications" TO "authenticated";
GRANT ALL ON TABLE "public"."notifications" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."person_claim_merge_items" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."person_claim_merge_items" TO "authenticated";
GRANT ALL ON TABLE "public"."person_claim_merge_items" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."person_claim_merges" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."person_claim_merges" TO "authenticated";
GRANT ALL ON TABLE "public"."person_claim_merges" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."person_claim_request_notifications" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."person_claim_request_notifications" TO "authenticated";
GRANT ALL ON TABLE "public"."person_claim_request_notifications" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."person_claim_requests" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."person_claim_requests" TO "authenticated";
GRANT ALL ON TABLE "public"."person_claim_requests" TO "service_role";



GRANT REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."person_social_connections" TO "anon";
GRANT REFERENCES,DELETE,TRIGGER,MAINTAIN ON TABLE "public"."person_social_connections" TO "authenticated";
GRANT ALL ON TABLE "public"."person_social_connections" TO "service_role";



GRANT SELECT("id") ON TABLE "public"."person_social_connections" TO "authenticated";



GRANT SELECT("person_id"),INSERT("person_id"),UPDATE("person_id") ON TABLE "public"."person_social_connections" TO "authenticated";



GRANT SELECT("platform"),INSERT("platform"),UPDATE("platform") ON TABLE "public"."person_social_connections" TO "authenticated";



GRANT SELECT("handle"),INSERT("handle"),UPDATE("handle") ON TABLE "public"."person_social_connections" TO "authenticated";



GRANT SELECT("channel_url"),INSERT("channel_url"),UPDATE("channel_url") ON TABLE "public"."person_social_connections" TO "authenticated";



GRANT SELECT("connection_status"),INSERT("connection_status"),UPDATE("connection_status") ON TABLE "public"."person_social_connections" TO "authenticated";



GRANT SELECT("is_visible"),INSERT("is_visible"),UPDATE("is_visible") ON TABLE "public"."person_social_connections" TO "authenticated";



GRANT SELECT("display_order"),INSERT("display_order"),UPDATE("display_order") ON TABLE "public"."person_social_connections" TO "authenticated";



GRANT SELECT("last_validated_at"),INSERT("last_validated_at"),UPDATE("last_validated_at") ON TABLE "public"."person_social_connections" TO "authenticated";



GRANT SELECT("external_account_id"),INSERT("external_account_id"),UPDATE("external_account_id") ON TABLE "public"."person_social_connections" TO "authenticated";



GRANT SELECT("token_expires_at"),INSERT("token_expires_at"),UPDATE("token_expires_at") ON TABLE "public"."person_social_connections" TO "authenticated";



GRANT SELECT("created_by_user_id"),INSERT("created_by_user_id"),UPDATE("created_by_user_id") ON TABLE "public"."person_social_connections" TO "authenticated";



GRANT SELECT("created_at") ON TABLE "public"."person_social_connections" TO "authenticated";



GRANT SELECT("updated_at") ON TABLE "public"."person_social_connections" TO "authenticated";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."persons" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."persons" TO "authenticated";
GRANT ALL ON TABLE "public"."persons" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."player_modalities" TO "anon";
GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,MAINTAIN,UPDATE ON TABLE "public"."player_modalities" TO "authenticated";
GRANT ALL ON TABLE "public"."player_modalities" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."player_positions" TO "anon";
GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,MAINTAIN,UPDATE ON TABLE "public"."player_positions" TO "authenticated";
GRANT ALL ON TABLE "public"."player_positions" TO "service_role";



GRANT REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."players" TO "anon";
GRANT REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."players" TO "authenticated";
GRANT ALL ON TABLE "public"."players" TO "service_role";



GRANT SELECT("id") ON TABLE "public"."players" TO "authenticated";



GRANT SELECT("person_id") ON TABLE "public"."players" TO "authenticated";



GRANT SELECT("dominant_foot") ON TABLE "public"."players" TO "authenticated";



GRANT SELECT("profile_completeness_status") ON TABLE "public"."players" TO "authenticated";



GRANT SELECT("created_at") ON TABLE "public"."players" TO "authenticated";



GRANT SELECT("updated_at") ON TABLE "public"."players" TO "authenticated";



GRANT SELECT("merge_status") ON TABLE "public"."players" TO "authenticated";



GRANT SELECT("merged_into_player_id") ON TABLE "public"."players" TO "authenticated";



GRANT SELECT("merged_at") ON TABLE "public"."players" TO "authenticated";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."scheduled_matches" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."scheduled_matches" TO "authenticated";
GRANT ALL ON TABLE "public"."scheduled_matches" TO "service_role";



GRANT ALL ON TABLE "public"."social_connection_secrets" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_contact_squads" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_contact_squads" TO "authenticated";
GRANT ALL ON TABLE "public"."team_contact_squads" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_contacts" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_contacts" TO "authenticated";
GRANT ALL ON TABLE "public"."team_contacts" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_join_requests" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_join_requests" TO "authenticated";
GRANT ALL ON TABLE "public"."team_join_requests" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_members" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_members" TO "authenticated";
GRANT ALL ON TABLE "public"."team_members" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_modalities" TO "anon";
GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,MAINTAIN,UPDATE ON TABLE "public"."team_modalities" TO "authenticated";
GRANT ALL ON TABLE "public"."team_modalities" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_player_frame_defaults" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_player_frame_defaults" TO "authenticated";
GRANT ALL ON TABLE "public"."team_player_frame_defaults" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_players" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_players" TO "authenticated";
GRANT ALL ON TABLE "public"."team_players" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_presidency_election_votes" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_presidency_election_votes" TO "authenticated";
GRANT ALL ON TABLE "public"."team_presidency_election_votes" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_presidency_elections" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_presidency_elections" TO "authenticated";
GRANT ALL ON TABLE "public"."team_presidency_elections" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_settings" TO "anon";
GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,MAINTAIN,UPDATE ON TABLE "public"."team_settings" TO "authenticated";
GRANT ALL ON TABLE "public"."team_settings" TO "service_role";



GRANT REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_social_connections" TO "anon";
GRANT REFERENCES,DELETE,TRIGGER,MAINTAIN ON TABLE "public"."team_social_connections" TO "authenticated";
GRANT ALL ON TABLE "public"."team_social_connections" TO "service_role";



GRANT SELECT("id") ON TABLE "public"."team_social_connections" TO "authenticated";



GRANT SELECT("team_id"),INSERT("team_id"),UPDATE("team_id") ON TABLE "public"."team_social_connections" TO "authenticated";



GRANT SELECT("platform"),INSERT("platform"),UPDATE("platform") ON TABLE "public"."team_social_connections" TO "authenticated";



GRANT SELECT("handle"),INSERT("handle"),UPDATE("handle") ON TABLE "public"."team_social_connections" TO "authenticated";



GRANT SELECT("channel_url"),INSERT("channel_url"),UPDATE("channel_url") ON TABLE "public"."team_social_connections" TO "authenticated";



GRANT SELECT("connection_status"),INSERT("connection_status"),UPDATE("connection_status") ON TABLE "public"."team_social_connections" TO "authenticated";



GRANT SELECT("external_account_id"),INSERT("external_account_id"),UPDATE("external_account_id") ON TABLE "public"."team_social_connections" TO "authenticated";



GRANT SELECT("token_expires_at"),INSERT("token_expires_at"),UPDATE("token_expires_at") ON TABLE "public"."team_social_connections" TO "authenticated";



GRANT SELECT("publish_events_enabled"),INSERT("publish_events_enabled"),UPDATE("publish_events_enabled") ON TABLE "public"."team_social_connections" TO "authenticated";



GRANT SELECT("last_validated_at"),INSERT("last_validated_at"),UPDATE("last_validated_at") ON TABLE "public"."team_social_connections" TO "authenticated";



GRANT SELECT("last_publish_at") ON TABLE "public"."team_social_connections" TO "authenticated";



GRANT SELECT("created_by_user_id"),INSERT("created_by_user_id"),UPDATE("created_by_user_id") ON TABLE "public"."team_social_connections" TO "authenticated";



GRANT SELECT("created_at") ON TABLE "public"."team_social_connections" TO "authenticated";



GRANT SELECT("updated_at") ON TABLE "public"."team_social_connections" TO "authenticated";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_squad_player_frame_assignments" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_squad_player_frame_assignments" TO "authenticated";
GRANT ALL ON TABLE "public"."team_squad_player_frame_assignments" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_squad_player_frame_positions" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_squad_player_frame_positions" TO "authenticated";
GRANT ALL ON TABLE "public"."team_squad_player_frame_positions" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_squad_players" TO "anon";
GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,MAINTAIN,UPDATE ON TABLE "public"."team_squad_players" TO "authenticated";
GRANT ALL ON TABLE "public"."team_squad_players" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_squad_staff_assignments" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_squad_staff_assignments" TO "authenticated";
GRANT ALL ON TABLE "public"."team_squad_staff_assignments" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_squad_staff_frame_assignments" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_squad_staff_frame_assignments" TO "authenticated";
GRANT ALL ON TABLE "public"."team_squad_staff_frame_assignments" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_squads" TO "anon";
GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,MAINTAIN,UPDATE ON TABLE "public"."team_squads" TO "authenticated";
GRANT ALL ON TABLE "public"."team_squads" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."team_view_preferences" TO "anon";
GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,MAINTAIN,UPDATE ON TABLE "public"."team_view_preferences" TO "authenticated";
GRANT ALL ON TABLE "public"."team_view_preferences" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."teams" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN,UPDATE ON TABLE "public"."teams" TO "authenticated";
GRANT ALL ON TABLE "public"."teams" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."user_preferences" TO "anon";
GRANT SELECT,INSERT,REFERENCES,TRIGGER,MAINTAIN,UPDATE ON TABLE "public"."user_preferences" TO "authenticated";
GRANT ALL ON TABLE "public"."user_preferences" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."user_push_tokens" TO "anon";
GRANT SELECT,INSERT,REFERENCES,TRIGGER,MAINTAIN,UPDATE ON TABLE "public"."user_push_tokens" TO "authenticated";
GRANT ALL ON TABLE "public"."user_push_tokens" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."user_team_roles" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."user_team_roles" TO "authenticated";
GRANT ALL ON TABLE "public"."user_team_roles" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."users" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."users" TO "authenticated";
GRANT ALL ON TABLE "public"."users" TO "service_role";



GRANT UPDATE("avatar_url") ON TABLE "public"."users" TO "authenticated";



GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLE "public"."venues" TO "anon";
GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,MAINTAIN,UPDATE ON TABLE "public"."venues" TO "authenticated";
GRANT ALL ON TABLE "public"."venues" TO "service_role";









ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT SELECT,REFERENCES,TRIGGER,MAINTAIN ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,MAINTAIN,UPDATE ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";



































