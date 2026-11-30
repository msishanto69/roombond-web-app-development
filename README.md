# RoomBond

RoomBond is a campus room reservation app. Students submit booking requests; room administrators approve or reject them. Requested time slots are held against conflicts, and approved bookings can be checked in directly in RoomBond.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@roombond.test` | `Admin123!` |
| Student | `student@roombond.test` | `Student123!` |
| Student with pending requests | `student2@roombond.test` | `Student123!` |

These are shared demo credentials for testing only. Do not use them for real or sensitive data.

## Demo data

The connected Supabase project is seeded with 10 rooms and 15 bookings, including pending requests for the administrator approval flow. The `supabase/migrations/202611290001_booking_requests_and_demo_seed.sql` migration contains the database rules and repeatable seed data.
