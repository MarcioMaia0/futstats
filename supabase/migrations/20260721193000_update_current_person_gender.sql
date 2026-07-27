create or replace function public.update_current_person_gender(p_gender public.person_gender)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  person_payload jsonb;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if p_gender is null then
    raise exception 'PERSON_GENDER_REQUIRED';
  end if;

  update public.persons p
  set gender = p_gender,
      updated_at = now()
  from public.users u
  where u.id = auth.uid()
    and u.person_id = p.id
  returning to_jsonb(p)
  into person_payload;

  if person_payload is null then
    raise exception 'USER_BOOTSTRAP_REQUIRED';
  end if;

  return jsonb_build_object('person', person_payload);
end;
$$;

grant execute on function public.update_current_person_gender(public.person_gender) to authenticated;
