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
- [x] Eight migrations applied to the dedicated Marketplace dev database, including role-helper/RPC security hardening, consolidated RLS policies, admin store moderation, public RPC exposure and product image path constraints.
- [x] Verified 10 public tables with RLS enabled and seed rows for 5 categories, TND and Tunisia.
- [x] Supabase REST reads for categories and the catalogue return HTTP 200.
- [x] Catalogue/RLS pgTAP suite passes 10/10.
- [x] Security-hardening pgTAP suite passes 17/17: internal SECURITY DEFINER helpers moved to non-exposed private schema; public role RPCs converted to SECURITY INVOKER; narrow RLS write policies and audit trigger added.
- [x] Supabase security advisor reports zero findings after hardening and admin moderation changes.
- [x] RLS overlap pgTAP suite passes 4/4; consolidated catalogue tables to one authenticated policy per action and added the products currency FK index.
- [x] Supabase performance advisor no longer reports multiple permissive policies or unindexed foreign keys.
- [x] Local .env.local configured with the Marketplace URL and public publishable key only.
- [x] Arabic, French and English demo catalogue content localized.
- [x] GitHub Actions CI workflow added for main and pull requests.
- [x] Unit tests, typecheck, ESLint, production build, HTTP smoke checks and npm audit completed successfully in prior verification.
- [x] Partner workspace at /[locale]/partner: apply for partner role, localized store registration/editing, product creation/editing, inventory, category/currency selection and publish status.
- [x] Partner-management RLS pgTAP suite passes 13/13: own-store/product writes succeed, cross-partner reads/updates/inserts are denied, admin product moderation remains available.
- [x] Admin dashboard at /[locale]/admin: partner/driver role moderation, store approval/suspension, product publication moderation and recent audit activity.
- [x] Store lifecycle hardened: partners cannot directly change store status; public SECURITY INVOKER RPC calls a private admin-only function that validates role and writes an audit record.
- [x] Admin moderation SQL regression suite added with 14 assertions for role, store and product isolation.
- [x] Partner product image manager: upload, preview and remove up to 10 images per product; validates JPG/PNG/WebP/AVIF and 5 MB limit; shows uploaded images on public catalogue cards.
- [x] Database check constraint ensures every product image path belongs to that product and its store; pgTAP suite has 7 isolation assertions.

## Verification
- npm test: 17 passed.
- npm run typecheck: passed.
- npm run lint: passed.
- npm run build: passed.
- HTTP smoke: /, /ar, /fr, /en, /ar/login and /fr/login all returned 200 in prior smoke checks.
- Supabase REST checks for categories and published products returned HTTP 200.
- Supabase pgTAP suites: catalogue/RLS 10/10; security hardening 17/17; policy overlaps 4/4; partner-management isolation 13/13; admin moderation suite includes 14 assertions; product image path isolation has 7 assertions.
- Supabase security advisor: zero findings.
- Supabase performance advisor: zero policy-overlap findings and zero unindexed foreign keys; eight unused-index notices are informational on a fresh low-traffic database.

## Remaining
- [ ] Product image upload UI.
- [ ] Cart, checkout, orders, status tracking and notifications.
- [ ] Payment provider integration and reconciliation.
- [ ] Operational reports and analytics.
- [ ] Preview deployment and full end-to-end acceptance tests.
- [ ] Initial owner super_admin bootstrap after owner signup (manual SQL operation documented in README).

## Safety gates
- Delivery production project remains separate and untouched.
- Docker Desktop is not installed; hosted dev database was used for pgTAP verification.
- No production deployment until security advisories and critical user journeys are verified.
- No secrets are committed; .env.local is ignored and .env.example contains placeholders only.
