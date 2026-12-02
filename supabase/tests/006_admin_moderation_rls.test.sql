begin;
select plan(14);

insert into auth.users(id,email) values
 ('b1000000-0000-4000-8000-000000000001','admin-guard-partner@example.test'),
 ('b1000000-0000-4000-8000-000000000002','admin-guard-admin@example.test'),
 ('b1000000-0000-4000-8000-000000000003','admin-guard-driver@example.test');
insert into public.user_roles(user_id,role_code,status) values
 ('b1000000-0000-4000-8000-000000000001','partner','active'),
 ('b1000000-0000-4000-8000-000000000002','super_admin','active'),
 ('b1000000-0000-4000-8000-000000000003','driver','pending');
insert into public.stores(id,owner_id,slug,name_i18n,status) values
 ('b2000000-0000-4000-8000-000000000001','b1000000-0000-4000-8000-000000000001','admin-guard-store','{"ar":"متجر","fr":"Boutique","en":"Guard Store"}','pending'),
 ('b2000000-0000-4000-8000-000000000002','b1000000-0000-4000-8000-000000000001','admin-guard-active-store','{"ar":"متجر نشط","fr":"Boutique active","en":"Active Store"}','active');
insert into public.products(store_id,category_id,slug,name_i18n,price,currency_code,inventory_qty)
values ('b2000000-0000-4000-8000-000000000002',(select id from public.categories where slug='food'),
 'admin-guard-product','{"ar":"منتج","fr":"Produit","en":"Guard Product"}',10,'TND',3);

select set_config('request.jwt.claims','{"sub":"b1000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
select is((select count(*)::int from public.user_roles where user_id='b1000000-0000-4000-8000-000000000002'),0,'partner cannot inspect another account roles');
select throws_ok($$select public.admin_set_role_status('b1000000-0000-4000-8000-000000000003','driver','active')$$,'42501',null,'partner cannot approve a driver role');
select throws_ok($$select private.admin_set_store_status('b2000000-0000-4000-8000-000000000001','active')$$,'42501',null,'partner cannot call the private store moderation function');
select throws_ok($$update public.stores set status='active' where id='b2000000-0000-4000-8000-000000000001'$$,'42501',null,'partner has no direct store status update privilege');
reset role;

select set_config('request.jwt.claims','{"sub":"b1000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
select ok(has_function_privilege('authenticated','private.admin_set_store_status(uuid,text)','EXECUTE'),'authenticated can invoke the admin-gated store status RPC');
select ok(not has_function_privilege('anon','private.admin_set_store_status(uuid,text)','EXECUTE'),'anonymous users cannot invoke the store status RPC');
select is((select count(*)::int from public.user_roles where user_id='b1000000-0000-4000-8000-000000000003' and status='pending'),1,'admin can inspect pending driver applications');
select lives_ok($$select public.admin_set_role_status('b1000000-0000-4000-8000-000000000003','driver','active')$$,'admin can approve a driver role');
select is((select status from public.user_roles where user_id='b1000000-0000-4000-8000-000000000003' and role_code='driver'),'active','driver role approval is persisted');
select lives_ok($$select private.admin_set_store_status('b2000000-0000-4000-8000-000000000001','active')$$,'admin can approve a pending store');
select is((select status from public.stores where id='b2000000-0000-4000-8000-000000000001'),'active','store approval is persisted');
select lives_ok($$update public.products set status='published' where slug='admin-guard-product'$$,'admin can publish a product');
select is((select status from public.products where slug='admin-guard-product'),'published','product moderation is persisted');
select is((select count(*)::int from public.audit_logs where entity_type='store' and entity_id='b2000000-0000-4000-8000-000000000001' and action='store_status_changed'),1,'store status changes create an audit record');
select * from finish();
rollback;
