-- Lets the links point to more sites than the first four. The application knows
-- which ones have an icon; "other" stands for all the rest and may repeat.

begin;

alter table public.social_links
  drop constraint social_links_platform_check,
  drop constraint social_links_platform_key,
  add constraint social_links_platform_check check (platform ~ '^[a-z]{1,30}$');

create unique index social_links_one_per_platform
  on public.social_links (platform) where platform <> 'other';

commit;
