update public.bookings as b
set purpose = 'Study'
from public.rooms as r, public.profiles as p
where b.room_id = r.id
  and b.user_id = p.id
  and r.name = 'Library Study Room 2'
  and p.email = 'student@roombond.test'
  and b.booking_date = date '2026-11-30'
  and b.start_time = time '10:00'
  and b.end_time = time '10:30'
  and b.purpose = 'পড়াশোনা';
