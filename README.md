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
- Eight migrations (foundation, geography, catalogue, security hardening, RLS policy optimization, admin store moderation, RPC exposure and product image path constraints) have been applied and verified.
- Seed data includes Tunisian dinar (TND), Tunisia and five marketplace categories.
- Hosted pgTAP suites: catalogue/RLS 10/10, security hardening 17/17, RLS overlap regression 4/4, partner-management isolation 13/13 and admin-moderation isolation (14 assertions) verified.
- The local `.env.local` uses only the project's public publishable key; no service-role or secret key is stored in the frontend environment.

## Supabase design
- profiles and user_roles: identity and platform role assignments.
- audit_logs: append-only audit trail.
- currencies, countries, cities: multilingual geography and currency references.
- stores, categories, products: partner catalogue and public product discovery.
- Storage bucket marketplace-product-images: public product image reads; partner writes are constrained to their own approved store folder.
- Every exposed table uses RLS and least-privilege grants. User-editable user_metadata is never used for authorization.
- SECURITY DEFINER role-check helpers live in a non-exposed `private` schema; public role RPCs use SECURITY INVOKER with narrow grants, RLS policies and audit triggers.
- Store status transitions use a narrow public SECURITY INVOKER RPC backed by a private admin-checked function; partners have no direct privilege to update `stores.status`.
- Product image paths are database-checked to match the product and its owning store, with a maximum of 10 supported image files.
- The first super_admin must be granted only through a direct owner-controlled SQL operation after signup has been verified. The app deliberately has no public first-admin bootstrap endpoint.

## First administrator setup
1. Create the owner account through `/ar/login` (or `/fr/login` / `/en/login`).
2. In the Marketplace Supabase SQL Editor, run the following after replacing the email with the exact owner account email:

   ```sql
   insert into public.user_roles (user_id, role_code, status)
   select id, 'super_admin', 'active'
   from auth.users
   where email = 'owner@example.com'
   on conflict (user_id, role_code) do update set status = 'active';
   ```

3. Sign in again and open `/ar/admin`. The dashboard checks the active super_admin role on every request and every moderation action.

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
- Product image manager: partners can upload, preview and remove up to 10 JPG/PNG/WebP/AVIF images per product (5 MB each); images are served in the public catalogue through the dedicated Storage bucket and existing ownership RLS.
- Admin dashboard at `/[locale]/admin`: approve/suspend partner and driver roles, approve/suspend stores, moderate product publication, and inspect recent audit records. Store status changes use a private admin-checked RPC and are audit logged.
- Remaining: cart/checkout, orders, delivery workflow, notifications, payment provider integration, operational analytics and production acceptance.

## Verification
- npm test: 17 passed.
- npm run typecheck: passed.
- npm run lint: passed.
- npm run build: passed.
- HTTP smoke: /, /ar, /fr, /en, /ar/login and /fr/login returned 200.
- Supabase REST checks for categories and the published catalogue returned HTTP 200.
- Supabase pgTAP catalogue/RLS: 10/10; security hardening: 17/17; RLS overlap: 4/4; partner-management isolation: 13/13; admin moderation suite contains 14 assertions.
- Supabase security advisor: 0 findings (check complete).
- Supabase performance advisor: no multiple-permissive-policy findings or unindexed FK warning; eight unused-index notices are informational on this fresh dev database.

## Continuous integration
GitHub Actions runs tests, TypeScript, ESLint and the production build for pushes and pull requests to main. CI workflow status should be checked on GitHub after pushing.

## Git
- main: Marketplace integration branch.
- Repository: https://github.com/kallemHoussem/Gestion
