-- =============================================================================
-- 20261120000002_geography.sql
-- Phase 2.1: currencies, countries, cities (managed by super admin, no code
-- changes needed to add a country or city). Delivery zones come in a later phase.
--
-- Money note: minor_unit_exponent is per currency. TND has 3 decimals
-- (1 dinar = 1000 millimes), so never assume 100 minor units per unit.
-- =============================================================================

create table public.currencies (
  code text primary key check (code ~ '^[A-Z]{3}$'),
  name_i18n jsonb not null
    check (jsonb_typeof(name_i18n) = 'object' and name_i18n ?& array['ar', 'fr', 'en']),
  symbol text not null check (char_length(symbol) between 1 and 8),
  minor_unit_exponent smallint not null check (minor_unit_exponent between 0 and 4),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.countries (
  id uuid primary key default gen_random_uuid(),
  iso2 text not null unique check (iso2 ~ '^[A-Z]{2}$'),
  name_i18n jsonb not null
    check (jsonb_typeof(name_i18n) = 'object' and name_i18n ?& array['ar', 'fr', 'en']),
  currency_code text not null references public.currencies (code),
  phone_code text check (phone_code is null or phone_code ~ '^\+[0-9]{1,4}$'),
  default_locale text not null default 'fr' check (default_locale in ('ar', 'fr', 'en')),
  is_active boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index countries_currency_idx on public.countries (currency_code);

create table public.cities (
  id uuid primary key default gen_random_uuid(),
  country_id uuid not null references public.countries (id),
  name_i18n jsonb not null
    check (jsonb_typeof(name_i18n) = 'object' and name_i18n ?& array['ar', 'fr', 'en']),
  latitude numeric(9, 6) check (latitude between -90 and 90),
  longitude numeric(9, 6) check (longitude between -180 and 180),
  is_active boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index cities_country_idx on public.cities (country_id);
create unique index cities_country_name_en_uidx
  on public.cities (country_id, lower(name_i18n ->> 'en'))
  where deleted_at is null;

create trigger currencies_set_updated_at before update on public.currencies
  for each row execute function public.set_updated_at();
create trigger countries_set_updated_at before update on public.countries
  for each row execute function public.set_updated_at();
create trigger cities_set_updated_at before update on public.cities
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Reference data (idempotent). Inserted BEFORE audit triggers are attached so
-- the seed does not create audit noise.
-- -----------------------------------------------------------------------------
insert into public.currencies (code, name_i18n, symbol, minor_unit_exponent) values
  ('TND',
   '{"ar":"دينار تونسي","fr":"Dinar tunisien","en":"Tunisian dinar"}'::jsonb,
   'DT', 3)
on conflict (code) do nothing;

insert into public.countries (iso2, name_i18n, currency_code, phone_code, default_locale, is_active) values
  ('TN',
   '{"ar":"تونس","fr":"Tunisie","en":"Tunisia"}'::jsonb,
   'TND', '+216', 'fr', true)
on conflict (iso2) do nothing;

-- -----------------------------------------------------------------------------
-- Audit triggers (every admin change to reference data is logged)
-- -----------------------------------------------------------------------------
create trigger currencies_audit after insert or update or delete on public.currencies
  for each row execute function public.audit_row_change('code');
create trigger countries_audit after insert or update or delete on public.countries
  for each row execute function public.audit_row_change('id');
create trigger cities_audit after insert or update or delete on public.cities
  for each row execute function public.audit_row_change('id');

-- -----------------------------------------------------------------------------
-- RLS: everyone can read active reference data; only super admin can change it.
-- No DELETE privilege is granted: use deleted_at (soft delete).
-- -----------------------------------------------------------------------------
alter table public.currencies enable row level security;
alter table public.countries  enable row level security;
alter table public.cities     enable row level security;

revoke all on public.currencies, public.countries, public.cities from anon, authenticated;

grant select on public.currencies, public.countries, public.cities to anon, authenticated;
grant insert, update on public.currencies, public.countries, public.cities to authenticated;

create policy currencies_select_active on public.currencies
  for select to anon, authenticated
  using (is_active);
create policy currencies_admin_all on public.currencies
  for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));

create policy countries_select_active on public.countries
  for select to anon, authenticated
  using (is_active and deleted_at is null);
create policy countries_admin_all on public.countries
  for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));

create policy cities_select_active on public.cities
  for select to anon, authenticated
  using (is_active and deleted_at is null);
create policy cities_admin_all on public.cities
  for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));
