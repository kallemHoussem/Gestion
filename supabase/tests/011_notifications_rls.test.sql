begin;
select plan(12);
insert into auth.users(id,email) values
('a1000000-0000-4000-8000-000000000001','notify-customer@test.invalid'),
('a1000000-0000-4000-8000-000000000002','notify-partner@test.invalid'),
('a1000000-0000-4000-8000-000000000003','notify-driver@test.invalid'),
('a1000000-0000-4000-8000-000000000004','notify-admin@test.invalid'),
('a1000000-0000-4000-8000-000000000005','notify-outsider@test.invalid');
insert into public.user_roles(user_id,role_code,status) values
('a1000000-0000-4000-8000-000000000002','partner','active'),
('a1000000-0000-4000-8000-000000000003','driver','active'),
('a1000000-0000-4000-8000-000000000004','super_admin','active');
insert into public.stores(id,owner_id,slug,name_i18n,status) values
('a2000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000002','notify-store','{"ar":"متجر","fr":"Boutique","en":"Store"}','active');
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000001","role":"authenticated"}',true);set local role authenticated;
select is((select count(*)::int from public.notifications),0,'customer starts with no notifications');
reset role;
insert into public.orders(id,customer_id,store_id,idempotency_key,currency_code,subtotal,delivery_fee,total,delivery_address,assigned_driver_id)
values('a3000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001','a4000000-0000-4000-8000-000000000001','TND',10,2,12,'{"fullName":"Customer"}','a1000000-0000-4000-8000-000000000003');
select is((select count(*)::int from public.notifications),3,'order creation notifies customer partner and assigned driver');
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000001","role":"authenticated"}',true);set local role authenticated;
select is((select count(*)::int from public.notifications),1,'customer can read own notification only');
select ok((select href like '/en/orders/%' from public.notifications limit 1),'customer notification links to order');
select throws_ok($$insert into public.notifications(user_id,event_type,title,body,href) values(auth.uid(),'order_placed','x','x','/en/orders')$$,'42501',null,'client cannot create notifications');
select lives_ok($$update public.notifications set read_at=now() where user_id=auth.uid()$$,'customer can mark own notification read');
select is((select count(*)::int from public.notifications where read_at is not null),1,'read state persisted');
reset role;
update public.orders set status='confirmed' where id='a3000000-0000-4000-8000-000000000001';
insert into public.orders(id,customer_id,store_id,idempotency_key,currency_code,subtotal,delivery_fee,total,delivery_address)
values('a3000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001','a4000000-0000-4000-8000-000000000002','TND',5,2,7,'{"fullName":"Customer"}');
update public.orders set assigned_driver_id='a1000000-0000-4000-8000-000000000003' where id='a3000000-0000-4000-8000-000000000002';
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000002","role":"authenticated"}',true);set local role authenticated;
select is((select count(*)::int from public.notifications),3,'partner receives each new order and status notifications');
reset role;
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000003","role":"authenticated"}',true);set local role authenticated;
select is((select count(*)::int from public.notifications),3,'driver receives initial order and later assignment notifications');
reset role;
insert into public.user_roles(user_id,role_code,status) values('a1000000-0000-4000-8000-000000000005','partner','pending');
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000004","role":"authenticated"}',true);set local role authenticated;
select is((select count(*)::int from public.notifications where event_type='role_requested'),1,'admin receives role request notification');
reset role;
update public.user_roles set status='active' where user_id='a1000000-0000-4000-8000-000000000005' and role_code='partner';
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000005","role":"authenticated"}',true);set local role authenticated;
select is((select count(*)::int from public.notifications),1,'user receives role approval notification');
reset role;
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000001","role":"authenticated"}',true);set local role authenticated;
select is((select count(*)::int from public.notifications),3,'unrelated customer sees only own notifications');
reset role;
select * from finish();rollback;
