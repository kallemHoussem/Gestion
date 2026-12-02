# Jibli Delivery Marketplace

Dedicated multi-country marketplace platform for Jibli Delivery. This repository is separate from the legacy Delivery application and must use its own Supabase project.

## Stack
- Next.js 16 App Router + React + TypeScript
- Supabase Auth and SSR session handling
- Supabase PostgreSQL with explicit grants, Row Level Security and audit triggers
- Supabase Storage for partner product images
- Arabic (RTL), French and English
- Currency-aware pricing (TND is stored/displayed with 3 decimal places)

## Local setup
1. Install Node.js 20.9+ and Docker Desktop.
2. Copy .env.example to .env.local and add credentials from the dedicated Marketplace Supabase project.
3. Install dependencies: npm ci
4. Start local Supabase: npx supabase start
5. Apply migrations locally: npx supabase db reset
6. Run database RLS tests: npx supabase test db
7. Run app checks: npm test && npm run typecheck && npm run lint && npm run build
8. Start the app: npm run dev

## Supabase design
- profiles and user_roles: identity and platform role assignments.
- audit_logs: append-only audit trail.
- currencies, countries, cities: multilingual geography and currency references.
- stores, categories, products: partner catalogue and public product discovery.
- Storage bucket marketplace-product-images: public product image reads; partner writes are constrained to their own approved store folder.
- Every exposed table uses RLS and least-privilege grants. User-editable user_metadata is never used for authorization.
- The first super_admin must be granted only through a direct owner-controlled SQL operation after signup has been verified.

## Important safety rules
- Never point this repository at the Delivery production Supabase project (ievujuluvcxejsuweflg).
- Never expose a service-role/secret key in browser code or a NEXT_PUBLIC_* variable.
- Do not deploy to production until the dedicated database exists, migrations and pgTAP tests pass, and Preview end-to-end checks are complete.
- The landing-page sample catalogue is clearly marked as demo content until real products exist in the Marketplace database.

## Current implementation
- Responsive multilingual marketplace landing page and category/search filters.
- Supabase-backed catalogue reads with demo fallback only when Supabase is not configured.
- Supabase Auth email/password sign-up and sign-in.
- Foundation, geography and marketplace catalogue migrations plus RLS test suites.
- Remaining: dedicated Supabase project, verified DB tests, partner/admin dashboards, cart/checkout, orders, delivery workflow and payment provider integration.

## Continuous integration
GitHub Actions runs tests, TypeScript, ESLint and the production build for pushes and pull requests to main.

## Git
- main: Marketplace integration branch.
- Repository: https://github.com/kallemHoussem/Gestion