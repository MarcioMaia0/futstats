revoke execute on function public.update_current_person_gender(public.person_gender) from public;
revoke execute on function public.update_current_person_gender(public.person_gender) from anon;
grant execute on function public.update_current_person_gender(public.person_gender) to authenticated;
