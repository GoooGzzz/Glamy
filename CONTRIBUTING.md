# Contributing to GLAMY

Thank you for helping build GLAMY, an Egypt-first Arabic/English beauty marketplace.

## Current project status

The repository contains a React + TypeScript + Vite storefront foundation, a Cloudflare Worker API, customer authentication routes, and initial D1 migrations. Vendor operations, checkout, payment processing, courier integrations, and production administration are not complete.

Start with:
- [Developer Overview](docs/DEVELOPER_OVERVIEW.md)
- [Architecture](docs/ARCHITECTURE.md)
- [API Reference](docs/API_REFERENCE.md)
- [Database Model](docs/DATABASE.md)

## Development setup

Requirements: a current Node.js LTS release and npm.

```bash
git clone https://github.com/GoooGzzz/Glamy.git
cd Glamy
npm install
npm run dev
```

Run checks before opening a pull request:

```bash
npm run typecheck
npm run build
```

Worker and D1 integration work additionally requires a local Wrangler configuration and a local D1 database. Never point local development commands at production data.

## Branch and pull request workflow

1. Create a focused branch from the agreed integration branch.
2. Keep changes small enough to review.
3. Include migrations with the code that depends on them.
4. Add or update tests for behavior and security-sensitive paths.
5. Run typecheck and build locally.
6. Open a pull request with purpose, implementation notes, test evidence, migration impact, and any known limitations.
7. Do not merge while required checks are failing or unresolved review comments remain.

Suggested branch names: `feat/vendor-onboarding`, `fix/auth-session-expiry`, `docs/api-examples`.

## Engineering standards

- TypeScript strict mode is enabled; keep it enabled.
- Use parameterized SQL statements.
- Enforce authorization in the Worker/API, not only in React components.
- Scope every vendor-owned query to a server-verified vendor membership.
- Never expose passwords, session tokens, payment secrets, or personal data in logs.
- Do not commit `.env` files, API tokens, private keys, or production data.
- Treat payment callbacks as untrusted until provider signatures are verified.
- Make webhook processing idempotent.
- Preserve immutable order and price snapshots.
- Use integer minor units for money; avoid floating-point currency calculations.
- Keep Arabic and English content aligned and verify RTL and LTR layouts.
- Make accessibility, mobile responsiveness, and clear empty/error/loading states part of the implementation.

## Database changes

- Add a new numbered migration; do not rewrite a migration already applied in a shared environment.
- Keep foreign keys and CHECK constraints where appropriate.
- Document data backfills and operational impact.
- Test migrations against a clean local database and a representative existing database.
- Ensure tenant ownership and indexes are considered together.

## Pull request checklist

- [ ] Scope and acceptance criteria are clear.
- [ ] Typecheck passes.
- [ ] Production build passes.
- [ ] Relevant tests added and passing.
- [ ] Migration reviewed and tested, if applicable.
- [ ] Arabic/English and RTL/LTR behavior reviewed, if UI changes.
- [ ] Authorization and tenant isolation verified, if data access changes.
- [ ] No secrets or real customer data included.
- [ ] Documentation and known limitations updated.

## Reporting a vulnerability

Do not publish exploitable security details or credentials in a public issue. Contact the repository maintainers through a private channel and include the affected area, impact, and a reproducible description. Do not include real customer data.
