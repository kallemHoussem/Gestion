begin;
select plan(17);

select is(to_regprocedure('public.has_role(text)')::text, null, 'internal has_role helper is not exposed in public');
select is(to_regprocedure('public.is_super_admin()')::text, null, 'internal admin helper is not exposed in public');

select ok(not p.prosecdef, 'request_role runs with caller privileges')
from pg_proc p where p.oid='public.request_role(text)'::regprocedure;
select ok(not p.prosecdef, 'admin_set_role_status runs with caller privileges')
from pg_proc p where p.oid='public.admin_set_role_status(uuid,text,text)'::regprocedure;

select ok(coalesce((select p.prosecdef from pg_proc p where p.oid=to_regprocedure('private.has_role(text)')),false), 'private.has_role remains SECURITY DEFINER for safe RLS evaluation');
select ok(coalesce((select p.prosecdef from pg_proc p where p.oid=to_regprocedure('private.is_super_admin()')),false), 'private.is_super_admin remains SECURITY DEFINER for safe RLS evaluation');

select ok(not has_function_privilege('anon','private.has_role(text)','EXECUTE'), 'anonymous role cannot execute private role helper');
select ok(has_function_privilege('authenticated','private.has_role(text)','EXECUTE'), 'authenticated role can evaluate private role helper in RLS');
select ok(not has_function_privilege('anon','public.request_role(text)','EXECUTE'), 'anonymous role cannot request an elevated role');
select ok(has_function_privilege('authenticated','public.request_role(text)','EXECUTE'), 'authenticated role can request partner or driver role');
select ok(not has_function_privilege('anon','public.admin_set_role_status(uuid,text,text)','EXECUTE'), 'anonymous role cannot call role administration RPC');
select ok(has_function_privilege('authenticated','public.admin_set_role_status(uuid,text,text)','EXECUTE'), 'authenticated role can call protected role administration RPC');

select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prosecdef and has_function_privilege('authenticated',p.oid,'EXECUTE')),0,'no SECURITY DEFINER function remains executable by authenticated users in public');

insert into auth.users(id,email) values
 ('e0000000-0000-0000-0000-000000000005','security-customer@example.test'),
 ('d0000000-0000-0000-0000-000000000004','security-admin@example.test');
insert into public.user_roles(user_id,role_code,status) values
 ('d0000000-0000-0000-0000-000000000004','super_admin','active');

select set_config('request.jwt.claims','{"sub":"e0000000-0000-0000-0000-000000000005","role":"authenticated"}',true);
set local role authenticated;
select lives_ok($$select public.request_role('partner')$$,'customer can safely request partner role');
select is((select status from public.user_roles where user_id='e0000000-0000-0000-0000-000000000005' and role_code='partner'),'pending','requested partner role remains pending');
reset role;

select set_config('request.jwt.claims','{"sub":"d0000000-0000-0000-0000-000000000004","role":"authenticated"}',true);
set local role authenticated;
select lives_ok($$select public.admin_set_role_status('e0000000-0000-0000-0000-000000000005','partner','active')$$,'super admin can approve partner role');
select is((select status from public.user_roles where user_id='e0000000-0000-0000-0000-000000000005' and role_code='partner'),'active','approved partner role becomes active');
select * from finish();
rollback;
