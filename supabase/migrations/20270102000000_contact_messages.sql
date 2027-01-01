-- What the contact form may do in the database. The server calls these two
-- functions with the secret key. That key's role has no rights on the tables,
-- so it can neither read nor delete messages.

begin;

-- Stores a message, unless its sender or the site has reached the limit. The
-- limits are checked and counted here, in one step, so they hold for any number
-- of servers. `visitor` is a keyed hash of the address, never the address.
create function public.receive_message(
  submission uuid, sender_name text, sender_email text, message text, visitor text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  from_visitor integer;
  from_everybody integer;
begin
  if visitor is null or visitor !~ '^[0-9a-f]{64}$' then
    raise exception 'The visitor must be a hash' using errcode = '22023';
  end if;
  -- One message at a time: two at once could both take the last free place.
  perform pg_advisory_xact_lock(hashtextextended('receive_message', 0));

  if exists (select 1 from public.messages where submission_id = submission) then
    return 'repeated';
  end if;

  delete from public.contact_rate_limits where window_start < now() - interval '24 hours';
  select
    coalesce(sum(request_count) filter (
      where key_hash = visitor and window_start > now() - interval '1 hour'
    ), 0),
    coalesce(sum(request_count), 0)
  into from_visitor, from_everybody
  from public.contact_rate_limits;
  if from_visitor >= 5 or from_everybody >= 50 then
    return 'limited';
  end if;

  insert into public.messages (submission_id, name, email, body)
    values (submission, sender_name, sender_email, message);
  insert into public.contact_rate_limits as counted (key_hash, window_start, request_count)
    values (visitor, date_trunc('minute', now()), 1)
    on conflict (key_hash, window_start)
    do update set request_count = counted.request_count + 1;
  return 'stored';
end;
$$;

-- Notes what became of the email about a message.
create function public.record_email(
  submission uuid, status text, provider_id text, error_code text
)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.messages
  set email_status = status,
    email_provider_id = left(provider_id, 100),
    email_error_code = left(error_code, 100)
  where submission_id = submission and email_status = 'pending';
$$;

revoke all on function public.receive_message(uuid, text, text, text, text)
  from public, anon, authenticated, service_role;
revoke all on function public.record_email(uuid, text, text, text)
  from public, anon, authenticated, service_role;
grant execute on function public.receive_message(uuid, text, text, text, text) to service_role;
grant execute on function public.record_email(uuid, text, text, text) to service_role;

commit;
