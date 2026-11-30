begin;

create or replace function public.enforce_room_booking()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  active_count integer;
  room_capacity integer;
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null and new.user_id <> auth.uid() and not public.is_room_admin() then
      raise exception 'booking_owner_mismatch';
    end if;

    perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));

    select capacity into room_capacity
    from public.rooms
    where id = new.room_id and is_active;

    if room_capacity is null or new.members_count > room_capacity then
      raise exception 'room_capacity_exceeded';
    end if;

    if new.end_time <= new.start_time then
      raise exception 'invalid_booking_time';
    end if;

    if new.start_time < time '08:00' or new.end_time > time '20:00' then
      raise exception 'outside_booking_hours';
    end if;

    select count(*) into active_count
    from public.bookings
    where user_id = new.user_id
      and status in ('requested', 'confirmed', 'checked-in');

    if active_count >= 3 then
      raise exception 'active_booking_limit';
    end if;

    new.status := 'requested';
    new.created_at := now();
  end if;

  return new;
end
$function$;

alter table public.check_ins drop constraint if exists check_ins_method_check;
update public.check_ins set method = 'button' where method <> 'button';
alter table public.check_ins alter column method set default 'button';
alter table public.check_ins add constraint check_ins_method_check check (method = 'button');

create or replace function public.check_in_room_booking(p_booking_id uuid)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
  b public.bookings%rowtype;
begin
  update public.bookings
  set status = 'checked-in'
  where id = p_booking_id
    and user_id = auth.uid()
    and status = 'confirmed'
    and (now() at time zone 'Asia/Dhaka') between
      ((booking_date + start_time) - interval '15 minutes') and
      ((booking_date + start_time) + interval '15 minutes')
  returning * into b;

  if not found then
    raise exception 'check_in_window_closed';
  end if;

  insert into public.check_ins(booking_id, method) values (b.id, 'button');
  insert into public.audit_logs(user_id, action, details)
  values (auth.uid(), 'check-in', jsonb_build_object('booking_id', b.id, 'method', 'button'));
  return true;
end
$function$;

create or replace function public.complete_expired_room_bookings()
returns void
language sql
security definer
set search_path to ''
as $function$
  update public.bookings
  set status = 'completed'
  where status = 'checked-in'
    and ((booking_date + end_time) at time zone 'Asia/Dhaka') <= now();
$function$;

revoke all on function public.check_in_room_booking(uuid) from public, anon;
grant execute on function public.check_in_room_booking(uuid) to authenticated;
revoke all on function public.complete_expired_room_bookings() from public, anon;
grant execute on function public.complete_expired_room_bookings() to authenticated;

alter table public.bookings drop column if exists qr_code;

commit;
