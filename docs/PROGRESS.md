# Development Progress

## Phase 1 — Foundation

- [x] Monorepo scaffold (pnpm, Turborepo, nvm, packages)
- [x] TypeORM entities + migrations + seed
- [x] NestJS core, auth, RBAC
- [x] Tenants, doctors, specialties, audit
- [x] Next.js auth + doctor/admin shells
- [x] Contabo PostgreSQL connected (`doctorsite` DB)

## Phase 2 — Websites & templates

- [x] Website/template/page/section schema + migration
- [x] 18 specialty templates seeded
- [x] Template engine package + SiteRenderer
- [x] Doctor website create / template apply / theme APIs
- [x] Public site resolve API + Next hostname middleware
- [x] Template demos at `/site-demo/[slug]`

## Phase 3 — Builder

- [x] Section-based builder UI (reorder/enable/edit)
- [x] Draft save + publish/unpublish
- [x] Revisions + restore
- [x] Responsive preview toggles

## Phase 4 — Domains & SEO

- [x] Subdomain + custom domain APIs
- [x] Domain verification (token match, no fake success)
- [x] Hostname middleware rewrite to `/site`
- [x] Public metadata for doctor sites

## Phase 5 — Chambers, appointments, blog

- [x] Chambers + schedules CRUD
- [x] Appointment booking with double-book protection
- [x] Blog categories/posts
- [x] BullMQ email/sms/domain-verify job stubs (log-only)

## Phase 6 — Admin & billing

- [x] Admin templates / websites / domains
- [x] Subscription plans FREE/PRO/PREMIUM
- [x] Payments/invoices schema + admin plan CRUD
- [x] Expanded admin stats (incl. MRR fields)

## Phase 7 — Verify

- [x] Contabo migration + seed applied
- [x] API build + auth tests
- [ ] Final end-to-end publish → subdomain smoke (manual)

### How to preview doctor sites

- Offline demos: http://localhost:3000/site-demo/cardiology-01
- After publish: http://{subdomain}.doctorsite.localhost:3000
