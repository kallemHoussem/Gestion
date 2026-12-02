begin;
select plan(13);

insert into auth.users(id,email) values
 ('a1000000-0000-4000-8000-000000000001','partner-a@example.test'),
 ('a1000000-0000-4000-8000-000000000002','partner-b@example.test'),
 ('a1000000-0000-4000-8000-000000000003','partner-admin@example.test');
insert into public.user_roles(user_id,role_code,status) values
 ('a1000000-0000-4000-8000-000000000001','partner','active'),
 ('a1000000-0000-4000-8000-000000000002','partner','active'),
 ('a1000000-0000-4000-8000-000000000003','super_admin','active');
insert into public.stores(id,owner_id,slug,name_i18n,status) values
 ('a2000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001','partner-a-store','{"ar":"متجر أ","fr":"Boutique A","en":"Partner A Store"}','active'),
 ('a2000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000002','partner-b-store','{"ar":"متجر ب","fr":"Boutique B","en":"Partner B Store"}','active');

select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
select lives_ok($$insert into public.stores(owner_id,slug,name_i18n) values ('a1000000-0000-4000-8000-000000000001','partner-a-new-store','{"ar":"متجر جديد","fr":"Nouvelle boutique","en":"New Store"}')$$,'partner can submit a new store for review');
select is((select status from public.stores where slug='partner-a-new-store'),'pending','new partner store is pending by default');
select lives_ok($$update public.stores set name_i18n=jsonb_build_object('ar','متجر أ','fr','Boutique A','en','Partner A Updated') where id='a2000000-0000-4000-8000-000000000001'$$,'partner can edit their own store details');
select is((select name_i18n->>'en' from public.stores where id='a2000000-0000-4000-8000-000000000001'),'Partner A Updated','partner store changes are saved');
select lives_ok($$insert into public.products(store_id,category_id,slug,name_i18n,price,currency_code,inventory_qty) values ('a2000000-0000-4000-8000-000000000001',(select id from public.categories where slug='food'),'partner-a-item','{"ar":"منتج أ","fr":"Produit A","en":"Partner A Product"}',12.500,'TND',5)$$,'partner can create a product in their own active store');
select is((select count(*)::int from public.products where slug='partner-a-item'),1,'partner can read their own draft product');
reset role;

select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
select is((select count(*)::int from public.products where slug='partner-a-item'),0,'another partner cannot read a private draft product');
with changed as (update public.stores set name_i18n=jsonb_build_object('ar','ممنوع','fr','Interdit','en','Forbidden') where id='a2000000-0000-4000-8000-000000000001' returning 1)
select is((select count(*)::int from changed),0,'another partner cannot edit a store they do not own');
with changed as (update public.products set price=1 where slug='partner-a-item' returning 1)
select is((select count(*)::int from changed),0,'another partner cannot update a product they do not own');
select throws_ok($$insert into public.products(store_id,category_id,slug,name_i18n,price,currency_code,inventory_qty) values ('a2000000-0000-4000-8000-000000000001',(select id from public.categories where slug='food'),'partner-b-forbidden','{"ar":"ممنوع","fr":"Interdit","en":"Forbidden"}',1,'TND',1)$$,'42501',null,'another partner cannot add products to a different store');
reset role;

select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
set local role authenticated;
select is((select count(*)::int from public.products where slug='partner-a-item'),1,'super admin can inspect partner products');
select lives_ok($$update public.products set status='published' where slug='partner-a-item'$$,'super admin can publish a partner product');
select is((select status from public.products where slug='partner-a-item'),'published','admin product update is persisted');
select * from finish();
rollback;