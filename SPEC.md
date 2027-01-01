# SPEC.md — Personal AI Engineer Portfolio

- **Status:** Specification for planning and implementation (revision 2, 2026-12-30)
- **Primary language:** English only
- **Admin model:** Single administrator
- **Implementation status:** See "Current status" in `CLAUDE.md`.

Changes from revision 1 are listed in section 22.

## 1. Project Overview

A professional, responsive personal portfolio for an AI Engineer. It presents the owner's profile, projects, certificates, skills, and social links. Visitors can contact the owner through a secure form.

The owner manages all public content in a private admin dashboard. Content lives in the database, so routine updates need no code change or redeployment.

### Goals

- Present a credible professional profile to recruiters, companies, and collaborators.
- Make project, certificate, and social links clickable and easy to reach.
- Let the owner manage content independently.
- Receive and retain visitor messages, with email notifications.
- Apply security controls appropriate for a small production website.
- Stay maintainable without unnecessary services.

### Out of scope for version 1

- Public accounts or registration.
- Multiple administrators or role management.
- Blog, comments, likes, or visitor content other than contact messages.
- Project categories, filters, or a "featured" state.
- CV download.
- Internal project detail pages.
- Visitor analytics or tracking.

## 2. Product Decisions

| Decision | Choice |
|---|---|
| Language and direction | English only, LTR |
| Theme | Light and dark; preference may be stored locally |
| Layout | Desktop, tablet, and mobile |
| Admin users | One; public sign-up disabled |
| MFA | Mandatory TOTP; `aal2` required for all admin access |
| Dashboard metrics | Basic operational counts only |
| Ordering | Drag and drop for projects, certificates, skills, and social links |
| Project links | Open the external GitHub/demo URL directly |
| Database, auth, storage | Supabase |
| Email | Resend |
| Spam protection | Turnstile, honeypot, and rate limiting in Supabase Postgres |
| Certificate files | Public; the owner must not upload files containing private data |
| Hosting | Vercel |

## 3. Public Website

A single page at `/` with a navigation menu and anchored sections. Content is loaded from Supabase.

### 3.1 Header and navigation

- Owner's name or logo.
- Links to About, Projects, Certificates, Skills, and Contact.
- Visible theme toggle and contact call-to-action.
- Accessible mobile menu.

### 3.2 Hero

- Full name, professional title, and short introduction (`short_intro`).
- The portrait. It is part of the code (`src/images`), in sizes made ahead, so that no visitor waits for one to be made.
- Call-to-action that scrolls to Projects or Contact.

### 3.3 About

- Professional biography (`bio`) as plain text with paragraph breaks.
- Never render HTML from database content.

### 3.4 Projects

Each card may show a title, short description, image, technology labels, GitHub link, and optional demo link.

- Use clearly labelled external links.
- Only published projects appear, ordered by `sort_order`.
- Technology labels are plain text, not filters.

### 3.5 Certificates

Each certificate may show a title, issuer, issue date, expiry date, description, verification link, and an image or PDF.

- Only published certificates appear, ordered by `sort_order`.
- Selecting a certificate enlarges it in a dialog on the page. Verification links are stored but not shown.

### 3.6 Skills

- Simple labels, optionally grouped under a plain-text heading (`group_label`).
- Only published skills appear, ordered by `sort_order`. Groups appear in the order of their first skill.

### 3.7 Social links

- Only active links appear, ordered by `sort_order`.
- Use accessible labels and recognizable platform icons.

### 3.8 Contact

In the first release the form emails the owner and stores nothing; see section 19.

- Required fields: name (max 100 characters), email (max 254), and message (max 5,000).
- Also submits a Turnstile token, a honeypot field, and a client-generated submission ID.
- Processing is defined in section 9.

### 3.9 External URL rules

- Accept `https://` URLs only. Reject every other scheme.
- Validate on the server when saving.
- Links opened in a new tab use `rel="noopener noreferrer"`.

### 3.10 Caching

- The public page may be cached.
- Every successful admin change to public content must trigger on-demand revalidation, so it appears without redeployment.
- Admin pages and messages must never be stored in a shared cache.
- A Supabase outage must not expose internal errors to visitors. The live site keeps the last page it made. A build that cannot reach Supabase uses the copy of the content in `src/lib/content.ts`.

### 3.11 Robot puzzle

An optional game, approved by the owner on 2027-01-01. The robot at the end of the page is locked by a five-letter word.

- The letters are tied to fixed parts of the site only (the scan background, the header's small robot, the A-21 drawing, the theme toggle, the closing robot), never to projects, certificates, or skills, which can change.
- Each letter gives the clue to the next one. The word is then put in order at the robot.
- The reward is driving the robot with the arrow keys or on-screen buttons. It collects ten table tennis balls against the clock, as the real A-21 does; the best time stays in the browser.
- Before the puzzle is solved, the closing robot leaves and returns with the scroll position. Once it is open, it stays where the visitor leaves it, until it is locked again.
- Every step works with a mouse, by touch, and from the keyboard, and with reduced motion.
- Progress stays in the visitor's browser (`localStorage`). Nothing is sent or tracked, and the word is not a secret: it is in the page's code.
- It never blocks or delays the page's content.

## 4. Admin Dashboard

### 4.1 Authentication

- Exactly one administrator, provisioned manually. See section 8.
- Admin identity is the Supabase Auth user ID stored in `admins`.
- Never derive admin rights from client flags, hidden UI, or editable user metadata.
- Every protected page and mutation requires all three: a verified session, `admins` membership, and `aal2`.
- Login must not reveal whether an email address exists.

### 4.2 Overview

Show these admin-only counts, clearly labelled as content counts and not visitor statistics:

- Published projects, certificates, and skills.
- Active social links.
- Total and unread messages.

### 4.3 Profile

- Edit name, title, short introduction, and biography.
- Preview before saving where practical.

### 4.4 Projects

- Create, edit, publish/unpublish, reorder, and delete.
- Edit title, description, technology labels, GitHub URL, optional demo URL, and optional image.
- Preview the card.
- A demo link appears on the card when there is a demo URL.

### 4.5 Certificates

- Create, edit, publish/unpublish, reorder, and delete.
- Edit title, issuer, dates, description, verification URL, and optional image. The page shows images only, so the form takes no PDF.
- Show a reminder beside the upload field that files are public.

### 4.6 Skills

- Create, edit, publish/unpublish, reorder, and delete.
- Edit name and optional group label.

### 4.7 Social links

- Create, edit, activate/deactivate, reorder, and delete.

### 4.8 Messages

- List newest first and open the full message.
- Mark as read or unread, and delete.
- Show email notification status: pending, sent, or failed.
- Retry a failed notification safely, if implemented.
- A failed email never means the message was lost: storage and notification are separate states.

All deletions require confirmation.

## 5. Routes and Access

| Route | Purpose | Access |
|---|---|---|
| `/` | Public portfolio | Everyone |
| `/admin/login` | Sign in | Everyone |
| `/admin/mfa` | MFA enrollment and challenge; with `aal2`, the list of devices and the password | Authenticated user in `admins` |
| `/admin` | Overview | Admin with `aal2` |
| `/admin/profile` | Profile | Admin with `aal2` |
| `/admin/projects` | Projects | Admin with `aal2` |
| `/admin/certificates` | Certificates | Admin with `aal2` |
| `/admin/skills` | Skills | Admin with `aal2` |
| `/admin/social` | Social links | Admin with `aal2` |
| `/admin/messages` | Messages | Admin with `aal2` |

Proxy/middleware redirects improve navigation but are never the only security boundary.

## 6. Database Design

PostgreSQL through Supabase. Primary keys are UUIDs unless noted. Store file paths, not file content.

### 6.1 `profile` (exactly one row, enforced)

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `full_name` | TEXT | Required |
| `professional_title` | TEXT | Required |
| `short_intro` | TEXT | Required, max 300 characters |
| `bio` | TEXT | Required |
| `short_intro_accents`, `statement_accents` | TEXT[] | Words of those texts that are set in color |
| `statement` | TEXT | Required, max 400; the large text in About |
| `contact_email` | TEXT | Required; public, shown when a message could not be sent |
| `avatar_path` | TEXT | Not used since the portrait is part of the code |
| `updated_at` | TIMESTAMPTZ | Updated on change |

### 6.2 `projects`

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `title` | TEXT | Required |
| `description` | TEXT | Required |
| `github_url` | TEXT | Required, HTTPS |
| `demo_url` | TEXT | Nullable, HTTPS |
| `image_path` | TEXT | Nullable; required to publish |
| `image_alt` | TEXT | Description of the image; required to publish |
| `image_position` | TEXT | Nullable; the part to keep in view, as `30% 6%` |
| `glow` | TEXT | Nullable; `#rrggbb` light on the card's edge |
| `video_path`, `video_label` | TEXT | Nullable, both or neither; a clip that ships with the site, no upload |
| `technologies` | TEXT[] | Default empty |
| `is_published` | BOOLEAN | Default false |
| `sort_order` | INTEGER | Required |
| `created_at`, `updated_at` | TIMESTAMPTZ | Timestamps |

### 6.3 `certificates`

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `title` | TEXT | Required |
| `issuer` | TEXT | Required |
| `description` | TEXT | Nullable |
| `issued_at` | DATE | Nullable |
| `expiry_date` | DATE | Nullable; not before `issued_at` |
| `credential_url` | TEXT | Nullable, HTTPS |
| `file_path` | TEXT | Nullable; an image is required to publish |
| `file_width`, `file_height` | INTEGER | Nullable; the image's size, required to publish |
| `is_published` | BOOLEAN | Default false |
| `sort_order` | INTEGER | Required |
| `created_at`, `updated_at` | TIMESTAMPTZ | Timestamps |

### 6.4 `skills`

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `name` | TEXT | Required, unique |
| `group_label` | TEXT | Required; display only |
| `is_core` | BOOLEAN | Default false; shown first and larger |
| `logo_path`, `icon` | TEXT | Exactly one: a logo, or one of the page's drawn icons |
| `is_published` | BOOLEAN | Default false |
| `sort_order` | INTEGER | Required |
| `created_at`, `updated_at` | TIMESTAMPTZ | Timestamps |

### 6.5 `social_links`

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `platform` | TEXT | A site from `src/lib/platforms.ts`, which has an icon, or `other`. Unique except for `other` |
| `label` | TEXT | Required, accessible label |
| `url` | TEXT | Required, HTTPS |
| `is_active` | BOOLEAN | Default true |
| `sort_order` | INTEGER | Required |
| `created_at`, `updated_at` | TIMESTAMPTZ | Timestamps |

### 6.6 `messages`

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `submission_id` | UUID | Unique; prevents duplicate submissions |
| `name` | TEXT | Required, max 100 |
| `email` | TEXT | Required, max 254 |
| `body` | TEXT | Required, max 5,000 |
| `is_read` | BOOLEAN | Default false |
| `email_status` | TEXT | `pending`, `sent`, or `failed`; default `pending` |
| `email_provider_id` | TEXT | Nullable |
| `email_error_code` | TEXT | Nullable; safe diagnostic code only |
| `created_at` | TIMESTAMPTZ | Timestamp |

Never store Turnstile tokens or raw IP addresses.

### 6.7 `admins`

| Column | Type | Notes |
|---|---|---|
| `user_id` | UUID | Primary key; references `auth.users(id)` |
| `created_at` | TIMESTAMPTZ | Timestamp |

### 6.8 `contact_rate_limits`

| Column | Type | Notes |
|---|---|---|
| `key_hash` | TEXT | HMAC of the IP address using a server-only secret |
| `window_start` | TIMESTAMPTZ | Primary key together with `key_hash` |
| `request_count` | INTEGER | Required |

- Increment and check atomically in one database function.
- Delete rows older than 24 hours.

### 6.9 Constraints and indexes

- `NOT NULL`, length, and `email_status` checks in the database. Full URL validation in the application, with a basic `https://` check in the database.
- Index the visibility flag with `sort_order` on ordered public tables.
- Index `messages(created_at DESC)`.
- Break ties in `sort_order` using `created_at`, then `id`.
- Use transactions for multi-step updates that must stay consistent.
- Never store secrets in content fields.
- Image and file paths are either a file that ships with the site (`/images/...`) or an object in the storage bucket, which has no leading slash.

## 7. Authorization and Row Level Security

Enable RLS on every application table.

| Resource | Public | Admin with `aal2` |
|---|---|---|
| `profile` | Read | Read, update |
| `projects`, `certificates`, `skills` | Read where `is_published` | Full access |
| `social_links` | Read where `is_active` | Full access |
| `messages` | None | Read, update, delete |
| `admins` | None | See below |
| `contact_rate_limits` | None | None; server function only |
| Storage objects | Read public files by address; no listing | List, upload, delete |

### Rules

- **Admin policies must check both `admins` membership and `aal2` in the JWT.** A stolen password alone must not grant access through the Supabase API.
- Apply the same check to Storage policies.
- Grant each right by name in the migrations. Do not rely on the project's default privileges.
- Put the check in one `SECURITY DEFINER` helper such as `is_admin()`, with a fixed safe `search_path` and restricted execute privileges. This also avoids recursive policies.
- An authenticated user may read only their own `admins` row, which the MFA flow needs before `aal2`. No client may insert, update, or delete rows.
- Admin operations use the admin's own session, so RLS always applies. They must not use the service-role/secret key.
- The secret key bypasses RLS. It is server-only and limited to contact-form processing: rate limiting, message insertion, and email status updates.
- RLS is defense in depth. Every admin Server Action and Route Handler also checks session, membership, and `aal2` itself.

## 8. Authentication and MFA

1. Disable public sign-up in Supabase.
2. Create the admin account manually in the Supabase dashboard and add its ID to `admins`.
3. Enroll TOTP immediately after provisioning, before the site is publicly deployed.
4. Require `aal2` before any protected access.
5. Verify the user server-side on every protected route and mutation, using the current recommended Supabase SSR approach.
6. Never store tokens in custom local storage. The session is in `httpOnly` cookies that are sent to `/admin` only, and it ends after 12 hours without use.
7. On sign-out, end the session and redirect to `/admin/login`.
8. Changing the password needs an `aal2` session and the current password, and ends every other session.
9. The sign-in has no Turnstile: a guessed password opens nothing without the code, and Supabase limits the attempts. If the limit is ever used to lock the owner out, turn on CAPTCHA protection in Supabase Auth, which also covers calls that go around the site.

### Recovery

- Enroll a second TOTP factor on a separate device or authenticator.
- Protect the Supabase account itself with MFA and store its recovery details safely.
- Document how to remove a lost factor through trusted Supabase administrative access.
- Never add an in-app MFA bypass.

If the design cannot guarantee `aal2`, stop and resolve it. Never substitute a second password or custom MFA.

## 9. Contact Form and Email

### Server flow

1. Enforce the request-size limit and accept only expected fields.
2. Reject honeypot submissions.
3. Validate and normalize the input.
4. Verify the Turnstile token with Cloudflare.
5. Apply rate limiting. Initial limits: 5 messages per hour per key, and 50 per day overall.
6. Store the message with status `pending`. A repeated `submission_id` returns success without storing or sending again.
7. Attempt the Resend notification.
8. Update `email_status` and `email_provider_id`.
9. Return a generic response without internal details.

### Reliability

- If Turnstile or rate limiting is unavailable, reject with a generic "try again" response.
- Email failure never deletes or hides the stored message.
- Provider acceptance is not guaranteed inbox delivery. Do not claim otherwise.
- Never use in-memory rate-limit counters on Vercel.
- Limits, the stored count and the message are written in one database function, `receive_message`; `record_email` notes the result of the email. The secret key's role may run these two and has no rights on any table.
- An IPv6 visitor is counted by the /64 network, because one connection can use all of its addresses.
- A reached limit answers 429, and the form says so. Every other refusal looks the same.
- There is no retry for a failed notification: the message is in the dashboard.

### Email

- Send to `CONTACT_TO_EMAIL` from `CONTACT_FROM_EMAIL`. Set `Reply-To` to the validated visitor email.
- Include name, email, message, and timestamp. Escape visitor content in HTML emails.
- **Without a custom domain:** use Resend's test sender. It can deliver only to the Resend account owner's address, so `CONTACT_TO_EMAIL` must match that account.
- **With a custom domain:** verify it in Resend and use an address on it.
- Verify Resend's current sender rules during Phase 5.

## 10. File Storage

Use one public bucket, `portfolio-public`, for project images and certificate files.

- Images: JPEG, PNG, or WebP. Documents: PDF, certificates only. No SVG.
- Maximum 4 MB per file. Set size and MIME limits on the bucket too.
- Validate extension and actual file signature on the server. Do not trust the browser's MIME type.
- Configure the Server Action body limit, whose default is below 4 MB, and keep the total request within Vercel's limit.
- The browser scales images to 2000 pixels at most and draws them anew, which also leaves out camera data such as the location.
- Generate random object paths. Never use the original filename as a path.
- Store only the path in the database.
- Files are never overwritten, so there is no update policy. When replacing a file: upload the new one, update the record, then delete the old one. Log cleanup failures.
- Files are reachable by URL even if their record is unpublished. The admin UI must not suggest otherwise.

## 11. Ordering

Applies to projects, certificates, skills, and social links.

- Use a maintained, accessible drag-and-drop library.
- Also provide keyboard operation or move-up/move-down buttons.
- Save through one protected, transactional operation: the database function `set_order`, which runs with the admin's own rights.
- Validate that the submitted IDs belong to the collection.

## 12. Technology Stack

| Layer | Technology |
|---|---|
| Framework | Next.js App Router, React |
| Language | TypeScript, strict mode |
| Styling | Tailwind CSS, shadcn/ui where useful |
| Database, auth, storage | Supabase |
| Validation | Zod |
| Email | Resend |
| Bot protection | Cloudflare Turnstile |
| Rate limiting | Supabase Postgres |
| Hosting | Vercel |
| Version control | Git and GitHub |

Use stable versions supported at implementation time.

## 13. Proposed Folder Structure

Create files only when a phase needs them. Follow the conventions of the installed Next.js version.

```text
my-portfolio/
├── public/
├── references/               # Design screenshots; never deployed or imported
├── src/
│   ├── app/
│   │   ├── (public)/page.tsx
│   │   ├── admin/
│   │   │   ├── login/
│   │   │   ├── mfa/
│   │   │   └── (protected)/
│   │   │       ├── layout.tsx
│   │   │       ├── page.tsx
│   │   │       ├── profile/
│   │   │       ├── projects/
│   │   │       ├── certificates/
│   │   │       ├── skills/
│   │   │       ├── social/
│   │   │       └── messages/
│   │   ├── api/contact/route.ts
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── public/
│   │   ├── admin/
│   │   └── ui/
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts     # Browser
│   │   │   ├── server.ts     # User session; RLS applies
│   │   │   └── privileged.ts # Server-only; contact processing only
│   │   ├── auth.ts
│   │   ├── validation.ts
│   │   ├── email.ts
│   │   ├── rate-limit.ts
│   │   └── turnstile.ts
│   └── types/
├── supabase/migrations/
├── .env.example
├── .gitignore
├── CLAUDE.md
├── SPEC.md
└── README.md
```

Use Server Components by default. Add Client Components only for interaction.

## 14. Environment Variables

`.env.example` contains names and descriptions only.

| Variable | Visibility |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Browser |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Browser |
| `SUPABASE_SECRET_KEY` | Server only |
| `TURNSTILE_SECRET_KEY` | Server only |
| `RESEND_API_KEY` | Server only |
| `CONTACT_TO_EMAIL` | Server only |
| `CONTACT_FROM_EMAIL` | Server only |
| `RATE_LIMIT_SECRET` | Server only |
| `CRON_SECRET` | Server only |

- Confirm Supabase key names against current official documentation.
- Never commit `.env.local` or paste secrets into prompts, code, or screenshots.
- Use Cloudflare's published test keys for local Turnstile development.
- Use separate values for development and production.

## 15. UI/UX and Accessibility

- Professional, minimal design with clear hierarchy and consistent tokens.
- Light and dark themes with sufficient contrast.
- Semantic HTML, keyboard navigation, visible focus, and meaningful alt text.
- Reduced-motion support.
- Loading, empty, success, and error states.
- References in `references/` are inspiration, not assets to copy.

## 16. SEO and Security Headers

- Page title, meta description, Open Graph metadata, sitemap, and robots configuration.
- Mark `/admin` as `noindex`.
- Add the canonical URL when the production domain is known.
- Configure a Content Security Policy that allows only required sources, plus framing protection, `nosniff`, and a referrer policy.
- Never invent qualifications, project results, employers, or certificates.

## 17. Acceptance Criteria

### Public website

- [ ] Loads without authentication.
- [ ] Only published or active records are visible.
- [ ] Project, certificate, and social links open the correct destinations.
- [ ] Works on desktop, tablet, and mobile.
- [ ] Theme toggle and empty states work.
- [ ] Admin changes appear without redeployment.

### Admin and authorization

- [ ] Unauthenticated and non-admin users are denied pages and mutations.
- [ ] An admin session at `aal1` is denied by the application.
- [ ] An admin session at `aal1` is denied by RLS and Storage when calling Supabase directly.
- [ ] Admin can manage profile, projects, certificates, skills, and social links.
- [ ] Ordering persists after refresh and works by keyboard.
- [ ] Deletions require confirmation.
- [ ] Admin can read, mark, and delete messages.
- [ ] MFA recovery is documented, and the second factor works.

### Contact form

- [ ] Valid messages are stored; invalid or oversized input is rejected.
- [ ] Invalid Turnstile tokens and honeypot submissions are rejected.
- [ ] Rate limits hold across serverless instances.
- [ ] Repeated submissions with the same ID create one message.
- [ ] Email success records `sent`; failure records `failed` and keeps the message.
- [ ] Visitors see no internal error details.

### Storage

- [ ] Unauthorized uploads and deletes are denied.
- [ ] Disallowed types and oversized files are rejected.
- [ ] Files close to 4 MB upload successfully.
- [ ] Replaced and deleted files are cleaned up.

### Production

- [ ] No secrets in Git or browser bundles.
- [ ] Production environment variables and HTTPS are active.
- [ ] Migrations are version-controlled.
- [ ] Backup and restore are documented and tested.
- [ ] Lint, type check, tests, build, and dependency checks pass.

## 18. Backup and Operations

- Document and test a manual database export and restore: `npm run backup`, described in `README.md`. It signs in as the admin, so it needs no further secret, and it writes outside the repository.
- A backup holds the content, the messages and the uploaded images, but not the administrator or the message limits, which belong to each project.
- Keep separate copies of important certificates and images.
- Never store dumps or private files in a public repository.
- Check current free-tier quotas, inactivity pauses, and sending limits before launch.
- Supabase pauses a free project after 7 days with little database use; a few requests a day are enough to prevent it. A daily Vercel cron job calls `/api/keep-alive`, which reads the content from the database. It answers only to `CRON_SECRET`.

## 19. Implementation Phases

Complete, test, and review each phase before starting the next.

**First release (approved by the owner on 2027-01-01):** the public page goes live after Phase 1, with its content in the code. At the owner's request the contact form already works: steps 1 to 4 and 7 of section 9 (limits, honeypot, validation, Turnstile, Resend), where Resend's idempotency key stands in for the stored `submission_id`. Until the database exists nothing is stored, so a message that fails to send is lost after the visitor is told, and there is no rate limit per visitor: only Turnstile and Resend's daily quota hold abuse back. Phases 2 to 6 follow while the site is live; Phase 5 adds storage, rate limiting, and message management. Phase 7 then covers the production services, backups, and the full acceptance run.

| Phase | Deliverables | Done when |
|---|---|---|
| 0. Setup | Reviewed spec, `CLAUDE.md`, Node.js LTS, Git repository, `.gitignore`, visual direction | Owner approves scope and design direction |
| 1. Public UI | Responsive page, all sections, themes, contact form UI; mock data only | Owner approves the design |
| 2. Database | Migrations, constraints, RLS, development seed data, public reads | Public page uses Supabase and RLS tests pass |
| 3. Admin access | Login, provisioning steps, MFA, recovery, protected shell, overview | `aal2` is proven in both the app and RLS |
| 4. Content management | Profile, projects, certificates, skills, social links, ordering, uploads, revalidation | Changes persist and appear publicly; storage tests pass |
| 5. Contact | Validation, Turnstile, rate limiting, storage, Resend, message management | Messages survive email failure; abuse tests pass |
| 6. Review | Security review, headers, accessibility, full acceptance run | No known critical or high issue remains |
| 7. Deployment | GitHub, Vercel, production services, optional domain, backups | Production acceptance criteria pass |

## 20. Working Rules

See `CLAUDE.md`.

## 21. Current Instruction

Do not start a phase until the owner explicitly approves it.

## 22. Changes from Revision 1

- Made MFA unconditional and enforced `aal2` in RLS and Storage policies.
- Added MFA recovery and early enrollment.
- Added the missing `skills` table, admin page, ordering, and policies.
- Added `short_intro` for the Hero section.
- Chose Supabase Postgres for rate limiting, storing keyed hashes instead of raw IP addresses.
- Resolved the Resend domain conflict; added `CONTACT_FROM_EMAIL` and `Reply-To`.
- Limited the secret key to contact processing.
- Added `submission_id`, field limits, and defined failure behavior.
- Added cache revalidation, upload body limits, and security headers.
- Allowed HTTPS links only.
- Chose one public bucket for all files.
- Removed the unused `slug` and `is_featured` fields.
