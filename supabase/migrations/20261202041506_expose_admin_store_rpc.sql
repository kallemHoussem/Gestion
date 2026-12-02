-- Expose only a narrow SECURITY INVOKER entry point to PostgREST.
-- The actual privileged operation remains in the non-exposed private schema.
create or replace function public.admin_set_store_status(
  p_store_id uuid,
  p_status text
)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.admin_set_store_status(p_store_id, p_status);
$$;

revoke all on function public.admin_set_store_status(uuid, text) from public, anon, authenticated;
grant execute on function public.admin_set_store_status(uuid, text) to authenticated;
