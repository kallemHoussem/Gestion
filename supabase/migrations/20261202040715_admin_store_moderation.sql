-- Keep store lifecycle changes in a private, explicitly admin-checked RPC.
-- Authenticated users intentionally have no UPDATE privilege on stores.status.
create or replace function private.admin_set_store_status(
  p_store_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old_status text;
begin
  if (select auth.uid()) is null or not (select private.is_super_admin()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_status is null or p_status not in ('pending', 'active', 'suspended') then
    raise exception 'invalid status' using errcode = '22023';
  end if;

  select status into v_old_status
  from public.stores
  where id = p_store_id
  for update;

  if not found then
    raise exception 'store not found' using errcode = 'P0002';
  end if;

  update public.stores set status = p_status where id = p_store_id;

  perform public.write_audit(
    'store_status_changed',
    'store',
    p_store_id::text,
    jsonb_build_object('status', v_old_status),
    jsonb_build_object('status', p_status)
  );
end;
$$;

revoke all on function private.admin_set_store_status(uuid, text) from public, anon, authenticated;
grant execute on function private.admin_set_store_status(uuid, text) to authenticated;
