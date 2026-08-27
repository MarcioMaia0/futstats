create or replace function public.build_person_claim_person_snapshot(
  p_person_id uuid,
  p_user_id uuid default null
)
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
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

revoke execute on function public.build_person_claim_person_snapshot(uuid, uuid)
from public, anon, authenticated;

create or replace function public.get_person_claim_source_summary(
  p_team_member_id uuid
)
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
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

revoke execute on function public.get_person_claim_source_summary(uuid)
from public, anon, authenticated;

create or replace function public.create_person_claim_request(
  p_source_team_member_id uuid,
  p_source_team_player_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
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

revoke execute on function public.create_person_claim_request(uuid, uuid)
from public, anon;
grant execute on function public.create_person_claim_request(uuid, uuid)
to authenticated;

create or replace function public.cancel_person_claim_request(
  p_claim_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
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

revoke execute on function public.cancel_person_claim_request(uuid)
from public, anon;
grant execute on function public.cancel_person_claim_request(uuid)
to authenticated;

create or replace function public.reject_person_claim_request(
  p_claim_request_id uuid,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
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

revoke execute on function public.reject_person_claim_request(uuid, text)
from public, anon;
grant execute on function public.reject_person_claim_request(uuid, text)
to authenticated;

create or replace function public.get_my_person_claim_requests(
  p_include_resolved boolean default true
)
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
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

revoke execute on function public.get_my_person_claim_requests(boolean)
from public, anon;
grant execute on function public.get_my_person_claim_requests(boolean)
to authenticated;

create or replace function public.get_received_person_claim_requests(
  p_status public.person_claim_request_status default null
)
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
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
      'source_snapshot', pcr.source_snapshot,
      'notification_id', pcrn.notification_id,
      'recipient_role', pcrn.recipient_role
    )
    order by pcr.requested_at desc
  ), '[]'::jsonb)
  from public.person_claim_request_notifications pcrn
  join public.person_claim_requests pcr on pcr.id = pcrn.claim_request_id
  join public.teams t on t.id = pcr.team_id
  where pcrn.recipient_user_id = auth.uid()
    and (p_status is null or pcr.status = p_status);
$$;

revoke execute on function public.get_received_person_claim_requests(public.person_claim_request_status)
from public, anon;
grant execute on function public.get_received_person_claim_requests(public.person_claim_request_status)
to authenticated;

create or replace function public.get_person_claim_request_detail(
  p_claim_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
stable
as $$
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
        pcr.requester_user_id = auth.uid()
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
    'can_reject', pcr.status = 'PENDING' and exists (
      select 1
      from public.person_claim_request_notifications pcrn
      where pcrn.claim_request_id = pcr.id
        and pcrn.recipient_user_id = auth.uid()
    )
  ) into result_payload
  from public.person_claim_requests pcr
  join public.teams t on t.id = pcr.team_id
  where pcr.id = p_claim_request_id;

  return result_payload;
end;
$$;

revoke execute on function public.get_person_claim_request_detail(uuid)
from public, anon;
grant execute on function public.get_person_claim_request_detail(uuid)
to authenticated;
