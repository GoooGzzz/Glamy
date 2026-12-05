# GLAMY

**Egypt's bilingual beauty marketplace — built for customers, brands, and independent sellers.**

GLAMY is an Egypt-first, Arabic/English multi-vendor beauty commerce platform in active development. The project is building a connected foundation for product discovery, vendor operations, marketplace governance, and the commerce infrastructure required for local payments and fulfilment.

> **Build with ambition. Ship with evidence.** This repository distinguishes working code from roadmap targets; planned integrations are never presented as live services.

## Product direction

- **Customer experience:** bilingual discovery, product catalogue, variants, customer accounts, and a future end-to-end shopping journey.
- **Vendor ecosystem:** vendor applications, approval, catalogues, inventory, order fulfilment, and vendor-scoped team permissions.
- **Marketplace operations:** moderation, support, financial visibility, auditability, and platform controls.
- **Egypt-first commerce:** COD, digital wallets, InstaPay-related workflows, courier integrations, returns, and vendor settlement — subject to provider capability, commercial agreements, and implementation.

## Current engineering foundation

| Area | Current status |
|---|---|
| Web application | Bilingual React + TypeScript + Vite storefront with responsive product photography and category filters |
| API runtime | Cloudflare Worker with health route |
| Customer identity | Register, login, current-session, logout routes implemented |
| Authentication storage | D1 migration for hashed sessions and rate-limit state |
| Marketplace schema | Vendors, memberships, catalogue, inventory, orders, shipments, payment events, audit logs and persistent customer carts |
| CI | GitHub Actions typecheck/build workflow |
| Sourced catalogue preview | 13 retail-reference products with Egyptian EGP prices and retailer product images; demo-only, not purchasable |\n| Year-end campaign | 15% offer / delivery threshold / gift threshold shown as a non-redeemable campaign preview |\n| Production infrastructure | Not provisioned or deployed |
| Vendor workflows / checkout / payments / couriers | Planned; not live |

## Technology

- React, TypeScript, Vite
- Cloudflare Workers
- Cloudflare D1
- Cloudflare R2 planned for media
- GitHub Actions for continuous integration

## Developer documentation

| Document | What it covers |
|---|---|
| [Developer Overview](docs/DEVELOPER_OVERVIEW.md) | Mission, capabilities, implementation status, roadmap |
| [System Architecture](docs/ARCHITECTURE.md) | System context, request path, trust boundaries, deployment sequence |
| [API Reference](docs/API_REFERENCE.md) | Implemented API routes, payloads, responses and limitations |
| [Database Model](docs/DATABASE.md) | Migration-backed tables, ER diagram and authorization requirements |
| [Contributing](CONTRIBUTING.md) | Local setup, standards, pull request workflow |
| [Implementation Plan](docs/GLAMY_IMPLEMENTATION_PLAN.md) | Milestones and architecture decisions |

## Run locally

Requirements: a current Node.js LTS release and npm.

```bash
git clone https://github.com/GoooGzzz/Glamy.git
cd Glamy
npm install
npm run dev
```

## Validate changes

```bash
npm run typecheck
npm run build
```

For Worker and D1 work, configure Wrangler and use a local D1 database. Do not run local development against production data.

## Administrator console\n\nThe bilingual operations dashboard is available at `/admin`. See [Administrator Setup](docs/ADMIN_SETUP.md) for role protection, one-time secure provisioning, and deployment requirements. The repository does not contain administrator credentials.\n\n## Database migrations

Provision a D1 database and configure its binding as `DB` before applying migrations:

```bash
npx wrangler d1 migrations apply glamy-marketplace --local
npx wrangler d1 migrations apply glamy-marketplace --remote
```

Apply remote migrations only after verifying the target account, database, migration plan, and backup/rollback approach.

## Authentication notes

The current customer identity implementation uses PBKDF2-HMAC-SHA-256 password derivation with a unique random salt and opaque server-side sessions whose stored values are SHA-256 hashes. Session cookies are Secure, HttpOnly, and SameSite=Strict. These are initial controls, not a complete production security programme.

Before public launch, GLAMY still requires email verification, password reset, bot mitigation, security and abuse monitoring, robust tests, controlled administrator provisioning, and production infrastructure validation.

## Project status and collaboration

The application is not yet a production marketplace. The storefront currently presents 13 sourced product-reference listings with retailer image links and prices checked on 3 December 2026. These are demo-only listings, not GLAMY inventory or supplier offers. The preview bag is local UI state; the Worker cart/order APIs are separate and D1 is not yet provisioned. Vendor registration and management, live payment verification, courier integrations, settlements, and production operations remain unfinished.

Contributions should follow [CONTRIBUTING.md](CONTRIBUTING.md). Security vulnerabilities and credentials must not be posted in public issues.

**Repository:** https://github.com/GoooGzzz/Glamy
