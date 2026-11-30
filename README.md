# RoomBond

RoomBond is a campus room reservation app for finding and booking university spaces.

**Live site:** [hackstorm.shanto.bond](https://hackstorm.shanto.bond)

## Demo access

The live environment has administrator and student demo accounts. Current usernames and passwords are shared privately with authorized demo participants; they are intentionally not stored in this repository. Do not commit live credentials or use demo accounts for sensitive data.

## Demo data

The live demo is seeded with **10 rooms, 15+ bookings, and 6+ users**, including pending bookings for demonstrating the approval flow.

## Booking flow

1. Students submit a booking request.
2. An administrator approves or rejects the request.
3. Approved bookings can be checked in directly in RoomBond—there is no QR code or check-in code.
4. Students can cancel their bookings from **My Bookings**.

Booking time fields accept slots throughout the day. Overlapping bookings are blocked at the database level, including pending requests.

## Features

- **Live floor map** with room availability.
- **Smart Room Finder** filters spaces by purpose, capacity, and facilities.
- **My Bookings** tabs for Pending, Approved, Completed, Cancelled, and Rejected bookings.
- **Waitlist auto-promotion** when a slot becomes available.
- **No-show handling:** releases the slot and deducts 10 Trust Score points.
- **Monthly report** for room and booking activity.
- Bangladesh-local dates and times using **Asia/Dhaka**.
- Admin tools for managing rooms, bookings, users, and audit logs.

## Security

- Role-based access control protects `/admin`; only administrators can access the admin panel and its privileged actions.
- There is no public signup. Administrators create user accounts.
- Supabase Auth handles password hashing and JWT-backed sessions.
- Booking overlap checks are enforced in the database, including for pending bookings.
- Administrative actions are recorded in an audit log.
- Never expose the Supabase service-role/secret key to browser code or commit it to Git.

## Run locally

Prerequisites: Node.js and pnpm. Connect the app to an authorized Supabase project with the RoomBond schema and seed data.

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Create `.env.local` in the project root and set the Supabase project URL and anon key:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=your-supabase-project-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```

   For local admin user-management and login flows, also set a server-only `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_SECRET_KEY`). Never prefix this secret with `NEXT_PUBLIC_` or commit `.env.local`.

3. Start the development server:

   ```bash
   pnpm dev
   ```

4. Open [http://localhost:3000](http://localhost:3000).

## Eight-step demo walkthrough

1. Open the [live site](https://hackstorm.shanto.bond) and sign in with a student demo account shared through the private demo channel.
2. Explore the live floor map and switch floors to review room availability.
3. Use **Smart Room Finder** to filter by purpose, attendee count, and facilities.
4. Choose a date and a time slot, then submit a booking request.
5. Open **My Bookings** to confirm the request appears under Pending; review the Pending, Approved, Completed, Cancelled, and Rejected tabs, and cancel a booking there.
6. Sign in with the privately shared administrator demo account and open `/admin`; review the pending request and approve or reject it.
7. From the admin workflow, check in an approved booking directly (no QR or code). Demonstrate a no-show to see the slot released and Trust Score reduced by 10; a freed slot can also trigger waitlist auto-promotion.
8. Open **Monthly Report** to review usage and participation in Bangladesh time (Asia/Dhaka).
