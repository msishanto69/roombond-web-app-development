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
     or p_end <= p_start then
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

commit;
