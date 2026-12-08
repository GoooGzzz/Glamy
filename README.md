# GLAMY

A bilingual (Arabic RTL / English LTR) multi-vendor beauty marketplace for Egypt.

## Architecture
- Storefront: React + TypeScript + Vite
- API: Cloudflare Workers
- Database: Cloudflare D1
- Media: Cloudflare R2
- Async processing: Cloudflare Queues / Workflows (phase-gated)
- CI/CD: GitHub Actions

## Product surfaces
1. Customer storefront
2. Vendor portal
3. Platform administration
4. Operations Control Tower

## Security principles
- Server-side RBAC and vendor tenant isolation
- Immutable audit history for financial and administrative actions
- Idempotent checkout and webhook processing
- Secrets stored only in Cloudflare Worker secrets / GitHub Actions secrets
- No payment state changes based only on browser redirects or screenshots

## Development
See `docs/implementation-plan.md` and `docs/decisions.md`.

The initial repository is a greenfield foundation. Payment providers, courier partners, merchant-of-record policy, settlement terms and production credentials must be approved before live integrations or production launch.
