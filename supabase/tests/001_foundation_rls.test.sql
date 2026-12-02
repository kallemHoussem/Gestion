-- Run with: supabase test db   (requires the local stack: supabase start)
-- A = ordinary customer, B = another customer, C = super admin.
begin;
select plan(18);

-- Setup (as the privileged test role). The signup trigger creates profiles + customer roles.
insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-000000000001', 'a@example.test'),
  ('b0000000-0000-0000-0000-000000000002', 'b@example.test'),
  ('c0000000-0000-0000-0000-000000000003', 'c@example.test');

-- super_admin is granted only by direct SQL, never through the API
insert into public.user_roles (user_id, role_code, status)
values ('c0000000-0000-0000-0000-000000000003', 'super_admin', 'active');

select is(
  (select count(*)::int from public.profiles
    where id in ('a0000000-0000-0000-0000-000000000001',
                 'b0000000-0000-0000-0000-000000000002',
                 'c0000000-0000-0000-0000-000000000003')),
  3, 'signup trigger created a profile for each user');

select is(
  (select status from public.user_roles
    where user_id = 'a0000000-0000-0000-0000-000000000001' and role_code = 'customer'),
  'active', 'signup trigger granted an active customer role');

-- ---- act as customer A ------------------------------------------------------
select set_config('request.jwt.claims',
  '{"sub":"a0000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
set local role authenticated;

select is((select count(*)::int from public.profiles), 1,
  'A sees only their own profile');

select throws_ok(
  $$ insert into public.user_roles (user_id, role_code, status)
     values ('a0000000-0000-0000-0000-000000000001', 'super_admin', 'active') $$,
  '42501', null, 'A cannot insert roles directly');

select lives_ok(
  $$ update public.profiles set locale = 'ar'
     where id = 'a0000000-0000-0000-0000-000000000001' $$,
  'A can update their own locale');

select throws_ok(
  $$ update public.profiles set deleted_at = now()
     where id = 'a0000000-0000-0000-0000-000000000001' $$,
  '42501', null, 'A cannot change columns outside the allowed list');

select lives_ok($$ select public.request_role('partner') $$,
  'A can request the partner role');

select throws_ok($$ select public.request_role('super_admin') $$,
  '42501', null, 'A cannot request super_admin');

select is(
  (select status from public.user_roles where role_code = 'partner'),
  'pending', 'partner role starts as pending');

select throws_ok(
  $$ select public.admin_set_role_status(
       'a0000000-0000-0000-0000-000000000001', 'partner', 'active') $$,
  '42501', null, 'A cannot approve their own role');

select is((select count(*)::int from public.audit_logs), 0,
  'A cannot read audit logs');

select is(public.has_role('partner'), false,
  'pending partner role does not count as active');

-- ---- act as super admin C ---------------------------------------------------
reset role;
select set_config('request.jwt.claims',
  '{"sub":"c0000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
set local role authenticated;

select lives_ok(
  $$ select public.admin_set_role_status(
       'a0000000-0000-0000-0000-000000000001', 'partner', 'active') $$,
  'super admin can approve a partner role');

select is(
  (select count(*)::int from public.audit_logs where action = 'role.status_changed'),
  1, 'approval was written to the audit log');

-- ---- back to A: role is now active ------------------------------------------
reset role;
select set_config('request.jwt.claims',
  '{"sub":"a0000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
set local role authenticated;

select is(public.has_role('partner'), true,
  'approved partner role is now active');

-- ---- audit log is append-only even for the privileged role -------------------
reset role;
select throws_ok(
  $$ update public.audit_logs set action = 'tampered' $$,
  '42501', null, 'audit log rows cannot be updated');

-- ---- anonymous visitor ------------------------------------------------------
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;

select ok((select count(*) from public.countries) >= 1,
  'anonymous visitors can read active countries');

select throws_ok(
  $$ insert into public.countries (iso2, name_i18n, currency_code)
     values ('XX', '{"ar":"x","fr":"x","en":"x"}', 'TND') $$,
  '42501', null, 'anonymous visitors cannot write countries');

select * from finish();
rollback;
