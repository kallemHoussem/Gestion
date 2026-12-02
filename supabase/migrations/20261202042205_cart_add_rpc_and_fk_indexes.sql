create index cart_items_product_idx on public.cart_items(product_id);
create index orders_currency_idx on public.orders(currency_code);
create index order_items_product_idx on public.order_items(product_id);
create index order_status_history_actor_idx on public.order_status_history(actor_id);

create or replace function private.add_cart_item(
  p_product_id uuid,
  p_quantity integer default 1
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_inventory integer;
  v_product_status text;
  v_store_status text;
  v_current_quantity integer := 0;
  v_new_quantity integer;
begin
  if v_user_id is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if p_product_id is null or p_quantity is null or p_quantity not between 1 and 99 then
    raise exception 'invalid product or quantity' using errcode = '22023';
  end if;

  select p.inventory_qty, p.status, s.status
  into v_inventory, v_product_status, v_store_status
  from public.products p
  join public.stores s on s.id = p.store_id
  where p.id = p_product_id
  for update of p;

  if not found or v_product_status <> 'published' or v_store_status <> 'active' then
    raise exception 'product is unavailable' using errcode = 'P0002';
  end if;

  select quantity into v_current_quantity
  from public.cart_items
  where user_id = v_user_id and product_id = p_product_id;

  v_new_quantity := coalesce(v_current_quantity, 0) + p_quantity;
  if v_new_quantity > 99 or v_new_quantity > v_inventory then
    raise exception 'requested quantity exceeds available inventory' using errcode = '23514';
  end if;

  insert into public.cart_items(user_id, product_id, quantity)
  values (v_user_id, p_product_id, p_quantity)
  on conflict (user_id, product_id)
  do update set quantity = public.cart_items.quantity + excluded.quantity,
                updated_at = now()
  returning quantity into v_new_quantity;

  return v_new_quantity;
end;
$$;

revoke all on function private.add_cart_item(uuid, integer) from public, anon, authenticated;
grant execute on function private.add_cart_item(uuid, integer) to authenticated;

create or replace function public.add_cart_item(
  p_product_id uuid,
  p_quantity integer default 1
)
returns integer
language sql
security invoker
set search_path = ''
as $$
  select private.add_cart_item(p_product_id, p_quantity);
$$;

revoke all on function public.add_cart_item(uuid, integer) from public, anon, authenticated;
grant execute on function public.add_cart_item(uuid, integer) to authenticated;
