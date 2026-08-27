alter function public.save_team_roster_member_config(uuid, jsonb)
rename to save_team_roster_member_config_core_20260728_dominant_foot;

revoke execute on function public.save_team_roster_member_config_core_20260728_dominant_foot(uuid, jsonb)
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

revoke execute on function public.save_team_roster_member_config(uuid, jsonb)
from public, anon;

grant execute on function public.save_team_roster_member_config(uuid, jsonb)
to authenticated;

with active_staff_roles as (
  select distinct
    u.id as user_id,
    tm.team_id,
    tssa.role,
    tssa.created_by_user_id
  from public.team_squad_staff_assignments tssa
  join public.team_members tm on tm.id = tssa.team_member_id
  join public.users u on u.person_id = tm.person_id and u.deleted_at is null
  where tssa.status = 'ACTIVE'
    and tssa.role in ('DIRECTOR', 'PRESIDENT')
    and tm.membership_status = 'ACTIVE'
)
update public.user_team_roles utr
set revoked_at = null,
    updated_at = now()
from active_staff_roles asr
where utr.user_id = asr.user_id
  and utr.team_id = asr.team_id
  and utr.role = asr.role;

with users_with_management_role as (
  select distinct
    u.id as user_id,
    tm.team_id
  from public.team_squad_staff_assignments tssa
  join public.team_members tm on tm.id = tssa.team_member_id
  join public.users u on u.person_id = tm.person_id and u.deleted_at is null
  where tssa.status = 'ACTIVE'
    and tssa.role in ('DIRECTOR', 'PRESIDENT')
    and tm.membership_status = 'ACTIVE'
)
update public.user_team_roles utr
set revoked_at = coalesce(revoked_at, now()),
    updated_at = now()
from users_with_management_role umr
where utr.user_id = umr.user_id
  and utr.team_id = umr.team_id
  and utr.role = 'COMMITTEE'
  and utr.revoked_at is null;

with active_staff_roles as (
  select distinct
    u.id as user_id,
    tm.team_id,
    tssa.role,
    tssa.created_by_user_id
  from public.team_squad_staff_assignments tssa
  join public.team_members tm on tm.id = tssa.team_member_id
  join public.users u on u.person_id = tm.person_id and u.deleted_at is null
  where tssa.status = 'ACTIVE'
    and tssa.role in ('DIRECTOR', 'PRESIDENT')
    and tm.membership_status = 'ACTIVE'
)
insert into public.user_team_roles (
  user_id,
  team_id,
  role,
  granted_by_user_id
)
select
  asr.user_id,
  asr.team_id,
  asr.role,
  asr.created_by_user_id
from active_staff_roles asr
where not exists (
  select 1
  from public.user_team_roles utr
  where utr.user_id = asr.user_id
    and utr.team_id = asr.team_id
    and utr.role = asr.role
    and utr.revoked_at is null
);
