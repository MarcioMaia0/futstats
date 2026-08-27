create or replace function public.sync_team_presidents_to_active_squads(p_team_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  now_value timestamptz := now();
begin
  if p_team_id is null then
    return;
  end if;

  with active_presidents as (
    select
      tm.id as team_member_id,
      coalesce(utr.granted_by_user_id, utr.user_id) as created_by_user_id,
      coalesce(utr.granted_at, now_value) as assigned_at
    from public.user_team_roles utr
    join public.users u
      on u.id = utr.user_id
     and u.deleted_at is null
    join public.team_members tm
      on tm.team_id = utr.team_id
     and tm.person_id = u.person_id
     and tm.membership_status = 'ACTIVE'
     and tm.merge_status = 'ACTIVE'
    where utr.team_id = p_team_id
      and utr.role = 'PRESIDENT'
      and utr.revoked_at is null
  ),
  active_squads as (
    select id
    from public.team_squads
    where team_id = p_team_id
      and status = 'ACTIVE'
  )
  insert into public.team_squad_staff_assignments (
    team_squad_id,
    team_member_id,
    role,
    status,
    assigned_at,
    ended_at,
    created_by_user_id
  )
  select
    active_squads.id,
    active_presidents.team_member_id,
    'PRESIDENT',
    'ACTIVE',
    active_presidents.assigned_at,
    null,
    active_presidents.created_by_user_id
  from active_presidents
  cross join active_squads
  where not exists (
    select 1
    from public.team_squad_staff_assignments existing_assignment
    where existing_assignment.team_squad_id = active_squads.id
      and existing_assignment.team_member_id = active_presidents.team_member_id
      and existing_assignment.role = 'PRESIDENT'
      and existing_assignment.status = 'ACTIVE'
  );

  update public.team_squad_staff_assignments tssa
  set status = 'INACTIVE',
      ended_at = coalesce(tssa.ended_at, now_value),
      updated_at = now_value
  from public.team_squads ts
  where ts.id = tssa.team_squad_id
    and ts.team_id = p_team_id
    and tssa.role = 'PRESIDENT'
    and tssa.status = 'ACTIVE'
    and (
      ts.status <> 'ACTIVE'
      or not exists (
        select 1
        from public.user_team_roles utr
        join public.users u
          on u.id = utr.user_id
         and u.deleted_at is null
        join public.team_members tm
          on tm.team_id = utr.team_id
         and tm.person_id = u.person_id
         and tm.membership_status = 'ACTIVE'
         and tm.merge_status = 'ACTIVE'
        where utr.team_id = p_team_id
          and utr.role = 'PRESIDENT'
          and utr.revoked_at is null
          and tm.id = tssa.team_member_id
      )
    );
end;
$$;

revoke execute on function public.sync_team_presidents_to_active_squads(uuid)
from public, anon, authenticated;

create or replace function public.sync_team_presidents_to_active_squads_from_squad()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform public.sync_team_presidents_to_active_squads(coalesce(new.team_id, old.team_id));
  return null;
end;
$$;

revoke execute on function public.sync_team_presidents_to_active_squads_from_squad()
from public, anon, authenticated;

drop trigger if exists trg_team_squads_sync_presidents_to_staff_assignments on public.team_squads;
create trigger trg_team_squads_sync_presidents_to_staff_assignments
after insert or update of team_id, status on public.team_squads
for each row execute function public.sync_team_presidents_to_active_squads_from_squad();

create or replace function public.sync_team_presidents_to_active_squads_from_role()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'UPDATE' and old.team_id is distinct from new.team_id then
    perform public.sync_team_presidents_to_active_squads(old.team_id);
  end if;

  perform public.sync_team_presidents_to_active_squads(coalesce(new.team_id, old.team_id));
  return null;
end;
$$;

revoke execute on function public.sync_team_presidents_to_active_squads_from_role()
from public, anon, authenticated;

drop trigger if exists trg_user_team_roles_sync_presidents_to_staff_assignments on public.user_team_roles;
create trigger trg_user_team_roles_sync_presidents_to_staff_assignments
after insert or update of user_id, team_id, role, revoked_at on public.user_team_roles
for each row execute function public.sync_team_presidents_to_active_squads_from_role();

do $$
declare
  team_record record;
begin
  for team_record in
    select distinct team_id
    from public.user_team_roles
    where role = 'PRESIDENT'
  loop
    perform public.sync_team_presidents_to_active_squads(team_record.team_id);
  end loop;
end;
$$;
