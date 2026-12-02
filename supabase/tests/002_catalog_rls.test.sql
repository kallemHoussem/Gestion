begin;
select plan(10);
insert into auth.users(id,email) values
 ('d0000000-0000-0000-0000-000000000004','partner@example.test'),
 ('e0000000-0000-0000-0000-000000000005','customer@example.test');
insert into public.user_roles(user_id,role_code,status) values
 ('d0000000-0000-0000-0000-000000000004','partner','active');
insert into public.stores(id,owner_id,slug,name_i18n,status) values
 ('f0000000-0000-0000-0000-000000000006','d0000000-0000-0000-0000-000000000004','partner-store','{"ar":"متجر الشريك","fr":"Boutique partenaire","en":"Partner store"}','active'),
 ('a1000000-0000-0000-0000-000000000001','d0000000-0000-0000-0000-000000000004','pending-store','{"ar":"متجر قيد المراجعة","fr":"Boutique en attente","en":"Pending store"}','pending');
insert into public.products(id,store_id,slug,name_i18n,price,currency_code,status) values
 ('b1000000-0000-0000-0000-000000000001','f0000000-0000-0000-0000-000000000006','published-item','{"ar":"منتج منشور","fr":"Produit publié","en":"Published item"}',12.500,'TND','published'),
 ('c1000000-0000-0000-0000-000000000002','f0000000-0000-0000-0000-000000000006','draft-item','{"ar":"مسودة","fr":"Brouillon","en":"Draft"}',9.000,'TND','draft');
select set_config('request.jwt.claims','{"sub":"e0000000-0000-0000-0000-000000000005","role":"authenticated"}',true);
set local role authenticated;
select is((select count(*)::int from public.products),1,'customer sees only published products from active stores');
select is((select count(*)::int from public.stores),1,'customer cannot see pending partner stores');
select throws_ok($$insert into public.stores(owner_id,slug,name_i18n) values ('e0000000-0000-0000-0000-000000000005','bad-store','{"ar":"x","fr":"x","en":"x"}')$$,'42501',null,'customer cannot create a store without active partner role');
select is((with changed as (update public.products set price=1 where id='b1000000-0000-0000-0000-000000000001' returning 1) select count(*)::int from changed),0,'customer cannot edit partner products');
reset role;
select set_config('request.jwt.claims','{"role":"anon"}',true);
set local role anon;
select is((select count(*)::int from public.products),1,'anonymous visitor sees only published products in active stores');
select is((select count(*)::int from public.categories),5,'anonymous visitor can browse active categories');
reset role;
select set_config('request.jwt.claims','{"sub":"d0000000-0000-0000-0000-000000000004","role":"authenticated"}',true);
set local role authenticated;
select is((select count(*)::int from public.products),2,'partner can see own published and draft products');
select lives_ok($$update public.products set price=13.000 where id='b1000000-0000-0000-0000-000000000001'$$,'partner can update own product price');
select throws_ok($$update public.products set store_id='a1000000-0000-0000-0000-000000000001' where id='b1000000-0000-0000-0000-000000000001'$$,'42501',null,'partner cannot move product into a store they do not own');
select ok((select count(*)=5 from public.categories where is_active),'active marketplace categories are readable');
select * from finish();
rollback;