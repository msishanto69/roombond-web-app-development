create or replace function public.prevent_profile_student_id_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.student_id is distinct from new.student_id
     and auth.uid() = old.id
     and auth.role() = 'authenticated' then
    raise exception 'Student ID cannot be changed by the account owner' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_student_id_immutable on public.profiles;

create trigger profiles_student_id_immutable
before update on public.profiles
for each row execute function public.prevent_profile_student_id_change();
