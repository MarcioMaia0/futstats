alter function public.save_team_roster_member_config(uuid, jsonb)
rename to save_team_roster_member_config_core_20260728_frame_jersey;

revoke execute on function public.save_team_roster_member_config_core_20260728_frame_jersey(uuid, jsonb)
from public, anon, authenticated;

create or replace function public.save_team_roster_member_config(
  p_team_member_id uuid,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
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

revoke execute on function public.save_team_roster_member_config(uuid, jsonb)
from public, anon;

grant execute on function public.save_team_roster_member_config(uuid, jsonb)
to authenticated;
