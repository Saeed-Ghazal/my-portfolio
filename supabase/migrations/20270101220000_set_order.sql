-- Saves the order of one list in a single step, so a list is never left half
-- sorted. It runs with the caller's own rights: row level security decides.

begin;

create function public.set_order(collection text, ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  total integer;
  placed integer;
begin
  if collection is null
    or collection not in ('projects', 'certificates', 'skills', 'social_links') then
    raise exception 'There is no such list' using errcode = '22023';
  end if;
  if not (select private.is_admin()) then
    raise exception 'Only the admin sorts the lists' using errcode = '42501';
  end if;

  execute format('select count(*) from public.%I', collection) into total;
  execute format(
    'update public.%I as item set sort_order = place.position - 1
     from unnest($1) with ordinality as place (id, position)
     where item.id = place.id',
    collection
  ) using ids;
  get diagnostics placed = row_count;

  -- An item was added or removed meanwhile, or the same one was sent twice.
  if placed <> total or placed is distinct from cardinality(ids) then
    raise exception 'The list has changed' using errcode = 'P0001';
  end if;
end;
$$;

revoke all on function public.set_order(text, uuid[]) from public, anon, authenticated, service_role;
grant execute on function public.set_order(text, uuid[]) to authenticated;

commit;
