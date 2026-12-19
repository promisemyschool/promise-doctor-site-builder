# DoctorSite

Multi-tenant SaaS platform for doctors to create, customize, publish, and manage professional medical websites.

- **Brand:** DoctorSite
- **Production domain:** `doctorsite.app`
- **Local domain:** `*.doctorsite.localhost`
- **Repository:** https://github.com/promisemyschool/promise-doctor-site-builder

## Current deployment

| Environment | Status | Location |
|---|---|---|
| Local development | Running | `/Volumes/Projects/RND/doctor-website-platform` on this machine |
| Contabo production | Not deployed yet | Target path: `/var/www/doctor-website-platform` |

Until the Contabo deploy is complete, use the local URLs below.

## Portals and credentials

Sign in at `/login`. New doctors can create an account at `/register`.

### Local URLs

| Portal | URL | Account |
|---|---|---|
| Marketing site | http://localhost:3000 | Public |
| Sign in | http://localhost:3000/login | See accounts below |
| Doctor registration | http://localhost:3000/register | Create your own doctor account |
| Doctor portal | http://localhost:3000/dashboard | Demo doctor |
| Admin portal | http://localhost:3000/admin | Super admin |
| Demo doctor website | http://ayesha-cardiology.doctorsite.localhost:3000 | Public published site |
| Template demos | http://localhost:3000/site-demo/cardiology-01 | Public, no login |
| Draft preview | http://localhost:3000/preview/{websiteId} | Logged-in site owner |
| API | http://localhost:4000/v1 | Bearer token after login |
| Swagger | http://localhost:4000/api/docs | Local/dev only |

### Seeded accounts

These are demo accounts created by `pnpm db:seed`. Change them before any public production launch.

| Role | Email | Password | Portal |
|---|---|---|---|
| Super admin | `admin@doctorsite.app` | `ChangeMeAdmin123!` | Admin portal `/admin` |
| Demo doctor | `doctor@doctorsite.app` | `DoctorSite123!` | Doctor portal `/dashboard` |

Override the seeded values with `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_DOCTOR_EMAIL`, and `SEED_DOCTOR_PASSWORD`.

### Doctor portal pages

- `/dashboard` — overview
- `/dashboard/profile` — profile
- `/dashboard/website` — template gallery and site preview thumbnails
- `/dashboard/website/builder` — layout, fonts, colors, and sections
- `/dashboard/website/pages` — pages
- `/dashboard/website/domains` — domains
- `/dashboard/chambers` — chambers
- `/dashboard/services` — services
- `/dashboard/appointments` — appointments
- `/dashboard/blog` — blog
- `/dashboard/settings` — settings

### Admin portal pages

- `/admin` — dashboard
- `/admin/doctors` — doctors
- `/admin/specialties` — specialties
- `/admin/templates` — templates
- `/admin/websites` — websites

### Public doctor sites

- Local published site: `http://{subdomain}.doctorsite.localhost:3000`
- Demo doctor: `http://ayesha-cardiology.doctorsite.localhost:3000`
- Template demos: `/site-demo/{specialty}-0{1-6}` such as `/site-demo/cardiology-01`

There are 36 templates: 6 specialties × 6 layouts.

## Stack

- NestJS + TypeORM + PostgreSQL + Redis
- Next.js (App Router) + Tailwind CSS
- pnpm workspaces + Turborepo
- Node.js via nvm

## Prerequisites

- nvm with Node.js 24 LTS (`.nvmrc`)
- pnpm 10+
- Homebrew Redis
- PostgreSQL (local or the configured remote database)

## Quick start

```bash
source ~/.nvm/nvm.sh
nvm install
nvm use
corepack enable
pnpm install

cp .env.example .env
cp .env.example apps/api/.env
cp .env.example apps/web/.env.local

# Redis (Homebrew)
brew services start redis

pnpm db:migrate
pnpm db:seed
pnpm dev
```

## Contabo deploy

The production target is Contabo, installed under `/var/www/doctor-website-platform`, using **nvm only**. Do not paste server passwords, SSH private keys, or database secrets into chat, issues, or this README.

Share deploy access securely with one of these methods:

1. **Preferred:** add this machine's deploy public key to the Contabo user's `authorized_keys`, then put only host, user, port, and key path in the gitignored file `.deploy/contabo.env`.
2. Write SSH and database secrets into `.deploy/contabo.env` on this machine. That file is gitignored.

Copy the template first:

```bash
cp .deploy/contabo.env.example .deploy/contabo.env
```

Required values:

```bash
CONTABO_HOST=
CONTABO_USER=
CONTABO_PORT=22
CONTABO_SSH_KEY=$HOME/.ssh/doctorsite-contabo
DEPLOY_PATH=/var/www/doctor-website-platform
```

After the server is reachable, deploy with nvm on the Contabo host. The live URL and updated portal addresses will be recorded in this README after deploy.

## Workspace layout

```
apps/api          NestJS REST API
apps/web          Next.js (doctor, admin, public sites)
packages/ui       Shared UI components
packages/types    Shared TypeScript types
packages/validation Shared Zod schemas
packages/config   Shared TS/ESLint configs
packages/template-engine  Specialty doctor-site renderer
```

## Scripts

| Script | Description |
|---|---|
| `pnpm dev` | Start all apps in development |
| `pnpm build` | Build all packages/apps |
| `pnpm lint` | Lint |
| `pnpm typecheck` | TypeScript check |
| `pnpm test` | Run tests |
| `pnpm db:migrate` | Run TypeORM migrations |
| `pnpm db:seed` | Seed database |
