begin;

alter table public.bookings alter column user_id drop not null;
alter table public.bookings drop constraint bookings_user_id_fkey;
alter table public.bookings add constraint bookings_user_id_fkey
  foreign key (user_id) references public.profiles(id) on delete set null;

alter table public.waitlist alter column user_id drop not null;
alter table public.waitlist drop constraint waitlist_user_id_fkey;
alter table public.waitlist add constraint waitlist_user_id_fkey
  foreign key (user_id) references public.profiles(id) on delete set null;

commit;
