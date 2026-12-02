-- Keep SECURITY DEFINER role helpers outside the exposed Data API schema.
-- Public RPCs remain callable by authenticated users but execute with caller privileges;
-- table grants + RLS policies now authorize every write.

create schema if not exists private authorization postgres;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.has_role(p_role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role_code = p_role
      and ur.status = 'active'
  );
$$;

create or replace function private.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_role('super_admin');
$$;

revoke all on function private.has_role(text) from public, anon, authenticated;
revoke all on function private.is_super_admin() from public, anon, authenticated;
grant execute on function private.has_role(text) to authenticated;
grant execute on function private.is_super_admin() to authenticated;

-- Point every existing policy at the non-exposed helper schema.
alter policy audit_logs_select_admin on public.audit_logs
  using ((select private.is_super_admin()));
alter policy categories_admin_manage on public.categories
  using ((select private.is_super_admin()))
  with check ((select private.is_super_admin()));
alter policy categories_read_authenticated on public.categories
  using (is_active or (select private.is_super_admin()));
alter policy cities_admin_all on public.cities
  using ((select private.is_super_admin()))
  with check ((select private.is_super_admin()));
alter policy countries_admin_all on public.countries
  using ((select private.is_super_admin()))
  with check ((select private.is_super_admin()));
alter policy currencies_admin_all on public.currencies
  using ((select private.is_super_admin()))
  with check ((select private.is_super_admin()));
alter policy products_admin_manage on public.products
  using ((select private.is_super_admin()))
  with check ((select private.is_super_admin()));
alter policy products_partner_insert_own on public.products
  with check ((select private.has_role('partner')) and exists (
    select 1 from public.stores s
    where s.id = products.store_id
      and s.owner_id = (select auth.uid())
      and s.status = 'active'
  ));
alter policy products_partner_update_own on public.products
  using ((select private.has_role('partner')) and exists (
    select 1 from public.stores s
    where s.id = products.store_id
      and s.owner_id = (select auth.uid())
      and s.status = 'active'
  ))
  with check ((select private.has_role('partner')) and exists (
    select 1 from public.stores s
    where s.id = products.store_id
      and s.owner_id = (select auth.uid())
      and s.status = 'active'
  ));
alter policy products_select_authenticated on public.products
  using (
    (status = 'published' and exists (
      select 1 from public.stores s
      where s.id = products.store_id and s.status = 'active'
    ))
    or exists (
      select 1 from public.stores s
      where s.id = products.store_id and s.owner_id = (select auth.uid())
    )
    or (select private.is_super_admin())
  );
alter policy profiles_select_own_or_admin on public.profiles
  using (id = (select auth.uid()) or (select private.is_super_admin()));
alter policy stores_admin_manage on public.stores
  using ((select private.is_super_admin()))
  with check ((select private.is_super_admin()));
alter policy stores_partner_insert_pending on public.stores
  with check (
    owner_id = (select auth.uid())
    and status = 'pending'
    and (select private.has_role('partner'))
  );
alter policy stores_partner_update_own on public.stores
  using (owner_id = (select auth.uid()) and (select private.has_role('partner')))
  with check (owner_id = (select auth.uid()) and (select private.has_role('partner')));
alter policy stores_select_authenticated on public.stores
  using (
    status = 'active'
    or owner_id = (select auth.uid())
    or (select private.is_super_admin())
  );
alter policy user_roles_select_own_or_admin on public.user_roles
  using (user_id = (select auth.uid()) or (select private.is_super_admin()));

alter policy marketplace_product_images_partner_delete on storage.objects
  using (
    bucket_id = 'marketplace-product-images'
    and exists (
      select 1 from public.stores s
      where s.id::text = (storage.foldername(name))[1]
        and s.owner_id = (select auth.uid())
        and (select private.has_role('partner'))
    )
  );
alter policy marketplace_product_images_partner_insert on storage.objects
  with check (
    bucket_id = 'marketplace-product-images'
    and (select private.has_role('partner'))
    and exists (
      select 1 from public.stores s
      where s.id::text = (storage.foldername(name))[1]
        and s.owner_id = (select auth.uid())
        and s.status = 'active'
    )
  );
alter policy marketplace_product_images_partner_update on storage.objects
  using (
    bucket_id = 'marketplace-product-images'
    and exists (
      select 1 from public.stores s
      where s.id::text = (storage.foldername(name))[1]
        and s.owner_id = (select auth.uid())
        and (select private.has_role('partner'))
    )
  )
  with check (
    bucket_id = 'marketplace-product-images'
    and exists (
      select 1 from public.stores s
      where s.id::text = (storage.foldername(name))[1]
        and s.owner_id = (select auth.uid())
        and (select private.has_role('partner'))
    )
  );

-- Allow narrowly-scoped role requests and admin status changes through invoker RPCs.
grant insert (user_id, role_code, status) on public.user_roles to authenticated;
grant update (status) on public.user_roles to authenticated;

create policy user_roles_insert_role_request on public.user_roles
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and role_code in ('partner', 'driver')
    and status = 'pending'
  );

create policy user_roles_admin_update on public.user_roles
  for update to authenticated
  using ((select private.is_super_admin()))
  with check (
    (select private.is_super_admin())
    and role_code in ('customer', 'partner', 'driver')
  );

-- Audit role assignment inserts/updates through the existing protected trigger path.
create trigger user_roles_audit
  after insert or update on public.user_roles
  for each row execute function public.audit_row_change('user_id');

create or replace function public.request_role(p_role text)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  if p_role is null or p_role not in ('partner', 'driver') then
    raise exception 'role cannot be requested' using errcode = '42501';
  end if;

  insert into public.user_roles (user_id, role_code, status)
  values (v_uid, p_role, 'pending')
  on conflict (user_id, role_code) do nothing;
end;
$$;

create or replace function public.admin_set_role_status(
  p_user_id uuid,
  p_role text,
  p_status text
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_old text;
begin
  if not (select private.is_super_admin()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_role is null or p_role not in ('customer', 'partner', 'driver') then
    raise exception 'role cannot be managed here' using errcode = '22023';
  end if;

  if p_status is null or p_status not in ('pending', 'active', 'suspended') then
    raise exception 'invalid status' using errcode = '22023';
  end if;

  select status into v_old
  from public.user_roles
  where user_id = p_user_id and role_code = p_role
  for update;

  if not found then
    raise exception 'role assignment not found' using errcode = 'P0002';
  end if;

  update public.user_roles
  set status = p_status
  where user_id = p_user_id and role_code = p_role;
end;
$$;

revoke all on function public.request_role(text) from public, anon;
revoke all on function public.admin_set_role_status(uuid, text, text) from public, anon;
grant execute on function public.request_role(text) to authenticated;
grant execute on function public.admin_set_role_status(uuid, text, text) to authenticated;

-- Remove the old helpers from the exposed public schema after all policies/RPCs are migrated.
drop function public.has_role(text);
drop function public.is_super_admin();
