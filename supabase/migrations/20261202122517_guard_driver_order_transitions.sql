-- Restrict drivers to delivery-only transitions; cancellations stay with partner/admin before pickup.
create or replace function private.update_order_status(
  p_order_id uuid,
  p_status text,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_order public.orders%rowtype;
  v_is_admin boolean;
  v_is_partner boolean;
  v_is_driver boolean;
  v_allowed boolean := false;
  v_note text := coalesce(nullif(trim(p_note), ''), '');
begin
  if v_uid is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if p_order_id is null or p_status is null or p_status not in (
    'pending','confirmed','preparing','ready_for_pickup','out_for_delivery','delivered','cancelled'
  ) or char_length(v_note) > 500 then
    raise exception 'invalid order update' using errcode = '22023';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'order not found' using errcode = 'P0002'; end if;

  v_is_admin := (select private.is_super_admin());
  v_is_partner := (select private.has_role('partner')) and exists (
    select 1 from public.stores s where s.id = v_order.store_id and s.owner_id = v_uid and s.status = 'active'
  );
  v_is_driver := (select private.has_role('driver')) and v_order.assigned_driver_id = v_uid;

  if not (v_is_admin or v_is_partner or v_is_driver) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if v_order.status = 'pending' and p_status in ('confirmed','cancelled') then
    v_allowed := v_is_admin or v_is_partner;
  elsif v_order.status = 'confirmed' and p_status in ('preparing','cancelled') then
    v_allowed := v_is_admin or v_is_partner;
  elsif v_order.status = 'preparing' and p_status in ('ready_for_pickup','cancelled') then
    v_allowed := v_is_admin or v_is_partner;
  elsif v_order.status = 'ready_for_pickup' and p_status = 'out_for_delivery' then
    v_allowed := v_is_admin or v_is_driver;
  elsif v_order.status = 'out_for_delivery' and p_status = 'delivered' then
    v_allowed := v_is_admin or v_is_driver;
  elsif v_is_admin and v_order.status in ('ready_for_pickup','out_for_delivery') and p_status = 'cancelled' then
    v_allowed := true;
  end if;

  if not v_allowed then raise exception 'invalid order status transition' using errcode = '22023'; end if;

  update public.orders
  set status = p_status,
      payment_status = case when p_status = 'delivered' and v_is_driver then 'paid' else payment_status end,
      updated_at = now()
  where id = p_order_id;

  insert into public.order_status_history(order_id,from_status,to_status,actor_id,note)
  values (p_order_id,v_order.status,p_status,v_uid,v_note);

  perform public.write_audit('order.status_changed','order',p_order_id::text,
    jsonb_build_object('status',v_order.status),jsonb_build_object('status',p_status,'note',v_note));
end;
$$;
revoke all on function private.update_order_status(uuid,text,text) from public, anon, authenticated;
grant execute on function private.update_order_status(uuid,text,text) to authenticated;
