create or replace function public.search_team_people_for_person_claim(
  p_team_id uuid,
  p_query text,
  p_limit integer default 20
)
returns table (
  person_id uuid,
  display_name text,
  full_name text,
  avatar_url text,
  has_linked_user boolean,
  is_operational boolean,
  player_id uuid,
  team_member_id uuid,
  team_player_id uuid
)
language sql
stable
security definer
set search_path = public
as $$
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

revoke execute on function public.search_team_people_for_person_claim(uuid, text, integer)
from public, anon;

grant execute on function public.search_team_people_for_person_claim(uuid, text, integer)
to authenticated;
