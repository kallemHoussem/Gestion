# Jibli Delivery Marketplace

A dedicated, multilingual marketplace platform for Jibli Delivery. This repository is independent from the legacy Delivery application.

## Stack
- Next.js App Router + TypeScript
- Supabase Auth, PostgreSQL, Row Level Security and Storage
- Arabic (RTL), French and English
- Currency-aware pricing (TND supports 3 decimal places)

## Local setup
1. Install Node.js 20.9+ and npm.
2. Copy `.env.example` to `.env.local` and add credentials from the **dedicated Marketplace Supabase project**.
3. Install dependencies: `npm ci`
4. Run tests and checks: `npm test && npm run typecheck && npm run lint && npm run build`
5. Start locally: `npm run dev`

## Supabase
- Migrations live in `supabase/migrations`.
- Database tests live in `supabase/tests`.
- Never point this project at the Delivery production Supabase project.
- Never expose a Supabase service-role/secret key in browser code or any `NEXT_PUBLIC_*` variable.
- Every exposed table must have RLS enabled and least-privilege grants/policies.
- Promote the first `super_admin` only with a direct owner-controlled SQL operation after signup has been verified.

## Project status
The architecture and initial identity/geography schema are present. Application foundation is being implemented. Do not deploy to production until the dedicated Marketplace Supabase project is provisioned, migrations and pgTAP tests pass, and preview acceptance checks are complete.

## Branching
- `main`: integration branch for Marketplace only.
- Keep this repository separate from `Kallem-Houssem-Delivery-`.
