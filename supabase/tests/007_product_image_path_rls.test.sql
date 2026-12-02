begin;
select plan(7);
insert into auth.users(id,email) values
 ('c1000000-0000-4000-8000-000000000001','image-path-partner@example.test');
insert into public.user_roles(user_id,role_code,status)
values ('c1000000-0000-4000-8000-000000000001','partner','active');
insert into public.stores(id,owner_id,slug,name_i18n,status)
values ('c2000000-0000-4000-8000-000000000001','c1000000-0000-4000-8000-000000000001','image-path-store',
 '{"ar":"متجر الصور","fr":"Boutique images","en":"Image Path Store"}','active');
insert into public.products(id,store_id,category_id,slug,name_i18n,price,currency_code,inventory_qty)
values ('c3000000-0000-4000-8000-000000000001','c2000000-0000-4000-8000-000000000001',
 (select id from public.categories where slug='food'),'image-path-product',
 '{"ar":"منتج الصور","fr":"Produit image","en":"Image Path Product"}',10,'TND',1);

select ok(private.product_image_paths_valid(
 'c2000000-0000-4000-8000-000000000001','c3000000-0000-4000-8000-000000000001',
 array['c2000000-0000-4000-8000-000000000001/c3000000-0000-4000-8000-000000000001/c4000000-0000-4000-8000-000000000004.webp']
),'valid image paths are scoped to their store and product');
select ok(private.product_image_paths_valid(
 'c2000000-0000-4000-8000-000000000001','c3000000-0000-4000-8000-000000000001',array[]::text[]
),'empty image list is valid');
select ok(not private.product_image_paths_valid(
 'c2000000-0000-4000-8000-000000000001','c3000000-0000-4000-8000-000000000001',
 array['c2000000-0000-4000-8000-000000000002/c3000000-0000-4000-8000-000000000001/c4000000-0000-4000-8000-000000000004.webp']
),'cross-store image paths are rejected');
select ok(not private.product_image_paths_valid(
 'c2000000-0000-4000-8000-000000000001','c3000000-0000-4000-8000-000000000001',
 array['c2000000-0000-4000-8000-000000000001/c3000000-0000-4000-8000-000000000001/c4000000-0000-4000-8000-000000000004.gif']
),'unsupported image extensions are rejected');
select ok(not private.product_image_paths_valid(
 'c2000000-0000-4000-8000-000000000001','c3000000-0000-4000-8000-000000000001',
 array_fill('c2000000-0000-4000-8000-000000000001/c3000000-0000-4000-8000-000000000001/c4000000-0000-4000-8000-000000000004.webp'::text,array[11])
),'more than ten image paths are rejected');
select set_config('request.jwt.claims','{"sub":"c1000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
select lives_ok($$update public.products set image_paths=array['c2000000-0000-4000-8000-000000000001/c3000000-0000-4000-8000-000000000001/c4000000-0000-4000-8000-000000000004.webp'] where id='c3000000-0000-4000-8000-000000000001'$$,'partner can save a correctly scoped image path');
select throws_ok($$update public.products set image_paths=array['c2000000-0000-4000-8000-000000000002/c3000000-0000-4000-8000-000000000001/c4000000-0000-4000-8000-000000000004.webp'] where id='c3000000-0000-4000-8000-000000000001'$$,'23514',null,'database rejects a path belonging to another store');
select * from finish();
rollback;
