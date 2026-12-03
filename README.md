# GLAMY Marketplace

Bilingual Arabic/English multi-vendor beauty marketplace for Egypt.

## Stack
- React + TypeScript + Vite
- Cloudflare Workers API
- Cloudflare D1 relational data
- Cloudflare R2 planned for product media

## Local development
```bash
npm install
npm run dev
```

## Build and checks
```bash
npm run typecheck
npm run build
```

## Database migrations
Configure the D1 database binding as `DB` in `wrangler.jsonc`, then apply migrations in order:
```bash
npx wrangler d1 migrations apply glamy-marketplace --local
npx wrangler d1 migrations apply glamy-marketplace --remote
```

## Authentication API
Migration `0002_identity_auth.sql` adds platform roles, opaque server-side sessions, and rate-limit state.
- `POST /api/auth/register` — customer registration. JSON: `{ "fullName", "email", "phone?", "password" }`
- `POST /api/auth/login` — email/password authentication.
- `GET /api/auth/me` — current session user.
- `POST /api/auth/logout` — revoke current session.

Passwords use PBKDF2-HMAC-SHA-256 (310,000 iterations) with a unique random salt. Random session tokens are stored only as SHA-256 hashes and delivered through Secure, HttpOnly, SameSite=Strict cookies. POST endpoints check request origin and enforce a per-IP attempt limit.

## Before public launch
- Provision D1 and bind it as `DB`; apply migrations before enabling API routes.
- Add email verification, password reset, bot protection, and monitoring.
- Provision the first administrator through a controlled, audited operator process. Public admin self-registration is intentionally absent.
- Configure HTTPS and test cookie behavior on the final domain.

The storefront still uses sample catalogue data. Checkout, vendor onboarding, payments, courier integrations, and production admin workflows are not enabled yet.


## For developers

Read the [GLAMY Developer Overview](docs/DEVELOPER_OVERVIEW.md) for the platform mission, current implementation status, architecture, engineering principles, roadmap, and contribution workflow.
