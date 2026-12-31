# Saeed Abdelwahab: portfolio

Personal portfolio built with Next.js, TypeScript and Tailwind CSS. See `SPEC.md` for the full plan.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Status

First release: the public page. Content is in `src/lib/content.ts`. The contact form emails the owner. The admin dashboard comes later.

## Settings

Copy `.env.example` to `.env.local` and fill it in; the file explains each value. Without a Resend key the page works, but the contact form cannot send.
