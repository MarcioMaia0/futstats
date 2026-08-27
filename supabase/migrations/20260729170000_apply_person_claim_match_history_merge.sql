create or replace function public.person_claim_table_exists(
  p_table_name text
)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select to_regclass('public.' || p_table_name) is not null;
$$;

revoke execute on function public.person_claim_table_exists(text)
from public, anon, authenticated;

create or replace function public.person_claim_column_exists(
  p_table_name text,
  p_column_name text
)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = p_table_name
      and column_name = p_column_name
  );
$$;

revoke execute on function public.person_claim_column_exists(text, text)
from public, anon, authenticated;

create or replace function public.person_claim_repoint_uuid_column(
  p_merge_id uuid,
  p_table_name text,
  p_column_name text,
  p_source_id uuid,
  p_target_id uuid
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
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
$$;

revoke execute on function public.person_claim_repoint_uuid_column(uuid, text, text, uuid, uuid)
from public, anon, authenticated;

create or replace function public.apply_person_claim_match_history_merge(
  p_merge_id uuid,
  p_source_person_id uuid,
  p_target_person_id uuid,
  p_source_player_id uuid,
  p_target_player_id uuid,
  p_source_team_member_id uuid,
  p_target_team_member_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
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
$$;

revoke execute on function public.apply_person_claim_match_history_merge(
  uuid,
  uuid,
  uuid,
  uuid,
  uuid,
  uuid,
  uuid
)
from public, anon, authenticated;

create or replace function public.apply_person_claim_match_history_merge_from_row()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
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

revoke execute on function public.apply_person_claim_match_history_merge_from_row()
from public, anon, authenticated;

drop trigger if exists trg_person_claim_merges_apply_match_history on public.person_claim_merges;
create trigger trg_person_claim_merges_apply_match_history
after insert on public.person_claim_merges
for each row
execute function public.apply_person_claim_match_history_merge_from_row();
