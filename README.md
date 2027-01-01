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

## Backup

Supabase's free plan makes no backups. Make one before every larger change, and once a month:

```bash
npm run backup
```

It asks for the admin's sign-in and writes a new folder to `my-portfolio-backups` in your user folder. It holds the content, the messages and the uploaded images. Messages are private: never put a backup in this repository or in a shared place. Keep a second copy on another disk.

**Restore**, into the same project or an empty one:

1. In an empty project, run the files in `supabase/migrations` in the SQL Editor, in order, and create the administrator as above. Leave out `supabase/seed.sql`.
2. In the SQL Editor, run `restore.sql` from the backup's folder. It replaces all content and messages.
3. With the project's two public values in `.env.live`, put the images back:

   ```bash
   npm run restore:files -- "C:\path\to\the\backup"
   ```

The site shows the restored content within five minutes.

## Live site

The site runs on Vercel and is published by every push to `main`. It has its own Supabase project, apart from the one for local work.

- `.env.live` holds the values of the live project, and `.env.local` those of the test project. Git ignores both. The variables of `.env.live` are also set in Vercel, for Production only.
- `npm run backup`, `npm run restore:files` and `npm run check:admin` use the live project. Add `-- --test` for the test project.
- `vercel.json` runs the server in Frankfurt, next to the database, and calls `/api/keep-alive` once a day, because Supabase pauses a free project after a week with little use. Supabase sends an email before it does.
