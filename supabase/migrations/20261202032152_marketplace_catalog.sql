-- Marketplace catalog foundation: stores, categories, products and product media.
create table public.stores (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete restrict,
 city_id uuid references public.cities(id) on delete set null,
 slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug)<=80),
 name_i18n jsonb not null check (jsonb_typeof(name_i18n)='object' and name_i18n ?& array['ar','fr','en']),
 description_i18n jsonb not null default '{}'::jsonb check (jsonb_typeof(description_i18n)='object'),
 logo_path text check (logo_path is null or char_length(logo_path)<=500),
 status text not null default 'pending' check (status in ('pending','active','suspended')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index stores_owner_idx on public.stores(owner_id);
create index stores_city_status_idx on public.stores(city_id,status);
create trigger stores_set_updated_at before update on public.stores for each row execute function public.set_updated_at();
create trigger stores_audit after insert or update or delete on public.stores for each row execute function public.audit_row_change('id');

create table public.categories (
 id uuid primary key default gen_random_uuid(),
 parent_id uuid references public.categories(id) on delete restrict,
 slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug)<=80),
 name_i18n jsonb not null check (jsonb_typeof(name_i18n)='object' and name_i18n ?& array['ar','fr','en']),
 icon text check (icon is null or char_length(icon)<=80),
 sort_order integer not null default 0, is_active boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index categories_parent_sort_idx on public.categories(parent_id,sort_order);
create trigger categories_set_updated_at before update on public.categories for each row execute function public.set_updated_at();
create trigger categories_audit after insert or update or delete on public.categories for each row execute function public.audit_row_change('id');

create table public.products (
 id uuid primary key default gen_random_uuid(),
 store_id uuid not null references public.stores(id) on delete restrict,
 category_id uuid references public.categories(id) on delete set null,
 sku text check (sku is null or char_length(sku) between 1 and 80),
 slug text not null check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug)<=100),
 name_i18n jsonb not null check (jsonb_typeof(name_i18n)='object' and name_i18n ?& array['ar','fr','en']),
 description_i18n jsonb not null default '{}'::jsonb check (jsonb_typeof(description_i18n)='object'),
 price numeric(14,3) not null check (price>=0),
 currency_code text not null references public.currencies(code),
 inventory_qty integer not null default 0 check (inventory_qty>=0),
 image_paths text[] not null default '{}'::text[] check (cardinality(image_paths)<=10),
 status text not null default 'draft' check (status in ('draft','published','archived')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(store_id,slug), unique(store_id,sku)
);
create index products_store_status_idx on public.products(store_id,status);
create index products_category_status_idx on public.products(category_id,status);
create index products_published_created_idx on public.products(created_at desc) where status='published';
create trigger products_set_updated_at before update on public.products for each row execute function public.set_updated_at();
create trigger products_audit after insert or update or delete on public.products for each row execute function public.audit_row_change('id');

alter table public.stores enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
revoke all on public.stores,public.categories,public.products from anon,authenticated;
grant select on public.stores,public.categories,public.products to anon,authenticated;
grant insert(owner_id,city_id,slug,name_i18n,description_i18n,logo_path) on public.stores to authenticated;
grant update(city_id,name_i18n,description_i18n,logo_path) on public.stores to authenticated;
grant insert(store_id,category_id,sku,slug,name_i18n,description_i18n,price,currency_code,inventory_qty,image_paths) on public.products to authenticated;
grant update(category_id,sku,slug,name_i18n,description_i18n,price,currency_code,inventory_qty,image_paths,status) on public.products to authenticated;
grant insert,update on public.categories to authenticated;

create policy stores_public_select_anon on public.stores for select to anon
 using(status='active');
create policy stores_select_authenticated on public.stores for select to authenticated
 using(status='active' or owner_id=(select auth.uid()) or (select public.is_super_admin()));
create policy stores_partner_insert_pending on public.stores for insert to authenticated
 with check(owner_id=(select auth.uid()) and status='pending' and (select public.has_role('partner')));
create policy stores_partner_update_own on public.stores for update to authenticated
 using(owner_id=(select auth.uid()) and (select public.has_role('partner')))
 with check(owner_id=(select auth.uid()) and (select public.has_role('partner')));
create policy stores_admin_manage on public.stores for all to authenticated
 using((select public.is_super_admin())) with check((select public.is_super_admin()));

create policy categories_active_read_anon on public.categories for select to anon
 using(is_active);
create policy categories_read_authenticated on public.categories for select to authenticated
 using(is_active or (select public.is_super_admin()));
create policy categories_admin_manage on public.categories for all to authenticated
 using((select public.is_super_admin())) with check((select public.is_super_admin()));

create policy products_public_select_anon on public.products for select to anon
 using(status='published' and exists(
  select 1 from public.stores s where s.id=store_id and s.status='active'
 ));
create policy products_select_authenticated on public.products for select to authenticated
 using(
  (status='published' and exists(select 1 from public.stores s where s.id=store_id and s.status='active'))
  or exists(select 1 from public.stores s where s.id=store_id and s.owner_id=(select auth.uid()))
  or (select public.is_super_admin())
 );
create policy products_partner_insert_own on public.products for insert to authenticated
 with check((select public.has_role('partner')) and exists(
  select 1 from public.stores s where s.id=store_id and s.owner_id=(select auth.uid()) and s.status='active'
 ));
create policy products_partner_update_own on public.products for update to authenticated
 using((select public.has_role('partner')) and exists(
  select 1 from public.stores s where s.id=store_id and s.owner_id=(select auth.uid()) and s.status='active'
 ))
 with check((select public.has_role('partner')) and exists(
  select 1 from public.stores s where s.id=store_id and s.owner_id=(select auth.uid()) and s.status='active'
 ));
create policy products_admin_manage on public.products for all to authenticated
 using((select public.is_super_admin())) with check((select public.is_super_admin()));

insert into public.categories(slug,name_i18n,icon,sort_order) values
 ('food','{"ar":"مأكولات","fr":"Alimentation","en":"Food"}','utensils',1),
 ('fashion','{"ar":"لبسة","fr":"Mode","en":"Fashion"}','shirt',2),
 ('home','{"ar":"دار وديكور","fr":"Maison","en":"Home"}','house',3),
 ('beauty','{"ar":"جمال وعناية","fr":"Beauté","en":"Beauty"}','sparkles',4),
 ('electronics','{"ar":"إلكترونيات","fr":"Électronique","en":"Electronics"}','headphones',5)
on conflict(slug) do nothing;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('marketplace-product-images','marketplace-product-images',true,5242880,array['image/jpeg','image/png','image/webp','image/avif'])
on conflict(id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create policy marketplace_product_images_public_read on storage.objects for select to anon,authenticated
 using(bucket_id='marketplace-product-images');
create policy marketplace_product_images_partner_insert on storage.objects for insert to authenticated
 with check(bucket_id='marketplace-product-images' and (select public.has_role('partner')) and exists(
  select 1 from public.stores s where s.id::text=(storage.foldername(name))[1] and s.owner_id=(select auth.uid()) and s.status='active'
 ));
create policy marketplace_product_images_partner_update on storage.objects for update to authenticated
 using(bucket_id='marketplace-product-images' and exists(
  select 1 from public.stores s where s.id::text=(storage.foldername(name))[1] and s.owner_id=(select auth.uid()) and (select public.has_role('partner'))
 ))
 with check(bucket_id='marketplace-product-images' and exists(
  select 1 from public.stores s where s.id::text=(storage.foldername(name))[1] and s.owner_id=(select auth.uid()) and (select public.has_role('partner'))
 ));
create policy marketplace_product_images_partner_delete on storage.objects for delete to authenticated
 using(bucket_id='marketplace-product-images' and exists(
  select 1 from public.stores s where s.id::text=(storage.foldername(name))[1] and s.owner_id=(select auth.uid()) and (select public.has_role('partner'))
 ));