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

For local database development, install Docker Desktop, then run `npx supabase start`, `npx supabase db reset`, and `npx supabase test db`. Hosted dev pgTAP suites are also executed against the dedicated Marketplace dev project.

## Supabase project
- Dedicated dev project: `jibli-marketplace-dev` (Frankfurt, `eu-central-1`).
- Project ref: `wcnkndoqgszngdhavuxf`.
- Fourteen migrations are applied and the local migration filenames match hosted migration history.
- Seed data includes Tunisian dinar (TND), Tunisia and five marketplace categories.
- Hosted pgTAP suites: catalogue/RLS 10/10, security hardening 17/17, RLS overlap 4/4, partner management 13/13, cart/checkout 18/18, add-to-cart 7/7 and order fulfillment 18/18.
- The local `.env.local` uses only the project's public publishable key; no service-role or secret key is stored in the frontend environment.

## Supabase design
- `profiles` and `user_roles`: identity and platform role assignments.
- `audit_logs`: append-only audit trail.
- `currencies`, `countries`, `cities`: multilingual geography and currency references.
- `stores`, `categories`, `products`: partner catalogue and public product discovery.
- `cart_items`, `orders`, `order_items`, `order_status_history`, `notifications`: customer cart, immutable order snapshots, status history and per-user in-app notifications.
- Storage bucket `marketplace-product-images`: public product image reads; partner writes are constrained to their own approved store folder.
- Every exposed application table uses RLS and least-privilege grants. User-editable user_metadata is never used for authorization.
- SECURITY DEFINER role-check and workflow helpers live in a non-exposed `private` schema; public RPCs use SECURITY INVOKER with narrow grants, RLS policies and audit records.
- Store status transitions use a narrow public SECURITY INVOKER RPC backed by a private admin-checked function; partners have no direct privilege to update `stores.status`.
- Product image paths are database-checked to match the product and its owning store, with a maximum of 10 supported image files.
- Order creation locks cart/product rows, checks stock, snapshots price/name, decrements inventory, clears the cart and uses an idempotency key.
- Partner, admin and driver order status transitions are enforced in PostgreSQL. Drivers can see and update only orders assigned to them.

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

3. Sign in again and open `/[locale]/admin`. The dashboard checks the active super_admin role on every request and every moderation action.

## Current implementation
- Responsive multilingual marketplace landing page, category filters and catalogue search.
- Supabase-backed catalogue reads with demo fallback only when Supabase is not configured.
- Supabase Auth email/password sign-up and sign-in.
- Partner workspace at `/[locale]/partner`: partner-role application, localized store registration/editing, delivery fee, product creation/editing, inventory, currency, category and publish status.
- Product image manager: partners can upload, preview and remove up to 10 JPG/PNG/WebP/AVIF images per product (5 MB each).
- Admin dashboard at `/[locale]/admin`: approve/suspend partner and driver roles, approve/suspend stores, moderate product publication, inspect audit records and assign approved drivers to ready orders.
- Customer cart at `/[locale]/cart`: add/remove products, update quantities and review store totals and delivery fees.
- Checkout uses cash on delivery (COD) in this version. It validates delivery details and creates a stock-safe, idempotent order.
- Customer order list and detail at `/[locale]/orders` with order history.
- Partner order management: accept/cancel, prepare and mark ready for driver pickup.
- Driver workspace at `/[locale]/driver`: view assigned deliveries, start delivery and confirm delivery/cash collection.
- Notifications inbox at `/[locale]/notifications`: per-user order placed/status/assignment events and role request/approval events; unread count in authenticated navigation and mark-as-read action.
- Notification inserts are trigger-only, with RLS restricting reads and read-state updates to the owner.
- Remaining: email/push notification delivery, online payment provider integration, operational analytics and production acceptance.

## Verification
- Local unit tests: 28 passed.
- `npm run typecheck`: passed.
- `npm run lint`: passed.
- `npm run build`: passed (Next.js 16.4.6).
- Production-preview smoke: marketplace homepage returned HTTP 200; protected cart, orders, partner, driver and admin pages correctly redirect unauthenticated users to sign-in.
- Notification event verification: expected recipient counts matched for customer, partner, driver, admin and role applicant; table RLS and five event triggers verified.
- Supabase Security Advisor: zero findings.
- Supabase Performance Advisor: no RLS overlap or unindexed-FK findings. Fourteen unused-index notices are informational on this low-traffic development database.

## Safety rules
- Never point this repository at the legacy Delivery production Supabase project (`ievujuluvcxejsuweflg`).
- Never expose a service-role/secret key in browser code or a NEXT_PUBLIC_* variable.
- Do not deploy to production until Preview end-to-end checks and critical user journeys are complete.
- The landing-page sample catalogue is clearly marked as demo content until real products exist in the Marketplace database.

## Continuous integration
GitHub Actions runs tests, TypeScript, ESLint and the production build for pushes and pull requests to main. CI workflow status should be checked on GitHub after pushing.

## Git
- Branch: `main`.
- Repository: https://github.com/kallemHoussem/Gestion
