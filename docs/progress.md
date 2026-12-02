# Project progress — Jibli Delivery Marketplace

## Completed
- [x] Dedicated GitHub repository selected: kallemHoussem/Gestion, main branch.
- [x] Local Git repository initialized and synchronized to GitHub.
- [x] Next.js 16 + TypeScript application foundation.
- [x] Responsive Arabic RTL / French / English marketplace landing pages.
- [x] Category filters and catalogue search.
- [x] Supabase browser/server clients and email/password sign-up/sign-in.
- [x] Server-side catalogue reads from Supabase with demo fallback only when no Supabase config exists.
- [x] Foundation roles/profiles/audit migration.
- [x] Geography/currency migration, including TND 3-decimal support.
- [x] Marketplace stores/categories/products schema, RLS policies, audit triggers and product-image Storage policies.
- [x] Dedicated Supabase dev project created: jibli-marketplace-dev (Frankfurt, eu-central-1), separate from Delivery production.
- [x] Five migrations applied to the dedicated Marketplace dev database, including role-helper/RPC security hardening and consolidated RLS policies.
- [x] Verified 10 public tables with RLS enabled and seed rows for 5 categories, TND and Tunisia.
- [x] Supabase REST reads for categories and the catalogue return HTTP 200.
- [x] Catalogue/RLS pgTAP suite passes 10/10 after correcting the customer-update assertion to test the zero-row RLS outcome.
- [x] Security-hardening pgTAP suite passes 17/17: internal SECURITY DEFINER helpers moved to non-exposed `private` schema; public role RPCs converted to SECURITY INVOKER; narrow RLS write policies and audit trigger added.
- [x] Supabase security advisor reports zero findings after hardening.
- [x] RLS overlap pgTAP suite passes 4/4; consolidated six catalogue tables to one authenticated policy per action and added the products currency FK index.
- [x] Supabase performance advisor no longer reports multiple permissive policies or unindexed foreign keys.
- [x] Local .env.local configured with the Marketplace URL and public publishable key only.
- [x] Arabic, French and English demo catalogue content localized.
- [x] GitHub Actions CI workflow added for main and pull requests.
- [x] Unit tests, typecheck, ESLint, production build, HTTP smoke checks and npm audit completed successfully.
- [x] Security hardening migration and pgTAP regression tests added locally and verified against the hosted dev database.
- [x] Partner workspace at /[locale]/partner: apply for partner role, localized store registration and editing, product creation/editing, inventory, category/currency selection and publish status.
- [x] Partner-management RLS pgTAP suite passes 13/13: own-store/product writes succeed, cross-partner reads/updates/inserts are denied, admin product moderation remains available.

## Verification
- npm test: 9 passed.
- npm run typecheck: passed.
- npm run lint: passed.
- npm run build: passed.
- HTTP smoke: /, /ar, /fr, /en, /ar/login and /fr/login all returned 200.
- Supabase REST checks for categories and published products returned HTTP 200.
- Supabase pgTAP suites: catalogue/RLS 10/10; security hardening 17/17; policy overlaps 4/4; partner-management isolation 13/13.
- npm audit --audit-level=high: 0 vulnerabilities (last completed audit).
- Supabase security advisor: 0 findings (check complete).
- Supabase performance advisor: zero policy-overlap findings and zero unindexed foreign keys; nine unused-index notices are informational on a fresh low-traffic database.

## Remaining
- [x] Consolidate the 10 multiple-permissive RLS policy overlaps; advisor now reports zero.
- [x] Add the products.currency_code foreign-key index to remove the unindexed-FK advisor finding.
- [x] Partner onboarding flow and store/product management workspace (admin approval dashboard remains).
- [ ] Cart, checkout, orders, status tracking and notifications.
- [ ] Payment provider integration and reconciliation.
- [ ] Admin dashboard, moderation and operational reports.
- [ ] Preview deployment and full end-to-end acceptance tests.

## Safety gates
- Delivery production project remains separate and untouched.
- Docker Desktop is not installed; hosted dev database was used for pgTAP verification.
- No production deployment until security advisories and critical user journeys are verified.
- No secrets are committed; .env.local is ignored and .env.example contains placeholders only.
