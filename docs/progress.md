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
- [x] All three migrations applied to the dedicated Marketplace dev database.
- [x] Verified 10 public tables with RLS enabled and seed rows for 5 categories, TND and Tunisia.
- [x] Supabase REST reads for categories and the catalogue return HTTP 200.
- [x] Catalogue/RLS pgTAP suite passes 10/10 after correcting the customer-update assertion to test the zero-row RLS outcome.
- [x] Local .env.local configured with the Marketplace URL and public publishable key only.
- [x] Arabic, French and English demo catalogue content localized.
- [x] GitHub Actions CI workflow added for main and pull requests.
- [x] Unit tests, typecheck, ESLint, production build, HTTP smoke checks and npm audit completed successfully.
- [x] Latest RLS test correction pushed to GitHub (eb9ab22).

## Verification
- npm test: 4 passed.
- npm run typecheck: passed.
- npm run lint: passed.
- npm run build: passed.
- HTTP smoke: /, /ar, /fr, /en, /ar/login and /fr/login all returned 200.
- Supabase REST checks for categories and published products returned HTTP 200.
- Supabase pgTAP catalogue/RLS suite: 10 passed.
- npm audit --audit-level=high: 0 vulnerabilities (last completed audit).
- Supabase security/performance advisors: warnings remain for four exposed SECURITY DEFINER functions and multiple permissive RLS policies; review/harden before production. One unindexed foreign-key advisory is also present.

## Remaining
- [ ] Review and harden exposed SECURITY DEFINER helper/RPC functions and RLS policy overlaps before production.
- [ ] Add a currency_code index if query patterns justify it.
- [ ] Partner onboarding/approval and store/product management dashboard.
- [ ] Cart, checkout, orders, status tracking and notifications.
- [ ] Payment provider integration and reconciliation.
- [ ] Admin dashboard, moderation and operational reports.
- [ ] Preview deployment and full end-to-end acceptance tests.

## Safety gates
- Delivery production project remains separate and untouched.
- Docker Desktop is not installed; hosted dev database was used for pgTAP verification.
- No production deployment until security advisories and critical user journeys are verified.
- No secrets are committed; .env.local is ignored and .env.example contains placeholders only.
