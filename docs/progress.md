# Project progress

## Completed
- [x] Dedicated GitHub repository selected: kallemHoussem/Gestion (Marketplace only).
- [x] Dedicated README and repository conventions.
- [x] Initial architecture, security model, roles, profiles, audit log and geography migrations drafted.
- [x] pgTAP RLS test suite drafted.

## In progress
- [ ] Next.js application foundation and multilingual UI.
- [ ] Supabase browser/server clients and authentication.
- [ ] Marketplace catalog, partner onboarding and role-based dashboards.
- [ ] Core marketplace database schema and integration tests.

## Blockers / safety gates
- Docker Desktop and Supabase CLI are not installed on the development PC, so local PostgreSQL/pgTAP verification is not currently possible.
- The only connected Supabase project belongs to the separate Delivery app. Do not apply Marketplace migrations to it.
- Provision a dedicated Marketplace Supabase project before any remote migration. Organization and billing confirmation are required by the Supabase project-creation workflow.
- No production deployment until the dedicated database and end-to-end flows are verified.
