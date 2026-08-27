create table if not exists public.team_contacts (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on update cascade on delete cascade,
  person_id uuid references public.persons(id) on update cascade on delete set null,
  user_id uuid references public.users(id) on update cascade on delete set null,
  display_name text not null,
  contact_phone text not null,
  contact_email text,
  notes text,
  status text not null default 'ACTIVE',
  created_by_user_id uuid references public.users(id) on update cascade on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ck_team_contacts_display_name_not_blank check (btrim(display_name) <> ''),
  constraint ck_team_contacts_contact_phone_not_blank check (btrim(contact_phone) <> ''),
  constraint ck_team_contacts_email_not_blank_when_present check (contact_email is null or btrim(contact_email) <> ''),
  constraint ck_team_contacts_status check (status in ('ACTIVE', 'ARCHIVED'))
);

create table if not exists public.team_contact_squads (
  id uuid primary key default gen_random_uuid(),
  team_contact_id uuid not null references public.team_contacts(id) on update cascade on delete cascade,
  team_squad_id uuid not null references public.team_squads(id) on update cascade on delete cascade,
  created_at timestamptz not null default now(),
  constraint uq_team_contact_squads_contact_squad unique (team_contact_id, team_squad_id)
);

drop trigger if exists trg_team_contacts_touch_updated_at on public.team_contacts;
create trigger trg_team_contacts_touch_updated_at
before update on public.team_contacts
for each row execute function public.touch_updated_at();

create index if not exists idx_team_contacts_team_id on public.team_contacts(team_id);
create index if not exists idx_team_contacts_person_id on public.team_contacts(person_id);
create index if not exists idx_team_contacts_user_id on public.team_contacts(user_id);
create index if not exists idx_team_contacts_status on public.team_contacts(status);
create index if not exists idx_team_contact_squads_contact_id on public.team_contact_squads(team_contact_id);
create index if not exists idx_team_contact_squads_squad_id on public.team_contact_squads(team_squad_id);

create or replace function public.ensure_team_contact_squad_same_team()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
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

revoke execute on function public.ensure_team_contact_squad_same_team() from public, anon, authenticated;

drop trigger if exists trg_team_contact_squads_same_team on public.team_contact_squads;
create trigger trg_team_contact_squads_same_team
before insert or update of team_contact_id, team_squad_id on public.team_contact_squads
for each row execute function public.ensure_team_contact_squad_same_team();

alter table public.team_contacts enable row level security;
alter table public.team_contact_squads enable row level security;

drop policy if exists "Team members can read team contacts" on public.team_contacts;
create policy "Team members can read team contacts"
on public.team_contacts for select
using (public.is_team_member(team_id) or public.is_team_manager(team_id));

drop policy if exists "Team managers can manage team contacts" on public.team_contacts;
create policy "Team managers can manage team contacts"
on public.team_contacts for all
using (public.is_team_manager(team_id))
with check (public.is_team_manager(team_id));

drop policy if exists "Team members can read team contact squads" on public.team_contact_squads;
create policy "Team members can read team contact squads"
on public.team_contact_squads for select
using (
  exists (
    select 1
    from public.team_contacts tc
    where tc.id = team_contact_squads.team_contact_id
      and (public.is_team_member(tc.team_id) or public.is_team_manager(tc.team_id))
  )
);

drop policy if exists "Team managers can manage team contact squads" on public.team_contact_squads;
create policy "Team managers can manage team contact squads"
on public.team_contact_squads for all
using (
  exists (
    select 1
    from public.team_contacts tc
    where tc.id = team_contact_squads.team_contact_id
      and public.is_team_manager(tc.team_id)
  )
)
with check (
  exists (
    select 1
    from public.team_contacts tc
    where tc.id = team_contact_squads.team_contact_id
      and public.is_team_manager(tc.team_id)
  )
);

create or replace function public.search_team_contact_candidates(
  p_team_id uuid,
  p_query text
)
returns jsonb
language sql
security definer
set search_path = public, pg_temp
stable
as $$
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

create or replace function public.get_team_contacts(p_team_id uuid)
returns jsonb
language sql
security definer
set search_path = public, pg_temp
stable
as $$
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

create or replace function public.save_team_contact(
  p_team_id uuid,
  p_contact_id uuid,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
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

create or replace function public.archive_team_contact(
  p_team_id uuid,
  p_contact_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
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

revoke execute on function public.search_team_contact_candidates(uuid, text) from public, anon;
grant execute on function public.search_team_contact_candidates(uuid, text) to authenticated;

revoke execute on function public.get_team_contacts(uuid) from public, anon;
grant execute on function public.get_team_contacts(uuid) to authenticated;

revoke execute on function public.save_team_contact(uuid, uuid, jsonb) from public, anon;
grant execute on function public.save_team_contact(uuid, uuid, jsonb) to authenticated;

revoke execute on function public.archive_team_contact(uuid, uuid) from public, anon;
grant execute on function public.archive_team_contact(uuid, uuid) to authenticated;
