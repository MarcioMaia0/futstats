alter table public.persons
  add column if not exists birth_date date;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'ck_persons_birth_date_not_future'
      and conrelid = 'public.persons'::regclass
  ) then
    alter table public.persons
      add constraint ck_persons_birth_date_not_future
      check (birth_date is null or birth_date <= current_date);
  end if;
end;
$$;

create or replace function public.save_current_user_profile_settings(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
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
$$;

revoke execute on function public.save_current_user_profile_settings(jsonb)
from public, anon;

grant execute on function public.save_current_user_profile_settings(jsonb)
to authenticated;
