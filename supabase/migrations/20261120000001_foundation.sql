-- =============================================================================
-- 20261120000001_foundation.sql
-- Phase 2.1: extensions, updated_at helper, roles, profiles, user_roles,
-- append-only audit log, role helper functions, role RPCs, RLS.
--
-- RULE FOR EVERY FUTURE TABLE IN public:
--   1. enable row level security
--   2. revoke all from anon, authenticated   (Supabase grants broadly by default)
--   3. grant back only what is needed, then add explicit policies
-- =============================================================================

create extension if not exists citext with schema extensions;

-- -----------------------------------------------------------------------------
-- Generic helpers
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.prevent_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception '% is append-only', tg_table_name using errcode = '42501';
end;
$$;

-- -----------------------------------------------------------------------------
-- Roles (lookup table; new roles can be added later without code changes)
-- -----------------------------------------------------------------------------
create table public.roles (
  code text primary key check (code ~ '^[a-z_]{3,32}$'),
  description text not null,
  requires_approval boolean not null default false,
  created_at timestamptz not null default now()
);

insert into public.roles (code, description, requires_approval) values
  ('customer',    'Buys products and services',        false),
  ('partner',     'Sells products or services',        true),
  ('driver',      'Delivers orders',                   true),
  ('super_admin', 'Full platform administration',      true);

-- -----------------------------------------------------------------------------
-- Profiles (one per auth user)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (full_name is null or char_length(full_name) <= 120),
  phone text check (phone is null or phone ~ '^\+?[0-9 ]{6,20}$'),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 500),
  locale text not null default 'fr' check (locale in ('ar', 'fr', 'en')),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- User roles (a user may hold several roles; partner/driver need approval)
-- -----------------------------------------------------------------------------
create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role_code text not null references public.roles (code),
  status text not null default 'pending'
    check (status in ('pending', 'active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, role_code)
);

create index user_roles_role_status_idx on public.user_roles (role_code, status);

create trigger user_roles_set_updated_at
  before update on public.user_roles
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Audit log (append-only). actor_id deliberately has NO foreign key: a FK with
-- ON DELETE SET NULL would try to UPDATE rows and be blocked by the
-- append-only trigger when a user is deleted.
-- -----------------------------------------------------------------------------
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  entity_type text not null,
  entity_id text,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);

create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);
create index audit_logs_actor_idx on public.audit_logs (actor_id, created_at desc);
create index audit_logs_created_idx on public.audit_logs (created_at desc);

create trigger audit_logs_no_update_delete
  before update or delete on public.audit_logs
  for each row execute function public.prevent_mutation();

create trigger audit_logs_no_truncate
  before truncate on public.audit_logs
  for each statement execute function public.prevent_mutation();

-- Only other SECURITY DEFINER functions (same owner) may write audit rows.
create or replace function public.write_audit(
  p_action text,
  p_entity_type text,
  p_entity_id text,
  p_old jsonb default null,
  p_new jsonb default null
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, old_data, new_data)
  values ((select auth.uid()), p_action, p_entity_type, p_entity_id, p_old, p_new);
$$;

revoke all on function public.write_audit(text, text, text, jsonb, jsonb)
  from public, anon, authenticated;

-- Generic row-change audit trigger. Usage:
--   create trigger x after insert or update or delete on public.t
--   for each row execute function public.audit_row_change('id');
-- The argument is the name of the primary-key column.
create or replace function public.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pk text := tg_argv[0];
  v_id text;
begin
  v_id := coalesce(to_jsonb(new) ->> v_pk, to_jsonb(old) ->> v_pk);
  perform public.write_audit(
    lower(tg_op),
    tg_table_name,
    v_id,
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );
  return coalesce(new, old);
end;
$$;

revoke all on function public.audit_row_change() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Role helper functions (used inside RLS policies and RPCs)
-- Roles come ONLY from public.user_roles, never from client-editable metadata.
-- -----------------------------------------------------------------------------
create or replace function public.has_role(p_role text)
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

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role('super_admin');
$$;

revoke all on function public.has_role(text) from public, anon;
revoke all on function public.is_super_admin() from public, anon;
grant execute on function public.has_role(text) to authenticated;
grant execute on function public.is_super_admin() to authenticated;

-- -----------------------------------------------------------------------------
-- New-user trigger: create profile + active customer role.
-- raw_user_meta_data is user-controlled, so it is used ONLY for display name
-- and a validated locale. It is never used to decide a role.
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_locale text := new.raw_user_meta_data ->> 'locale';
  v_name text := left(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 120);
begin
  if v_locale is null or v_locale not in ('ar', 'fr', 'en') then
    v_locale := 'fr';
  end if;

  insert into public.profiles (id, full_name, locale)
  values (new.id, v_name, v_locale);

  insert into public.user_roles (user_id, role_code, status)
  values (new.id, 'customer', 'active');

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- RPC: a signed-in user asks to become a partner or driver (status = pending)
-- -----------------------------------------------------------------------------
create or replace function public.request_role(p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_rows integer;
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

  get diagnostics v_rows = row_count;

  if v_rows > 0 then
    perform public.write_audit(
      'role.requested', 'user_role', v_uid::text || ':' || p_role,
      null, jsonb_build_object('role', p_role, 'status', 'pending')
    );
  end if;
end;
$$;

revoke all on function public.request_role(text) from public, anon;
grant execute on function public.request_role(text) to authenticated;

-- -----------------------------------------------------------------------------
-- RPC: super admin approves / suspends a customer, partner or driver role.
-- The super_admin role itself can only be granted with direct SQL by the
-- project owner (see docs), never through the API.
-- -----------------------------------------------------------------------------
create or replace function public.admin_set_role_status(
  p_user_id uuid,
  p_role text,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old text;
begin
  if not public.is_super_admin() then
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

  perform public.write_audit(
    'role.status_changed', 'user_role', p_user_id::text || ':' || p_role,
    jsonb_build_object('status', v_old),
    jsonb_build_object('status', p_status)
  );
end;
$$;

revoke all on function public.admin_set_role_status(uuid, text, text) from public, anon;
grant execute on function public.admin_set_role_status(uuid, text, text) to authenticated;

-- -----------------------------------------------------------------------------
-- Row Level Security + explicit table privileges
-- -----------------------------------------------------------------------------
alter table public.roles      enable row level security;
alter table public.profiles   enable row level security;
alter table public.user_roles enable row level security;
alter table public.audit_logs enable row level security;

revoke all on public.roles, public.profiles, public.user_roles, public.audit_logs
  from anon, authenticated;

grant select on public.roles      to authenticated;
grant select on public.user_roles to authenticated;
grant select on public.audit_logs to authenticated;
grant select on public.profiles   to authenticated;
-- Users may edit only these columns of their own profile:
grant update (full_name, phone, avatar_url, locale) on public.profiles to authenticated;

create policy roles_select_authenticated on public.roles
  for select to authenticated
  using (true);

create policy profiles_select_own_or_admin on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_super_admin()));

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy user_roles_select_own_or_admin on public.user_roles
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_super_admin()));

create policy audit_logs_select_admin on public.audit_logs
  for select to authenticated
  using ((select public.is_super_admin()));

-- No INSERT/UPDATE/DELETE policies on user_roles or audit_logs: all writes go
-- through the SECURITY DEFINER functions above.
