# GLAMY

A bilingual (Arabic/English) multi-vendor beauty commerce platform for Egypt.

## Current status

Foundation milestone in progress. The current storefront is a visual starter with sample catalogue data. Cart interactions are local demo behavior only. Authentication, database persistence, payment processing, courier integrations and vendor operations are not yet connected.

## Stack

- React + TypeScript + Vite
- Cloudflare Workers
- Cloudflare D1 (planned)
- Cloudflare R2 (planned)
- Cloudflare Queues / Cron (planned)

## Local development

```bash
npm install
npm run dev
```

## Quality checks

```bash
npm run typecheck
npm run build
```

## Cloudflare

The initial Worker serves the built static app and exposes `GET /api/health`. Provision a Worker and configure D1/R2 bindings before enabling persistent data. Do not deploy until the Cloudflare resources and environment settings have been reviewed.

## Security rules

- Never commit credentials or provider secrets.
- Keep payment state changes server-side and verify provider webhooks.
- Enforce vendor tenant access in API handlers.
- Keep financial actions auditable and idempotent.

## Project documentation

See [the implementation plan](docs/GLAMY_IMPLEMENTATION_PLAN.md).