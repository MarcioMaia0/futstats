create or replace function public.get_match_lineup(
  p_match_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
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

revoke execute on function public.get_match_lineup(uuid) from public, anon;
grant execute on function public.get_match_lineup(uuid) to authenticated;
