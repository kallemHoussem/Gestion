# Project progress — Jibli Delivery Marketplace

## Completed
- [x] Dedicated GitHub repository: kallemHoussem/Gestion, main branch.
- [x] Next.js 16 + TypeScript application with responsive Arabic RTL, French and English interfaces.
- [x] Supabase browser/server clients and email/password authentication.
- [x] Marketplace catalogue, category filters, search, product images and localized store/product content.
- [x] Dedicated Supabase dev project in Frankfurt, separate from the legacy Delivery production project.
- [x] Sixteen hosted migrations aligned with the local migration history.
- [x] Marketplace roles, profiles, audit logs, currencies, geography, stores, categories, products, cart and order tables.
- [x] RLS enabled on public application tables, with private SECURITY DEFINER helpers and narrow SECURITY INVOKER RPCs.
- [x] Partner workspace: partner application, store registration/editing, delivery fee, product creation/editing, stock, category/currency selection and product image management.
- [x] Admin workspace: partner/driver role approvals, store approval/suspension, product moderation, audit activity and driver assignment.
- [x] Customer cart: add/remove items, update quantities, group by store and display subtotals and delivery fees.
- [x] Checkout: server-validated delivery address, cash-on-delivery order creation, idempotency, stock locking/decrement, order item snapshots and cart clearing.
- [x] Customer order list and order detail with delivery address, payment state and status history.
- [x] Partner order workflow: pending -> confirmed -> preparing -> ready for pickup, with controlled cancellation.
- [x] Driver application and assigned-order workspace. Drivers can start delivery and confirm delivery; COD is marked paid on delivery.
- [x] Driver visibility limited to assigned orders; status transitions enforced by database RPC and audit history.
- [x] In-app notifications for order creation, order status changes, driver assignments, role requests and role approvals.
- [x] Notification inbox with unread count, localized navigation and mark-as-read; RLS prevents cross-user reads/writes.
- [x] Admin-only analytics view and dashboard: order KPIs, delivered revenue, outstanding COD by currency and seven-day order trend.
- [x] Private email outbox and deployed Resend dispatcher Edge Function with service-role-only invocation and retry/backoff.
- [x] RLS overlap optimization and indexed foreign keys; no multiple-permissive-policy advisor findings.
- [x] Local GitHub Actions CI workflow.

## Verification
- Local unit tests: 28 passed.
- npm run typecheck: passed.
- npm run lint: passed.
- npm run build: passed (Next.js 16.4.6).
- Production-preview smoke checks: marketplace homepage returned HTTP 200; cart, orders, partner, driver and admin pages correctly redirect unauthenticated users to sign-in.
- Hosted pgTAP suites: catalogue/RLS 10/10; security hardening 17/17; RLS overlap 4/4; partner management 13/13; cart/checkout 18/18; add-to-cart 7/7; order fulfillment 18/18.
- Notification event verification: expected recipient counts matched for customer, partner, driver, admin and role applicant; table RLS and five event triggers verified.
- Analytics and email outbox SQL checks: 4/4 passed (non-admin hidden, admin visible, outbox enqueue, authenticated access denied).
- Supabase Security Advisor: zero findings.
- Supabase Performance Advisor: no policy-overlap or unindexed-FK findings. Fourteen unused-index notices remain informational on a low-traffic development database.

## Remaining before production
- [ ] Configure Resend secrets and schedule email outbox dispatch; dispatcher is deployed but intentionally sends nothing until secrets are configured.
- [ ] Browser push subscriptions and delivery (requires VAPID keys and HTTPS Preview).
- [x] Online payment intentionally excluded; cash on delivery remains the only payment method.
- [ ] Delivery operations enhancements: driver availability, assignment history, proof of delivery and optional live location.
- [ ] Delivery operations analytics: driver utilization, assignment history and proof of delivery.
- [ ] End-to-end tests with real customer, partner, admin and driver accounts.
- [ ] Preview deployment and acceptance testing.
- [ ] Initial owner super_admin bootstrap after owner signup (manual SQL operation documented in README).

## Safety gates
- Legacy Delivery production project and repository remain untouched.
- Marketplace work is restricted to the dedicated Marketplace dev project.
- No production deployment has been performed.
- No service-role secret or other private credential is committed; .env.local remains ignored.
