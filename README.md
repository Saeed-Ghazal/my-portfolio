# Saeed Abdelwahab: portfolio

Personal portfolio built with Next.js, TypeScript and Tailwind CSS. See `SPEC.md` for the full plan.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Status

First release: the public page. Its content comes from Supabase when that is set up, and otherwise from the built-in copy in `src/lib/content.ts`. The contact form stores each message and emails it to the owner. The content and the messages are managed at `/admin`.

## Settings

Copy `.env.example` to `.env.local` and fill it in; the file explains each value. Without the database, its secret key, the rate limit secret, Turnstile and Resend the page works, but the contact form cannot send.

## Database

On an empty Supabase project, run the files in `supabase/migrations`, then `supabase/seed.sql`, in the SQL Editor. `npm run test:db` checks the access rules without a Supabase project.

## Admin dashboard

It is at `/admin`, and needs the two Supabase settings.

It shows the messages from the contact form, and edits the profile, projects, certificates, skills and links. What is saved appears on the site at once. An image that is replaced or deleted is gone for good, so keep the originals.

**Create the administrator, once per Supabase project:**

1. In Supabase, under Authentication, turn off "Allow new users to sign up".
2. Under Authentication > Users, add a user with a strong password, and confirm it automatically.
3. In the SQL Editor, with the address of that user:

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'you@example.com'
   returning user_id;
   ```

4. Sign in at `/admin` right away, connect an authenticator app, and then a second one on another device.

**A lost device:** sign in with the other one, and remove the lost one under Devices.

**All devices lost:** there is no way around the second factor in the dashboard. In the SQL Editor of the Supabase project, remove the devices and end every session, then sign in and connect a new device at once:

```sql
delete from auth.mfa_factors
where user_id in (select user_id from public.admins);
delete from auth.sessions
where user_id in (select user_id from public.admins);
```

Protect the Supabase account itself with a second factor too: whoever controls it controls the dashboard.
