# Saeed Abdelwahab: portfolio

Personal portfolio built with Next.js, TypeScript and Tailwind CSS. See `SPEC.md` for the full plan.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Status

First release: the public page. Its content comes from Supabase when that is set up, and otherwise from the built-in copy in `src/lib/content.ts`. The contact form emails the owner. The admin dashboard comes later.

## Settings

Copy `.env.example` to `.env.local` and fill it in; the file explains each value. Without a Resend key the page works, but the contact form cannot send.

## Database

On an empty Supabase project, run the files in `supabase/migrations`, then `supabase/seed.sql`, in the SQL Editor. `npm run test:db` checks the access rules without a Supabase project.
