begin;

alter table public.bookings
  alter column status set default 'requested',
  alter column qr_code drop default,
  alter column qr_code drop not null;

alter table public.bookings drop constraint if exists bookings_no_overlap;
alter table public.bookings drop constraint if exists bookings_status_check;
alter table public.bookings
  add constraint bookings_status_check
  check (status in ('requested', 'confirmed', 'checked-in', 'completed', 'cancelled', 'rejected', 'no-show'));
alter table public.bookings
  add constraint bookings_no_overlap
  exclude using gist (
    room_id with =,
    tsrange((booking_date + start_time), (booking_date + end_time), '[)') with &&
  ) where (status in ('requested', 'confirmed', 'checked-in'));

update public.bookings
set qr_code = null
where status not in ('confirmed', 'checked-in', 'completed');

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
    new.qr_code := null;
    new.created_at := now();
  else
    if new.status = 'confirmed' then
      if old.status is distinct from 'confirmed' or new.qr_code is null then
        new.qr_code := encode(extensions.gen_random_bytes(24), 'hex');
      end if;
    elsif new.status in ('checked-in', 'completed') then
      new.qr_code := coalesce(new.qr_code, old.qr_code);
    else
      new.qr_code := null;
    end if;
  end if;

  return new;
end
$function$;

drop trigger if exists bookings_validate on public.bookings;
create trigger bookings_validate
before insert or update on public.bookings
for each row execute function public.enforce_room_booking();

create or replace function public.get_room_availability(
  p_date date,
  p_start time without time zone,
  p_end time without time zone
)
returns table(room_id uuid, is_booked boolean)
language sql
stable
security definer
set search_path to ''
as $function$
  select r.id,
    exists (
      select 1
      from public.bookings b
      where b.room_id = r.id
        and b.booking_date = p_date
        and b.start_time < p_end
        and b.end_time > p_start
        and b.status in ('requested', 'confirmed', 'checked-in')
    )
  from public.rooms r
  where r.is_active
$function$;

create or replace function public.cancel_room_booking(p_booking_id uuid)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
  booking public.bookings%rowtype;
begin
  update public.bookings
  set status = 'cancelled'
  where id = p_booking_id
    and status in ('requested', 'confirmed')
    and (user_id = auth.uid() or public.is_room_admin())
  returning * into booking;

  if not found then
    raise exception 'booking_not_cancellable';
  end if;

  insert into public.audit_logs(user_id, action, details)
  values (auth.uid(), 'cancel', jsonb_build_object('booking_id', booking.id));

  return true;
end
$function$;

create or replace function public.promote_room_waitlist()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  next_row public.waitlist%rowtype;
begin
  if old.status in ('requested', 'confirmed', 'checked-in')
    and new.status in ('cancelled', 'rejected', 'no-show', 'completed') then
    select * into next_row
    from public.waitlist w
    where w.room_id = new.room_id
      and w.booking_date = new.booking_date
      and w.start_time < new.end_time
      and w.end_time > new.start_time
      and w.status = 'waiting'
    order by w.position, w.created_at
    for update skip locked
    limit 1;

    if found then
      update public.waitlist set status = 'promoted' where id = next_row.id;
      insert into public.bookings(room_id, user_id, booking_date, start_time, end_time, purpose, members_count, status)
      select next_row.room_id, next_row.user_id, next_row.booking_date, next_row.start_time, next_row.end_time,
        'Waitlist promotion', 1, 'requested'
      where not exists (
        select 1 from public.bookings b
        where b.room_id = next_row.room_id
          and b.booking_date = next_row.booking_date
          and b.start_time < next_row.end_time
          and b.end_time > next_row.start_time
          and b.status in ('requested', 'confirmed', 'checked-in')
      );
    end if;
  end if;

  return new;
end
$function$;

insert into public.profiles (id, full_name, email, role)
select u.id,
  coalesce(nullif(u.raw_user_meta_data ->> 'full_name', ''), 'RoomBond demo user'),
  u.email,
  case when u.email = 'admin@roombond.test' then 'admin' else 'student' end
from auth.users u
where u.email in ('admin@roombond.test', 'student@roombond.test', 'student2@roombond.test')
on conflict (id) do update
set full_name = excluded.full_name,
    email = excluded.email,
    role = excluded.role;

insert into public.rooms (name, floor, capacity, facilities, purpose_tags)
values
  ('Group Study Room 302', 3, 12, array['Wi-Fi', 'Whiteboard', 'AC'], array['study', 'group-study']),
  ('Collaboration Room 401', 3, 18, array['Wi-Fi', 'Projector', 'AC'], array['project', 'meeting'])
on conflict (name) do nothing;

with requested_demo_bookings(room_name, booking_time) as (
  values
    ('Library Study Room 1', time '12:00'),
    ('Seminar Room A', time '13:00'),
    ('Group Study Room 302', time '14:00')
), candidates as (
  select r.id as room_id, p.id as user_id, current_date + 1 as booking_date,
    d.booking_time as start_time, d.booking_time + interval '30 minutes' as end_time
  from requested_demo_bookings d
  join public.rooms r on r.name = d.room_name and r.is_active
  join public.profiles p on p.email = 'student2@roombond.test'
)
insert into public.bookings (room_id, user_id, booking_date, start_time, end_time, purpose, members_count, status)
select c.room_id, c.user_id, c.booking_date, c.start_time, c.end_time,
  'Demo request awaiting admin approval', 2, 'requested'
from candidates c
where not exists (
  select 1 from public.bookings b
  where b.user_id = c.user_id
    and b.room_id = c.room_id
    and b.booking_date = c.booking_date
    and b.start_time = c.start_time
    and b.purpose = 'Demo request awaiting admin approval'
);

commit;
