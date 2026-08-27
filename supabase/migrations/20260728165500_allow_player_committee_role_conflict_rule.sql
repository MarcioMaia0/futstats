create or replace function public.prevent_invalid_active_role_conflicts()
returns trigger
language plpgsql
as $$
declare
  has_director boolean;
  has_president boolean;
  has_committee boolean;
begin
  if new.revoked_at is not null then
    return new;
  end if;

  select exists (
    select 1 from public.user_team_roles r
    where r.user_id = new.user_id
      and r.team_id = new.team_id
      and r.role = 'DIRECTOR'
      and r.revoked_at is null
      and r.id <> new.id
  ) into has_director;

  select exists (
    select 1 from public.user_team_roles r
    where r.user_id = new.user_id
      and r.team_id = new.team_id
      and r.role = 'PRESIDENT'
      and r.revoked_at is null
      and r.id <> new.id
  ) into has_president;

  select exists (
    select 1 from public.user_team_roles r
    where r.user_id = new.user_id
      and r.team_id = new.team_id
      and r.role = 'COMMITTEE'
      and r.revoked_at is null
      and r.id <> new.id
  ) into has_committee;

  if new.role = 'DIRECTOR' and (has_president or has_committee) then
    raise exception 'TEAM_ROLE_CONFLICT';
  end if;

  if new.role = 'PRESIDENT' and (has_director or has_committee) then
    raise exception 'TEAM_ROLE_CONFLICT';
  end if;

  if new.role = 'COMMITTEE' and (has_director or has_president) then
    raise exception 'TEAM_ROLE_CONFLICT';
  end if;

  return new;
end;
$$;
