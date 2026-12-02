-- Consolidate permissive RLS policies without changing the intended access model.
-- One authenticated policy per table/command avoids repeated OR evaluation by Postgres.

-- Categories
drop policy categories_admin_manage on public.categories;
drop policy categories_read_authenticated on public.categories;

create policy categories_select_authenticated on public.categories
  for select to authenticated
  using (is_active or (select private.is_super_admin()));
create policy categories_insert_admin on public.categories
  for insert to authenticated
  with check ((select private.is_super_admin()));
create policy categories_update_admin on public.categories
  for update to authenticated
  using ((select private.is_super_admin()))
  with check ((select private.is_super_admin()));
create policy categories_delete_admin on public.categories
  for delete to authenticated
  using ((select private.is_super_admin()));

-- Cities
drop policy cities_admin_all on public.cities;
drop policy cities_select_active on public.cities;
create policy cities_select_anon on public.cities
  for select to anon using (is_active and deleted_at is null);
create policy cities_select_authenticated on public.cities
  for select to authenticated
  using ((is_active and deleted_at is null) or (select private.is_super_admin()));
create policy cities_insert_admin on public.cities
  for insert to authenticated with check ((select private.is_super_admin()));
create policy cities_update_admin on public.cities
  for update to authenticated
  using ((select private.is_super_admin()))
  with check ((select private.is_super_admin()));
create policy cities_delete_admin on public.cities
  for delete to authenticated using ((select private.is_super_admin()));

-- Countries
drop policy countries_admin_all on public.countries;
drop policy countries_select_active on public.countries;
create policy countries_select_anon on public.countries
  for select to anon using (is_active and deleted_at is null);
create policy countries_select_authenticated on public.countries
  for select to authenticated
  using ((is_active and deleted_at is null) or (select private.is_super_admin()));
create policy countries_insert_admin on public.countries
  for insert to authenticated with check ((select private.is_super_admin()));
create policy countries_update_admin on public.countries
  for update to authenticated
  using ((select private.is_super_admin()))
  with check ((select private.is_super_admin()));
create policy countries_delete_admin on public.countries
  for delete to authenticated using ((select private.is_super_admin()));

-- Currencies
drop policy currencies_admin_all on public.currencies;
drop policy currencies_select_active on public.currencies;
create policy currencies_select_anon on public.currencies
  for select to anon using (is_active);
create policy currencies_select_authenticated on public.currencies
  for select to authenticated
  using (is_active or (select private.is_super_admin()));
create policy currencies_insert_admin on public.currencies
  for insert to authenticated with check ((select private.is_super_admin()));
create policy currencies_update_admin on public.currencies
  for update to authenticated
  using ((select private.is_super_admin()))
  with check ((select private.is_super_admin()));
create policy currencies_delete_admin on public.currencies
  for delete to authenticated using ((select private.is_super_admin()));

-- Products: merge admin and partner access into one policy for each write action.
drop policy products_admin_manage on public.products;
drop policy products_partner_insert_own on public.products;
drop policy products_select_authenticated on public.products;
drop policy products_partner_update_own on public.products;

create policy products_select_authenticated on public.products
  for select to authenticated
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
create policy products_insert_authenticated on public.products
  for insert to authenticated
  with check (
    (select private.is_super_admin())
    or (
      (select private.has_role('partner'))
      and exists (
        select 1 from public.stores s
        where s.id = products.store_id
          and s.owner_id = (select auth.uid())
          and s.status = 'active'
      )
    )
  );
create policy products_update_authenticated on public.products
  for update to authenticated
  using (
    (select private.is_super_admin())
    or (
      (select private.has_role('partner'))
      and exists (
        select 1 from public.stores s
        where s.id = products.store_id
          and s.owner_id = (select auth.uid())
          and s.status = 'active'
      )
    )
  )
  with check (
    (select private.is_super_admin())
    or (
      (select private.has_role('partner'))
      and exists (
        select 1 from public.stores s
        where s.id = products.store_id
          and s.owner_id = (select auth.uid())
          and s.status = 'active'
      )
    )
  );
create policy products_delete_admin on public.products
  for delete to authenticated using ((select private.is_super_admin()));

-- Stores: merge admin and partner access into one policy for each write action.
drop policy stores_admin_manage on public.stores;
drop policy stores_partner_insert_pending on public.stores;
drop policy stores_select_authenticated on public.stores;
drop policy stores_partner_update_own on public.stores;

create policy stores_select_authenticated on public.stores
  for select to authenticated
  using (
    status = 'active'
    or owner_id = (select auth.uid())
    or (select private.is_super_admin())
  );
create policy stores_insert_authenticated on public.stores
  for insert to authenticated
  with check (
    (select private.is_super_admin())
    or (
      owner_id = (select auth.uid())
      and status = 'pending'
      and (select private.has_role('partner'))
    )
  );
create policy stores_update_authenticated on public.stores
  for update to authenticated
  using (
    (select private.is_super_admin())
    or (owner_id = (select auth.uid()) and (select private.has_role('partner')))
  )
  with check (
    (select private.is_super_admin())
    or (owner_id = (select auth.uid()) and (select private.has_role('partner')))
  );
create policy stores_delete_admin on public.stores
  for delete to authenticated using ((select private.is_super_admin()));

-- Cover the products.currency_code foreign key for efficient referenced-row changes.
create index if not exists products_currency_code_idx
  on public.products (currency_code);
