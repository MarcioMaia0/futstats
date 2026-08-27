create or replace function public.person_claim_restore_record_from_json(
  p_table_name text,
  p_record_id uuid,
  p_row jsonb
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  affected_count integer := 0;
  set_clause text;
begin
  if p_record_id is null or p_row is null or jsonb_typeof(p_row) <> 'object' then
    return 0;
  end if;

  if not public.person_claim_table_exists(p_table_name) then
    return 0;
  end if;

  if not public.person_claim_column_exists(p_table_name, 'id') then
    return 0;
  end if;

  select string_agg(format('%I = restored.%I', c.column_name, c.column_name), ', ')
  into set_clause
  from information_schema.columns c
  where c.table_schema = 'public'
    and c.table_name = p_table_name
    and c.column_name <> 'id'
    and p_row ? c.column_name;

  if set_clause is null then
    return 0;
  end if;

  execute format(
    'with restored as (
       select *
       from jsonb_populate_record(null::public.%I, $1)
     )
     update public.%I target
     set %s
     from restored
     where target.id = $2',
    p_table_name,
    p_table_name,
    set_clause
  )
  using p_row, p_record_id;

  get diagnostics affected_count = row_count;
  return affected_count;
end;
$$;

revoke execute on function public.person_claim_restore_record_from_json(text, uuid, jsonb)
from public, anon, authenticated;

create or replace function public.person_claim_restore_column_from_json(
  p_table_name text,
  p_record_id uuid,
  p_column_name text,
  p_value jsonb
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  affected_count integer := 0;
begin
  if p_record_id is null or p_column_name is null then
    return 0;
  end if;

  if not public.person_claim_table_exists(p_table_name) then
    return 0;
  end if;

  if not public.person_claim_column_exists(p_table_name, 'id')
    or not public.person_claim_column_exists(p_table_name, p_column_name)
  then
    return 0;
  end if;

  execute format(
    'update public.%I target
     set %I = (
       select restored.%I
       from jsonb_populate_record(null::public.%I, jsonb_build_object(%L, $1)) restored
     )
     where target.id = $2',
    p_table_name,
    p_column_name,
    p_column_name,
    p_table_name,
    p_column_name
  )
  using p_value, p_record_id;

  get diagnostics affected_count = row_count;
  return affected_count;
end;
$$;

revoke execute on function public.person_claim_restore_column_from_json(text, uuid, text, jsonb)
from public, anon, authenticated;

create or replace function public.person_claim_delete_record_from_audit(
  p_table_name text,
  p_record_id uuid,
  p_record_pk jsonb,
  p_new_value jsonb
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  affected_count integer := 0;
  predicate text;
  pk_payload jsonb;
begin
  if not public.person_claim_table_exists(p_table_name) then
    return 0;
  end if;

  if p_record_id is not null and public.person_claim_column_exists(p_table_name, 'id') then
    execute format('delete from public.%I where id = $1', p_table_name)
    using p_record_id;

    get diagnostics affected_count = row_count;
    return affected_count;
  end if;

  pk_payload := case
    when p_record_pk is not null and p_record_pk <> '{}'::jsonb then p_record_pk
    when p_new_value is not null and jsonb_typeof(p_new_value) = 'object' then p_new_value
    else '{}'::jsonb
  end;

  if pk_payload = '{}'::jsonb then
    return 0;
  end if;

  select string_agg(format('target.%I is not distinct from restored.%I', key, key), ' and ')
  into predicate
  from jsonb_object_keys(pk_payload) as key
  where public.person_claim_column_exists(p_table_name, key);

  if predicate is null then
    return 0;
  end if;

  execute format(
    'with restored as (
       select *
       from jsonb_populate_record(null::public.%I, $1)
     )
     delete from public.%I target
     using restored
     where %s',
    p_table_name,
    p_table_name,
    predicate
  )
  using pk_payload;

  get diagnostics affected_count = row_count;
  return affected_count;
end;
$$;

revoke execute on function public.person_claim_delete_record_from_audit(text, uuid, jsonb, jsonb)
from public, anon, authenticated;

create or replace function public.person_claim_insert_record_from_audit(
  p_table_name text,
  p_record_id uuid,
  p_old_value jsonb
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  affected_count integer := 0;
  payload jsonb;
begin
  if p_old_value is null or jsonb_typeof(p_old_value) <> 'object' then
    return 0;
  end if;

  if not public.person_claim_table_exists(p_table_name) then
    return 0;
  end if;

  payload := case
    when p_record_id is not null and not (p_old_value ? 'id') and public.person_claim_column_exists(p_table_name, 'id')
      then p_old_value || jsonb_build_object('id', p_record_id)
    else p_old_value
  end;

  execute format(
    'insert into public.%I
     select *
     from jsonb_populate_record(null::public.%I, $1)
     on conflict do nothing',
    p_table_name,
    p_table_name
  )
  using payload;

  get diagnostics affected_count = row_count;
  return affected_count;
end;
$$;

revoke execute on function public.person_claim_insert_record_from_audit(text, uuid, jsonb)
from public, anon, authenticated;

create or replace function public.revert_person_claim_merge(
  p_merge_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  merge_row public.person_claim_merges%rowtype;
  current_user_id uuid;
  item_record public.person_claim_merge_items%rowtype;
  reverted_items integer := 0;
  skipped_items integer := 0;
  affected_count integer := 0;
begin
  current_user_id := auth.uid();

  if current_user_id is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if p_reason is null or btrim(p_reason) = '' then
    raise exception 'ROLLBACK_REASON_REQUIRED';
  end if;

  select * into merge_row
  from public.person_claim_merges
  where id = p_merge_id
  for update;

  if merge_row.id is null then
    raise exception 'PERSON_CLAIM_MERGE_NOT_FOUND';
  end if;

  if merge_row.status <> 'APPLIED' then
    raise exception 'PERSON_CLAIM_MERGE_NOT_APPLIED';
  end if;

  if not exists (
    select 1
    from public.user_team_roles utr
    where utr.user_id = current_user_id
      and utr.team_id = merge_row.team_id
      and utr.role = 'PRESIDENT'
      and utr.revoked_at is null
  ) and not exists (
    select 1
    from public.users u
    join public.team_members tm on tm.person_id = u.person_id
    join public.team_squad_staff_assignments tssa on tssa.team_member_id = tm.id
    join public.team_squads ts on ts.id = tssa.team_squad_id
    where u.id = current_user_id
      and tm.team_id = merge_row.team_id
      and tm.membership_status = 'ACTIVE'
      and ts.team_id = merge_row.team_id
      and ts.status = 'ACTIVE'
      and tssa.role = 'PRESIDENT'
      and tssa.status = 'ACTIVE'
  ) then
    raise exception 'ONLY_TEAM_PRESIDENT_CAN_REVERT_PERSON_CLAIM_MERGE';
  end if;

  for item_record in
    select *
    from public.person_claim_merge_items
    where merge_id = merge_row.id
      and reverted_at is null
      and table_name <> 'person_claim_merges'
    order by applied_at desc, id desc
    for update
  loop
    affected_count := 0;

    if item_record.operation in ('UPDATE', 'DEACTIVATE') then
      if item_record.old_value is not null and jsonb_typeof(item_record.old_value) = 'object' then
        affected_count := public.person_claim_restore_record_from_json(
          item_record.table_name,
          item_record.record_id,
          item_record.old_value
        );
      else
        affected_count := public.person_claim_restore_column_from_json(
          item_record.table_name,
          item_record.record_id,
          item_record.column_name,
          item_record.old_value
        );
      end if;
    elsif item_record.operation = 'INSERT' then
      affected_count := public.person_claim_delete_record_from_audit(
        item_record.table_name,
        item_record.record_id,
        item_record.record_pk,
        item_record.new_value
      );
    elsif item_record.operation = 'DELETE' then
      affected_count := public.person_claim_insert_record_from_audit(
        item_record.table_name,
        item_record.record_id,
        item_record.old_value
      );
    end if;

    if affected_count > 0 then
      reverted_items := reverted_items + 1;
    else
      skipped_items := skipped_items + 1;
    end if;

    update public.person_claim_merge_items
    set reverted_at = now()
    where id = item_record.id;
  end loop;

  update public.person_claim_merges
  set status = 'REVERTED',
      reverted_at = now(),
      reverted_by_user_id = current_user_id,
      rollback_reason = btrim(p_reason)
  where id = merge_row.id;

  return jsonb_build_object(
    'merge', jsonb_build_object(
      'id', merge_row.id,
      'status', 'REVERTED',
      'reverted_by_user_id', current_user_id
    ),
    'summary', jsonb_build_object(
      'reverted_items', reverted_items,
      'skipped_items', skipped_items
    )
  );
end;
$$;

revoke execute on function public.revert_person_claim_merge(uuid, text)
from public, anon;

grant execute on function public.revert_person_claim_merge(uuid, text)
to authenticated;
