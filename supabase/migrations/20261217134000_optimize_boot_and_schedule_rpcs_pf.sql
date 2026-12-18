-- Performance lote P-F (diagnostico 2026-12-17, itens P7 e P3): RPCs do boot e da Agenda.
--
-- 1. bootstrap_current_user: o UPDATE em users so roda quando ha campo vazio a preencher.
--    Resultado identico; elimina uma escrita por boot do app. search_path ganha pg_temp (S7).
-- 2. get_team_scheduled_matches: LANGUAGE sql -> plpgsql com o MESMO corpo. Assinatura e
--    retorno iguais; o plano passa a ficar em cache por sessao do PostgREST.
--    Fora deste lote (decisao de produto): janela de datas/limite na Agenda.
--
-- Rollback: recriar as duas funcoes com a definicao anterior (pg_get_functiondef no
-- remoto antes de aplicar). Grants sao preservados pelo create or replace.

CREATE OR REPLACE FUNCTION public.bootstrap_current_user()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth', 'extensions', 'pg_temp'
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.get_team_scheduled_matches(p_team_id uuid, p_include_cancelled boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
$function$;
