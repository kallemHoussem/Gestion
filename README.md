# Jibli Delivery Marketplace

Dedicated multi-country marketplace platform for Jibli Delivery. This repository is separate from the legacy Delivery application and uses its own Supabase project.

## Stack
- Next.js 16 App Router + React + TypeScript
- Supabase Auth and SSR session handling
- Supabase PostgreSQL with explicit grants, Row Level Security and audit triggers
- Supabase Storage for partner product images
- Arabic (RTL), French and English
- Currency-aware pricing (TND is stored/displayed with 3 decimal places)

## Local setup
1. Install Node.js 20.9+.
2. Copy .env.example to .env.local and add the URL and publishable key from the dedicated Marketplace Supabase project.
3. Install dependencies: npm ci
4. Run app checks: npm test && npm run typecheck && npm run lint && npm run build
5. Start the app: npm run dev

For local database development, install Docker Desktop, then run `npx supabase start`, `npx supabase db reset`, and `npx supabase test db`.

## Supabase project
- Dedicated dev project: `jibli-marketplace-dev` (Frankfurt, `eu-central-1`).
- Project ref: `wcnkndoqgszngdhavuxf`.
- Five migrations (foundation, geography, catalogue, security hardening and RLS policy optimization) have been applied and verified.
- Seed data includes Tunisian dinar (TND), Tunisia and five marketplace categories.
- Hosted pgTAP suites: catalogue/RLS 10/10, security hardening 17/17, RLS overlap regression 4/4 and partner-management isolation 13/13 passed.
- The local `.env.local` uses only the project's public publishable key; no service-role or secret key is stored in the frontend environment.

## Supabase design
- profiles and user_roles: identity and platform role assignments.
- audit_logs: append-only audit trail.
- currencies, countries, cities: multilingual geography and currency references.
- stores, categories, products: partner catalogue and public product discovery.
- Storage bucket marketplace-product-images: public product image reads; partner writes are constrained to their own approved store folder.
- Every exposed table uses RLS and least-privilege grants. User-editable user_metadata is never used for authorization.
- SECURITY DEFINER role-check helpers live in a non-exposed `private` schema; public role RPCs use SECURITY INVOKER with narrow grants, RLS policies and audit triggers.
- The first super_admin must be granted only through a direct owner-controlled SQL operation after signup has been verified.

## Important safety rules
- Never point this repository at the Delivery production Supabase project (`ievujuluvcxejsuweflg`).
- Never expose a service-role/secret key in browser code or a NEXT_PUBLIC_* variable.
- Do not deploy to production until Preview end-to-end checks and critical user journeys are complete.
- The landing-page sample catalogue is clearly marked as demo content until real products exist in the Marketplace database.

## Current implementation
- Responsive multilingual marketplace landing page and category/search filters.
- Supabase-backed catalogue reads with demo fallback only when Supabase is not configured.
- Supabase Auth email/password sign-up and sign-in.
- Foundation, geography and marketplace catalogue schema with RLS, audit and Storage policies.
- Partner workspace: partner-role application, localized store registration/editing, product creation/editing, inventory, currency, category and publish status management.
- Remaining: admin approval dashboard, product image upload UI, cart/checkout, orders, delivery workflow, notifications and payment provider integration.

## Verification
- npm test: 9 passed.
- npm run typecheck: passed.
- npm run lint: passed.
- npm run build: passed.
- HTTP smoke: /, /ar, /fr, /en, /ar/login and /fr/login returned 200.
- Supabase REST checks for categories and the published catalogue returned HTTP 200.
- Supabase pgTAP catalogue/RLS tests: 10/10; security hardening: 17/17; RLS overlap: 4/4; partner-management isolation: 13/13.
- Supabase security advisor: 0 findings (check complete).
- Supabase performance advisor: no multiple-permissive-policy findings or unindexed foreign keys remain; nine unused-index notices are informational on this fresh dev database.

## Continuous integration
GitHub Actions runs tests, TypeScript, ESLint and the production build for pushes and pull requests to main.

## Git
- main: Marketplace integration branch.
- Repository: https://github.com/kallemHoussem/Gestion
