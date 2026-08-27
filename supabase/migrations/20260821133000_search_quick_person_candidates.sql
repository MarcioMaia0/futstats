create or replace function public.search_quick_person_candidates(
  p_team_id uuid,
  p_query text,
  p_limit integer default 8
)
returns table (
  id text,
  source text,
  person_id uuid,
  player_id uuid,
  team_member_id uuid,
  team_player_id uuid,
  display_name text,
  full_name text,
  nickname text,
  username text,
  gender public.person_gender,
  avatar_url text,
  default_shirt_number integer
)
language plpgsql
security definer
set search_path = public
as $$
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

revoke execute on function public.search_quick_person_candidates(uuid, text, integer)
from public, anon;

grant execute on function public.search_quick_person_candidates(uuid, text, integer)
to authenticated;
