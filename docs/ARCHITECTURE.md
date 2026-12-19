# DoctorSite Architecture

## Product

DoctorSite (`doctorsite.app`) is a multi-tenant SaaS that lets doctors create, customize, publish, and manage professional medical websites.

## Stack

- **Monorepo:** pnpm workspaces + Turborepo
- **API:** NestJS, TypeORM, PostgreSQL, Redis, BullMQ
- **Web:** Next.js App Router (doctor portal, admin portal, public sites)
- **Auth:** JWT access + refresh tokens, RBAC

## Local infrastructure

Local development uses nvm for Node.js, Homebrew Redis on **6379**, and PostgreSQL (local Homebrew or the configured remote database). Docker is not required.

## Tenancy

- Shared PostgreSQL database
- Isolation via `tenantId` on tenant-owned rows
- Nest guards enforce membership/ownership
- Public sites resolve tenant from verified hostname only (never from client-supplied IDs)

## TypeORM conventions

- Entity classes with decorators
- Migrations only (`synchronize: false`)
- Repositories via `@InjectRepository`
- Multi-entity writes use `DataSource.transaction()`
- UUID PKs, soft deletes where appropriate, `jsonb` for flexible configs

## Apps

| App | Role |
|---|---|
| `apps/api` | Business logic, auth, RBAC, domain APIs |
| `apps/web` | UI for doctor/admin + public template rendering |

## ADRs

### ADR-001: TypeORM over Prisma

Chosen for Nest-native repository patterns, decorator entities, and transactional APIs aligned with NestJS module design.

### ADR-002: Single Next.js deployment for all doctor sites

Hostname middleware resolves subdomain/custom domain to a website. No per-doctor deployments.

### ADR-003: Section-based builder (not free-form DnD)

Doctors customize validated sections from a registry. Invalid configs cannot break public sites.
