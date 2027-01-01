# CLAUDE.md

Personal portfolio for an AI Engineer: a public single page and a private admin dashboard.

Read `SPEC.md` before making changes. It is the source of truth for scope, schema, permissions, and phases.

## Current status

Phase 1 (public UI) is built and approved. The owner approved a first release before Phase 2: the public page, with a contact form that emails the owner through `/api/contact` (Turnstile, then Resend) and stores nothing until Phase 5. The certificates are real (source files in `references/Certificates`, never committed). The public address comes from `src/lib/site.ts`, security headers from `next.config.ts`.

Phase 2 (database) is built on the Supabase project `portfolio-test` and approved. Phase 3 (admin access) is built and proven on `portfolio-test` with the owner's account: on 2027-01-01 a password without the second factor could change, upload, and enroll nothing there. The same check passed on the live project on 2027-01-02. `supabase/migrations` holds the schema and access rules, `supabase/seed.sql` the owner's content. Both were run by hand in the SQL Editor, which does not record them: use `supabase migration repair` before the first `supabase db push`. `src/lib/site-content.ts` reads and caches the content; `src/lib/content.ts` holds its types and the built-in copy. `src/lib/auth.ts` holds the check that every admin page and action starts with, `requireAdmin()`; `src/proxy.ts` only renews the session and redirects.

Phase 4 (content management) is built and approved. It was tested against a local imitation of Supabase, and the owner uses it on `portfolio-test`. The migrations `set_order` and `more_social_links` were run there by hand too. `src/app/admin/(protected)/content-actions.ts` holds every change to the content, `src/lib/validation.ts` what the forms may save, `src/lib/storage.ts` the uploads. The portrait is the exception: the owner wants it in the code, so `src/images` holds it in two sizes made ahead (640 and 900 pixels wide, WebP) and the dashboard has no field for it. Its full-size source is `references/saeed-portrait.webp`.

Phase 5 (contact messages) is built and approved. The abuse tests ran against the local imitation; on `portfolio-test`, where the migration `contact_messages` was run by hand, the owner sent a message that was stored and arrived by email. It needs `SUPABASE_SECRET_KEY` and `RATE_LIMIT_SECRET` wherever the site runs: without them `/api/contact` refuses every message. `src/lib/supabase/privileged.ts` is the only file that uses the secret key. `src/app/admin/(protected)/message-actions.ts` holds what the admin can do with messages.

Phase 6 (review) is done and approved. On 2027-01-02 every admin action and page refused visitors, a password alone, other users, ended sessions and forged tokens; `portfolio-test` refused the same from outside; axe found no accessibility problem on any page. `npm run backup` and `npm run restore:files` copy and restore everything the dashboard manages; the owner's backup of `portfolio-test` was restored into an empty local copy and was identical. `scripts/admin-session.mjs` holds the sign-in that the scripts share. The sign-in page has no Turnstile on purpose: see section 8 of SPEC.md.

Phase 7 (deployment): published from `main` on 2027-01-02 with the owner's go-ahead. Checked from outside: the page reads the live project, the admin pages redirect to the sign-in, the daily call works, and no secret is in the browser files. `check:admin` passed on the live project. The owner still has to confirm a sign-in, an edit and a message on the live site. The live Supabase project is set up from the migrations and the owner's backup, not from `seed.sql`. Its values are in `.env.live` (ignored by Git) and in Vercel. The scripts use the live project unless they get `-- --test`. Every push to `main` goes live, so push only when the owner says so.

Update this section when the owner approves a phase.

## Working rules

- Work on one approved phase at a time. Do not start the next without the owner's approval.
- Explain the planned files and approach before implementing a phase.
- Do not change the stack or scope silently. Ask about consequential architecture or security decisions that `SPEC.md` does not cover.
- Prefer simple solutions. Do not add services or abstractions without a present need.
- Check current official documentation for Next.js, Supabase, Resend, Turnstile, and Vercel APIs.
- Run checks and report their actual results. Do not claim a security control works until its enforcement is tested.
- End each phase with changed files, commands run, test results, limitations, and the proposed next phase.
- Reply to the owner in Arabic. Write code, comments, and website content in English.

## Security rules

- Every admin page and mutation checks session, `admins` membership, and `aal2` on the server.
- RLS and Storage policies enforce the same membership and `aal2` checks.
- Admin operations use the user's session. The Supabase secret key is only for contact-form processing.
- Never expose, log, commit, or request secrets in chat. Use `.env.local` and `.env.live`.
- Never render HTML from database content. Accept `https://` external links only.

## Content rules

- Never invent qualifications, employers, project results, or certificates. Mark mock data clearly.

## Commands

- `npm run dev`: local site at http://localhost:3000
- `npm run lint`: ESLint
- `npx tsc --noEmit`: type check
- `npm run build`: production build
- `npm run check:admin`: the same rules on the real Supabase project; the owner runs it, since it asks for the password and a code
- `npm run test:db`: access rules, in an in-memory Postgres
