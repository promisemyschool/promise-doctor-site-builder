# Doctor Pages

Multi-tenant SaaS platform for doctors to create, customize, publish, and manage professional medical websites.

- **Brand:** Doctor Pages
- **Production domain:** `doctorpages.site`
- **Local domain:** `*.doctorsite.localhost`
- **Repository:** https://github.com/promisemyschool/promise-doctor-site-builder

## Current deployment

| Environment | Status | Location |
|---|---|---|
| Local development | Running | `/Volumes/Projects/RND/doctor-website-platform` on this machine |
| Contabo production | Running | `/var/www/doctor-website-platform` on `193.187.129.235` |

Production is served at `https://doctorpages.site` and `https://doctorpages.promiseschool.app`. Doctor sites use `https://{subdomain}.doctorpages.site`. The Contabo IP and ports below remain available.

## Portals and credentials

Sign in at `/login`. New doctors can create an account at `/register`.

### Contabo production URLs

| Portal | URL | Account |
|---|---|---|
| Marketing site | https://doctorpages.site | Public |
| Sign in | https://doctorpages.site/login | See accounts below |
| Doctor registration | https://doctorpages.site/register | Create your own doctor account |
| Doctor portal | https://doctorpages.site/dashboard | Demo doctor |
| Admin portal | https://doctorpages.site/admin | Super admin |
| Template demos | https://doctorpages.site/site-demo/cardiology-01 | Public, no login |
| Draft preview | https://doctorpages.site/preview/{websiteId} | Logged-in site owner |
| Demo doctor website | https://rahim.doctorpages.site | Public published site |
| API | https://doctorpages.site/v1 | Bearer token after login |
| Health | https://doctorpages.site/v1/health | Public |
| IP fallback | http://193.187.129.235:3000 | Public |

The production demo site moved from `ayesha-cardiology` to `rahim` on 20 December 2026, and `https://ayesha-cardiology.doctorpages.site` now returns 404. The seed sets the subdomain only when it creates the demo website, so re-seeding keeps `rahim` in production. A fresh local database still gets `ayesha-cardiology`, as listed below.

Production uses PostgreSQL and Redis on the Contabo host (`127.0.0.1`). PM2 processes: `doctorsite-api`, `doctorsite-web`.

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

`pnpm db:seed` creates these accounts with the passwords you set in `SEED_ADMIN_PASSWORD` and `SEED_DOCTOR_PASSWORD`. Passwords are not kept in this README. In production the seed refuses short or previously published passwords. To change an existing password, run `SET_PASSWORD_EMAIL=… NEW_PASSWORD='…' pnpm --filter @doctorsite/api set-password`.

| Role | Email | Password | Portal |
|---|---|---|---|
| Super admin | `admin@doctorsite.app` | from `SEED_ADMIN_PASSWORD` | Admin portal `/admin` |
| Demo doctor | `doctor@doctorsite.app` | from `SEED_DOCTOR_PASSWORD` | Doctor portal `/dashboard` |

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
- `/dashboard/billing` — buy services with bKash (prices are set in `/admin/services`)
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

There are 78 templates: 13 specialties × 6 layouts.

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

Share deploy access securely with one of these methods. Do not paste the root password into chat.

1. **Preferred:** SSH into Contabo yourself and add this machine's deploy public key to `authorized_keys`.
2. Write the root password only into the gitignored file `.deploy/contabo.env` as `CONTABO_SSH_PASSWORD`, then run `bash scripts/install-contabo-ssh-key.sh`. After the key works, clear the password from that file.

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

The live Contabo deployment uses nvm Node 24.12.0, pnpm, and PM2 under `/var/www/doctor-website-platform`. Production `DATABASE_HOST` and `REDIS_HOST` are `127.0.0.1` on that server. Live portal URLs are listed above.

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
