-- Tables, access rules and file storage of the portfolio (SPEC.md, sections 6,
-- 7 and 10). Every table has row level security, and every right is granted by
-- name, so nothing depends on the project's default privileges.

begin;

-- Helpers live outside the schemas that the API exposes.
create schema if not exists private;
revoke all on schema private from public;

------------------------------------------------------------------------------
-- Checks shared by several tables
------------------------------------------------------------------------------

-- A basic check. The application validates the full address when saving.
create domain public.https_url as text
  check (value ~ '^https://[^[:space:]]+$' and length(value) <= 2048);

-- Either a file that ships with the site (/images/...), or the path of an
-- uploaded file in the portfolio-public bucket, which has no leading slash.
create domain public.image_path as text
  check (
    value ~ '^/images/([a-z0-9-]+/)*[a-z0-9-]+\.(jpg|png|webp|svg)$'
    or value ~ '^(profile|projects|certificates|skills)/[0-9a-f-]{36}\.(jpg|png|webp)$'
  );

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

------------------------------------------------------------------------------
-- Administrator
------------------------------------------------------------------------------

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- True only for a listed administrator whose session passed the second factor.
-- It reads `admins` as its owner, so policies that use it cannot recurse.
create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal') = 'aal2', false)
    and exists (
      select 1 from public.admins where user_id = (select auth.uid())
    );
$$;

revoke all on all functions in schema private from public;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

------------------------------------------------------------------------------
-- Public content
------------------------------------------------------------------------------

create table public.profile (
  id uuid primary key default gen_random_uuid(),
  -- Allows one row only.
  singleton boolean not null default true unique check (singleton),
  full_name text not null check (length(full_name) between 1 and 100),
  professional_title text not null check (length(professional_title) between 1 and 100),
  short_intro text not null check (length(short_intro) between 1 and 300),
  -- Words of the text before it that are set in color.
  short_intro_accents text[] not null default '{}',
  statement text not null check (length(statement) between 1 and 400),
  statement_accents text[] not null default '{}',
  bio text not null check (length(bio) between 1 and 5000),
  -- Shown when a message could not be sent.
  contact_email text not null check (contact_email ~ '^[^[:space:]@]+@[^[:space:]@]+$' and length(contact_email) <= 254),
  avatar_path public.image_path,
  updated_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 120),
  description text not null check (length(description) between 1 and 1000),
  github_url public.https_url not null,
  demo_url public.https_url,
  image_path public.image_path,
  image_alt text not null default '' check (length(image_alt) <= 300),
  -- The part of the photo to keep in view when it is cropped, as "30% 6%".
  image_position text check (image_position ~ '^(100|[1-9]?[0-9])% (100|[1-9]?[0-9])%$'),
  -- Light on the card's edge, taken from the photo.
  glow text check (glow ~ '^#[0-9a-f]{6}$'),
  -- A silent clip that ships with the site. There is no video upload.
  video_path text check (video_path ~ '^/videos/[a-z0-9-]+\.mp4$'),
  video_label text check (length(video_label) between 1 and 300),
  technologies text[] not null default '{}' check (cardinality(technologies) <= 12),
  is_published boolean not null default false,
  sort_order integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_video_has_label check ((video_path is null) = (video_label is null)),
  -- The page is laid out around the photos, so only drafts may lack one.
  constraint projects_published_has_image check (not is_published or (image_path is not null and image_alt <> ''))
);

create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 200),
  issuer text not null check (length(issuer) between 1 and 200),
  description text check (length(description) between 1 and 1000),
  issued_at date,
  expiry_date date,
  credential_url public.https_url,
  file_path text check (
    file_path ~ '^/images/certificates/[a-z0-9-]+\.(jpg|png|webp)$'
    or file_path ~ '^certificates/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$'
  ),
  -- The image's size in pixels, which the page needs to open it in place.
  file_width integer check (file_width > 0),
  file_height integer check (file_height > 0),
  is_published boolean not null default false,
  sort_order integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint certificates_dates_in_order check (expiry_date >= issued_at),
  -- The page shows the certificate itself, so only drafts may lack an image.
  constraint certificates_published_has_image check (
    not is_published
    or (file_path is not null and file_path !~ '\.pdf$' and file_width is not null and file_height is not null)
  )
);

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(name) between 1 and 80),
  group_label text not null check (length(group_label) between 1 and 80),
  -- Shown first and larger.
  is_core boolean not null default false,
  logo_path public.image_path,
  -- A drawn icon, for skills without an official logo.
  icon text check (icon in ('brain', 'network', 'vision', 'language', 'chart', 'robot', 'simulation')),
  is_published boolean not null default false,
  sort_order integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint skills_one_picture check (num_nonnulls(logo_path, icon) = 1)
);

create table public.social_links (
  id uuid primary key default gen_random_uuid(),
  -- The platforms the page has an icon for.
  platform text not null unique check (platform in ('github', 'linkedin', 'youtube', 'instagram')),
  label text not null check (length(label) between 1 and 60),
  url public.https_url not null,
  is_active boolean not null default true,
  sort_order integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index projects_public_order on public.projects (is_published, sort_order);
create index certificates_public_order on public.certificates (is_published, sort_order);
create index skills_public_order on public.skills (is_published, sort_order);
create index social_links_public_order on public.social_links (is_active, sort_order);

create trigger set_updated_at before update on public.profile
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.projects
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.certificates
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.skills
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.social_links
  for each row execute function private.set_updated_at();

------------------------------------------------------------------------------
-- Contact form. Nothing writes here until Phase 5, which also grants the
-- server its rights.
------------------------------------------------------------------------------

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null unique,
  name text not null check (length(name) between 1 and 100),
  email text not null check (length(email) between 3 and 254),
  body text not null check (length(body) between 1 and 5000),
  is_read boolean not null default false,
  email_status text not null default 'pending' check (email_status in ('pending', 'sent', 'failed')),
  email_provider_id text,
  email_error_code text,
  created_at timestamptz not null default now()
);

create index messages_newest_first on public.messages (created_at desc);

-- `key_hash` is a keyed hash. The visitor's address itself is never stored.
create table public.contact_rate_limits (
  key_hash text not null,
  window_start timestamptz not null,
  request_count integer not null check (request_count > 0),
  primary key (key_hash, window_start)
);

------------------------------------------------------------------------------
-- Rights: what each role may try at all
------------------------------------------------------------------------------

revoke all on
  public.admins, public.profile, public.projects, public.certificates,
  public.skills, public.social_links, public.messages, public.contact_rate_limits
from public, anon, authenticated, service_role;

grant select on
  public.profile, public.projects, public.certificates, public.skills, public.social_links
to anon, authenticated;

grant update on public.profile to authenticated;
grant insert, update, delete on
  public.projects, public.certificates, public.skills, public.social_links
to authenticated;

grant select, delete on public.messages to authenticated;
grant update (is_read) on public.messages to authenticated;

grant select on public.admins to authenticated;

------------------------------------------------------------------------------
-- Row level security: which rows each role gets
------------------------------------------------------------------------------

alter table public.admins enable row level security;
alter table public.profile enable row level security;
alter table public.projects enable row level security;
alter table public.certificates enable row level security;
alter table public.skills enable row level security;
alter table public.social_links enable row level security;
alter table public.messages enable row level security;
-- No policy and no rights: only a server function will reach it.
alter table public.contact_rate_limits enable row level security;

create policy "Everyone reads the profile" on public.profile
  for select to anon, authenticated using (true);
create policy "Everyone reads published projects" on public.projects
  for select to anon, authenticated using (is_published);
create policy "Everyone reads published certificates" on public.certificates
  for select to anon, authenticated using (is_published);
create policy "Everyone reads published skills" on public.skills
  for select to anon, authenticated using (is_published);
create policy "Everyone reads active social links" on public.social_links
  for select to anon, authenticated using (is_active);

create policy "Admin updates the profile" on public.profile
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admin manages projects" on public.projects
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admin manages certificates" on public.certificates
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admin manages skills" on public.skills
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admin manages social links" on public.social_links
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Admin reads messages" on public.messages
  for select to authenticated using ((select private.is_admin()));
create policy "Admin marks messages" on public.messages
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admin deletes messages" on public.messages
  for delete to authenticated using ((select private.is_admin()));

-- The sign-in flow needs this before the second factor.
create policy "A user sees their own admin row" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));

------------------------------------------------------------------------------
-- Files. Anyone with a file's address can read it, published or not. Without a
-- policy for them, visitors cannot list the bucket.
------------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-public', 'portfolio-public', true, 4194304,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
);

create policy "Admin reads portfolio files" on storage.objects
  for select to authenticated
  using (bucket_id = 'portfolio-public' and (select private.is_admin()));
create policy "Admin uploads portfolio files" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'portfolio-public'
    and (select private.is_admin())
    and (
      name ~ '^(profile|projects|certificates|skills)/[0-9a-f-]{36}\.(jpg|png|webp)$'
      or name ~ '^certificates/[0-9a-f-]{36}\.pdf$'
    )
  );
create policy "Admin deletes portfolio files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'portfolio-public' and (select private.is_admin()));

commit;
