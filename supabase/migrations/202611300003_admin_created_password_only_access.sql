alter table public.profiles
  add column if not exists provisioned_by_admin boolean not null default false;

update public.profiles
set provisioned_by_admin = true
where student_id is not null
   or email in ('admin@roombond.test', 'student@roombond.test', 'student2@roombond.test');

create or replace function public.require_admin_provisioned_room_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if coalesce(new.raw_app_meta_data ->> 'roombond_admin_created', 'false') <> 'true' then
    raise exception 'public_signup_disabled' using errcode = '42501';
  end if;

  return new;
end
$function$;

drop trigger if exists room_users_require_admin_provisioning on auth.users;
create trigger room_users_require_admin_provisioning
before insert on auth.users
for each row execute function public.require_admin_provisioned_room_user();

create or replace function public.prevent_profile_provisioning_flag_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if old.provisioned_by_admin is distinct from new.provisioned_by_admin
     and auth.role() is distinct from 'service_role'
     and not public.is_room_admin() then
    raise exception 'profile_provisioning_flag_is_admin_managed' using errcode = '42501';
  end if;

  return new;
end
$function$;

drop trigger if exists profiles_provisioning_flag_immutable on public.profiles;
create trigger profiles_provisioning_flag_immutable
before update on public.profiles
for each row execute function public.prevent_profile_provisioning_flag_change();

create or replace function public.is_roombond_authorized_password_session()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select coalesce((auth.jwt() -> 'amr' -> 0 ->> 'method') = 'password', false)
    and exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.provisioned_by_admin
    );
$function$;

revoke all on function public.is_roombond_authorized_password_session() from public;
grant execute on function public.is_roombond_authorized_password_session() to authenticated;

create or replace function public.is_room_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select public.is_roombond_authorized_password_session()
    and exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.role = 'admin'
    );
$function$;

drop policy if exists bookings_insert on public.bookings;
create policy bookings_insert on public.bookings
for insert to authenticated
with check (user_id = auth.uid() and public.is_roombond_authorized_password_session());

drop policy if exists bookings_read on public.bookings;
create policy bookings_read on public.bookings
for select to authenticated
using (((user_id = auth.uid()) or public.is_room_admin()) and public.is_roombond_authorized_password_session());

drop policy if exists bookings_admin_update on public.bookings;
create policy bookings_admin_update on public.bookings
for update to authenticated
using (public.is_room_admin())
with check (public.is_room_admin());

drop policy if exists check_ins_add on public.check_ins;
create policy check_ins_add on public.check_ins
for insert to authenticated
with check (
  public.is_roombond_authorized_password_session()
  and exists (
    select 1
    from public.bookings b
    where b.id = check_ins.booking_id
      and b.user_id = auth.uid()
      and b.status = 'checked-in'
  )
);

drop policy if exists check_ins_read on public.check_ins;
create policy check_ins_read on public.check_ins
for select to authenticated
using (
  public.is_roombond_authorized_password_session()
  and exists (
    select 1
    from public.bookings b
    where b.id = check_ins.booking_id
      and ((b.user_id = auth.uid()) or public.is_room_admin())
  )
);

drop policy if exists profiles_admin_write on public.profiles;
create policy profiles_admin_write on public.profiles
for all to authenticated
using (public.is_room_admin())
with check (public.is_room_admin());

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles
for select to authenticated
using (((id = auth.uid()) or public.is_room_admin()) and public.is_roombond_authorized_password_session());

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
for update to authenticated
using (id = auth.uid() and public.is_roombond_authorized_password_session())
with check (id = auth.uid() and role = 'student' and public.is_roombond_authorized_password_session());

drop policy if exists rooms_admin_write on public.rooms;
create policy rooms_admin_write on public.rooms
for all to authenticated
using (public.is_room_admin())
with check (public.is_room_admin());

drop policy if exists rooms_read on public.rooms;
create policy rooms_read on public.rooms
for select to public
using (is_active or public.is_room_admin());

drop policy if exists waitlist_admin_update on public.waitlist;
create policy waitlist_admin_update on public.waitlist
for update to authenticated
using (public.is_room_admin())
with check (public.is_room_admin());

drop policy if exists waitlist_read on public.waitlist;
create policy waitlist_read on public.waitlist
for select to authenticated
using (((user_id = auth.uid()) or public.is_room_admin()) and public.is_roombond_authorized_password_session());

create or replace function public.join_room_waitlist(
  p_room_id uuid,
  p_date date,
  p_start time without time zone,
  p_end time without time zone
)
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare
  pos integer;
begin
  if auth.uid() is null
     or not public.is_roombond_authorized_password_session()
     or p_end <= p_start
     or p_start < time '08:00'
     or p_end > time '20:00' then
    raise exception 'invalid_waitlist_request';
  end if;

  if exists (
    select 1
    from public.waitlist
    where room_id = p_room_id
      and user_id = auth.uid()
      and booking_date = p_date
      and start_time = p_start
      and end_time = p_end
      and status = 'waiting'
  ) then
    raise exception 'already_waitlisted';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_room_id::text || p_date::text || p_start::text || p_end::text, 0));

  select coalesce(max(position), 0) + 1 into pos
  from public.waitlist
  where room_id = p_room_id
    and booking_date = p_date
    and start_time < p_end
    and end_time > p_start
    and status = 'waiting';

  insert into public.waitlist(room_id, user_id, booking_date, start_time, end_time, position)
  values (p_room_id, auth.uid(), p_date, p_start, p_end, pos);

  return pos;
end
$function$;
