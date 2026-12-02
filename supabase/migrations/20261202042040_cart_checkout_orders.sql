-- Marketplace cart and first checkout release (cash on delivery).
alter table public.stores
  add column delivery_fee numeric(12,3) not null default 0
  check (delivery_fee >= 0);

grant update(delivery_fee) on public.stores to authenticated;

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity integer not null check (quantity between 1 and 99),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('JB-' || upper(substr(gen_random_uuid()::text, 1, 8))),
  customer_id uuid not null references auth.users(id) on delete restrict,
  store_id uuid not null references public.stores(id) on delete restrict,
  idempotency_key uuid not null,
  status text not null default 'pending'
    check (status in ('pending','confirmed','preparing','ready_for_pickup','out_for_delivery','delivered','cancelled')),
  payment_method text not null default 'cash_on_delivery'
    check (payment_method = 'cash_on_delivery'),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid','paid','refunded')),
  currency_code text not null references public.currencies(code),
  subtotal numeric(12,3) not null check (subtotal >= 0),
  delivery_fee numeric(12,3) not null check (delivery_fee >= 0),
  total numeric(12,3) not null check (total = subtotal + delivery_fee),
  delivery_address jsonb not null check (jsonb_typeof(delivery_address) = 'object'),
  customer_note text not null default '' check (char_length(customer_note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (customer_id, idempotency_key)
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name_i18n jsonb not null,
  unit_price numeric(12,3) not null check (unit_price >= 0),
  quantity integer not null check (quantity between 1 and 99),
  line_total numeric(12,3) not null check (line_total = unit_price * quantity),
  image_path text,
  created_at timestamptz not null default now()
);

create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status text,
  to_status text not null,
  actor_id uuid references auth.users(id) on delete set null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index cart_items_user_created_idx on public.cart_items(user_id, created_at desc);
create index orders_customer_created_idx on public.orders(customer_id, created_at desc);
create index orders_store_created_idx on public.orders(store_id, created_at desc);
create index orders_status_created_idx on public.orders(status, created_at desc);
create index order_items_order_idx on public.order_items(order_id);
create index order_status_history_order_created_idx on public.order_status_history(order_id, created_at);

alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;

create policy cart_items_select_own on public.cart_items
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy cart_items_insert_own_available on public.cart_items
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.products p
      join public.stores s on s.id = p.store_id
      where p.id = product_id and p.status = 'published' and s.status = 'active'
    )
  );

create policy cart_items_update_own_available on public.cart_items
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.products p
      join public.stores s on s.id = p.store_id
      where p.id = product_id and p.status = 'published' and s.status = 'active'
    )
  );

create policy cart_items_delete_own on public.cart_items
  for delete to authenticated
  using (user_id = (select auth.uid()));

create policy orders_select_customer_partner_admin on public.orders
  for select to authenticated
  using (
    customer_id = (select auth.uid())
    or (select private.is_super_admin())
    or (
      (select private.has_role('partner'))
      and exists (
        select 1 from public.stores s
        where s.id = store_id and s.owner_id = (select auth.uid())
      )
    )
  );

create policy order_items_select_visible_order on public.order_items
  for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));

create policy order_status_history_select_visible_order on public.order_status_history
  for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));

grant select, insert, update, delete on public.cart_items to authenticated;
grant select on public.orders, public.order_items, public.order_status_history to authenticated;

create or replace function private.create_order_from_cart(
  p_store_id uuid,
  p_idempotency_key uuid,
  p_delivery_address jsonb,
  p_customer_note text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_existing public.orders%rowtype;
  v_store public.stores%rowtype;
  v_order_id uuid;
  v_item_count integer;
  v_updated_count integer;
  v_currency_count integer;
  v_currency_code text;
  v_subtotal numeric(12,3);
  v_delivery_fee numeric(12,3);
  v_note text := coalesce(nullif(trim(p_customer_note), ''), '');
begin
  if v_user_id is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if p_store_id is null or p_idempotency_key is null then
    raise exception 'store and idempotency key are required' using errcode = '22023';
  end if;
  if jsonb_typeof(p_delivery_address) is distinct from 'object'
    or char_length(trim(coalesce(p_delivery_address->>'fullName',''))) not between 2 and 120
    or coalesce(p_delivery_address->>'phone','') !~ '^\+?[0-9][0-9 ()-]{6,22}$'
    or length(trim(coalesce(p_delivery_address->>'addressLine',''))) not between 5 and 240
    or length(trim(coalesce(p_delivery_address->>'city',''))) not between 2 and 120
    or char_length(trim(coalesce(p_delivery_address->>'region',''))) > 120
    or char_length(trim(coalesce(p_delivery_address->>'postalCode',''))) > 20
    or coalesce(p_delivery_address->>'countryCode','') !~ '^[A-Z]{2}$'
    or char_length(v_note) > 500
  then
    raise exception 'invalid delivery details' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text || ':' || p_idempotency_key::text, 0));

  select * into v_existing
  from public.orders
  where customer_id = v_user_id and idempotency_key = p_idempotency_key;

  if found then
    if v_existing.store_id <> p_store_id
      or v_existing.delivery_address is distinct from p_delivery_address
      or v_existing.customer_note <> v_note
    then
      raise exception 'idempotency key reused with different checkout details' using errcode = '22023';
    end if;
    return v_existing.id;
  end if;

  select * into v_store
  from public.stores
  where id = p_store_id and status = 'active';

  if not found then
    raise exception 'store is unavailable' using errcode = 'P0002';
  end if;

  perform 1
  from public.cart_items ci
  join public.products p on p.id = ci.product_id
  where ci.user_id = v_user_id and p.store_id = p_store_id
  order by p.id
  for update of ci, p;

  select count(*), count(distinct p.currency_code), min(p.currency_code),
         coalesce(sum(p.price * ci.quantity), 0)
  into v_item_count, v_currency_count, v_currency_code, v_subtotal
  from public.cart_items ci
  join public.products p on p.id = ci.product_id
  where ci.user_id = v_user_id and p.store_id = p_store_id;

  if v_item_count = 0 then
    raise exception 'cart has no items for this store' using errcode = 'P0002';
  end if;
  if v_currency_count <> 1 then
    raise exception 'all products in one store order must use the same currency' using errcode = '22023';
  end if;
  if exists (
    select 1
    from public.cart_items ci
    join public.products p on p.id = ci.product_id
    where ci.user_id = v_user_id and p.store_id = p_store_id
      and (p.status <> 'published' or p.inventory_qty < ci.quantity)
  ) then
    raise exception 'one or more products are unavailable or out of stock' using errcode = '23514';
  end if;

  v_subtotal := round(v_subtotal, 3);
  v_delivery_fee := v_store.delivery_fee;

  insert into public.orders (
    customer_id, store_id, idempotency_key, currency_code,
    subtotal, delivery_fee, total, delivery_address, customer_note
  ) values (
    v_user_id, p_store_id, p_idempotency_key, v_currency_code,
    v_subtotal, v_delivery_fee, v_subtotal + v_delivery_fee,
    p_delivery_address, v_note
  ) returning id into v_order_id;

  insert into public.order_items (
    order_id, product_id, product_name_i18n, unit_price, quantity, line_total, image_path
  )
  select v_order_id, p.id, p.name_i18n, p.price, ci.quantity,
         round(p.price * ci.quantity, 3), p.image_paths[1]
  from public.cart_items ci
  join public.products p on p.id = ci.product_id
  where ci.user_id = v_user_id and p.store_id = p_store_id;

  update public.products p
  set inventory_qty = p.inventory_qty - ci.quantity, updated_at = now()
  from public.cart_items ci
  where ci.user_id = v_user_id and ci.product_id = p.id and p.store_id = p_store_id;

  get diagnostics v_updated_count = row_count;
  if v_updated_count <> v_item_count then
    raise exception 'inventory changed during checkout' using errcode = '40001';
  end if;

  delete from public.cart_items ci
  using public.products p
  where ci.product_id = p.id and ci.user_id = v_user_id and p.store_id = p_store_id;

  insert into public.order_status_history(order_id, from_status, to_status, actor_id, note)
  values (v_order_id, null, 'pending', v_user_id, 'Order placed');

  return v_order_id;
end;
$$;

revoke all on function private.create_order_from_cart(uuid, uuid, jsonb, text) from public, anon, authenticated;
grant execute on function private.create_order_from_cart(uuid, uuid, jsonb, text) to authenticated;

create or replace function public.create_order_from_cart(
  p_store_id uuid,
  p_idempotency_key uuid,
  p_delivery_address jsonb,
  p_customer_note text default ''
)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.create_order_from_cart(p_store_id, p_idempotency_key, p_delivery_address, p_customer_note);
$$;

revoke all on function public.create_order_from_cart(uuid, uuid, jsonb, text) from public, anon, authenticated;
grant execute on function public.create_order_from_cart(uuid, uuid, jsonb, text) to authenticated;
