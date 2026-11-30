create or replace function public.require_admin_provisioned_room_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if coalesce(new.raw_app_meta_data ->> 'roombond_admin_created', 'false') = 'true' then
    return new;
  end if;

  if lower(coalesce(new.email, '')) ~ '^[a-z0-9_-]{3,32}@roombond[.]test$'
     and lower(coalesce(new.raw_user_meta_data ->> 'student_id', '')) = split_part(lower(coalesce(new.email, '')), '@', 1)
     and char_length(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', ''))) between 2 and 120 then
    return new;
  end if;

  raise exception 'public_signup_disabled' using errcode = '42501';
end
$function$;
