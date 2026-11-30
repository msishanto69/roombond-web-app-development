# RoomBond

RoomBond is a campus room reservation app. Students submit booking requests; room administrators approve or reject them. Requested time slots are held against conflicts, and approved bookings can be checked in directly in RoomBond.

## User accounts

Administrators can open **Admin Panel → Manage users** to add a user with a fixed Student ID username, full name, password, and Student or Admin role. New accounts are active immediately and can sign in with either their Student ID or email plus the password set by the administrator.

Students can open **Change Password** from the top navigation to set a new password. A Student ID is the permanent username and cannot be changed by the student. The dashboard and admin booking list display the user’s full name; booking rows show the Student ID with the full name directly beneath it.

## Test users

| Role | Username (Student ID) | Email | Password | Full name |
| --- | --- | --- | --- | --- |
| Admin | `admin9` | `admin@roombond.test` | `171479` | RoomBond Admin |
| Student | `252479038` | `252479038@roombond.test` | `shanto` | Md. Saiful Islam Shanto |
| Student | `2521710038` | `2521710038@roombond.test` | `diba123` | Diba Rani Deb Arpa |
| Legacy student | `RB-DEMO-001` | `student@roombond.test` | `Student123!` | RoomBond Student |

These credentials are shared test accounts for this environment only. Do not use them for real or sensitive data.

## Demo data

The connected Supabase project is seeded with 10 rooms and 15 bookings, including pending requests for the administrator approval flow. The `supabase/migrations/202611290001_booking_requests_and_demo_seed.sql` migration contains booking rules and repeatable seed data. The `supabase/migrations/202611300002_prevent_profile_student_id_changes.sql` migration prevents students from changing their own Student IDs.
