# GLAMY — Developer Overview

> Building Egypt's bilingual, multi-vendor beauty commerce platform.

GLAMY is being developed as a marketplace infrastructure for beauty brands, independent sellers, professional vendors, and customers in Egypt. The product direction combines a customer storefront, vendor operations, platform administration, and the commerce services needed to connect them.

This document is the shared technical introduction for engineers, contributors, implementation partners, and reviewers.

## 1. Who we are

We are the team building GLAMY: a commerce platform designed around the realities of Egypt's beauty market.

Our objective is not simply to publish a product catalogue. We are building the foundations for a connected marketplace where:

- Customers can discover and purchase beauty products through an Arabic- and English-language experience.
- Vendors can manage their own products, stock, orders, and business activity.
- Marketplace operators can review vendors, oversee transactions, support customers, and monitor marketplace performance.
- The platform can support local payment methods, delivery partners, returns, and vendor settlement workflows as integrations are approved and implemented.

The product is being developed in milestones. This overview distinguishes implemented foundations from planned capabilities so developers can assess the real state of the codebase.

## 2. What GLAMY is designed to do

### Customer experience
- Browse beauty products and categories.
- Search, filter, and compare catalogue items.
- View product details and available variants.
- Manage a customer account and authenticated session.
- Build a cart and, in a later commerce milestone, complete an order.

### Vendor experience
- Apply to join the marketplace and complete an approval process.
- Manage a vendor-owned catalogue and product variants.
- Maintain inventory and receive relevant order information.
- Process vendor fulfilment and track operational performance.
- Review sales, fees, payouts, and reconciliation information when the finance module is delivered.

### Marketplace operations
- Manage customers, vendors, categories, products, and orders.
- Enforce role-based access and vendor data isolation.
- Review marketplace activity and operational exceptions.
- Maintain an auditable record of sensitive administrative actions.

### Egypt-first commerce
The intended local operating model includes:
- Arabic and English with right-to-left and left-to-right layouts.
- Cash on Delivery.
- Digital wallet and InstaPay payment pathways, subject to provider and merchant integration requirements.
- Integrated courier services alongside controlled manual fulfilment.
- Vendor-aware order handling, including the possibility of separate shipments for products supplied by different vendors.

These are product requirements and integration targets, not claims that live payment or courier services are already connected.

## 3. Current implementation

The active implementation branch is `feat/identity-auth`.

| Area | Current state |
|---|---|
| Frontend foundation | React, TypeScript, and Vite application |
| Storefront | Responsive bilingual demo storefront using sample catalogue data |
| API foundation | Cloudflare Worker entry point and health endpoint |
| Database design | Initial D1 marketplace schema and identity migration |
| Customer identity | Registration, login, current-session lookup, and logout endpoints implemented |
| Password storage | PBKDF2-HMAC-SHA-256 with per-user random salts |
| Session handling | Random opaque session tokens; only SHA-256 token hashes stored in D1 |
| Session cookie | Secure, HttpOnly, SameSite=Strict |
| Basic abuse controls | Per-IP authentication attempt throttling and same-origin checks for POST requests |
| CI | GitHub Actions type-check and production-build workflow |

**Important:** the application is not yet a live marketplace. D1 resources have not been provisioned or connected in production, and the authentication endpoints have not been deployed to a live domain. The catalogue remains sample data.

## 4. Technology direction

- **Frontend:** React + TypeScript + Vite
- **Application API:** Cloudflare Workers
- **Relational data:** Cloudflare D1
- **Product media:** Cloudflare R2 (planned)
- **Automation and delivery:** GitHub Actions
- **Quality gates:** Type checking and production build in CI

The architecture is intended to keep customer, vendor, and operator permissions enforced by the server rather than relying on frontend visibility.

## 5. Engineering principles

1. **Tenant isolation:** every vendor-owned record and operation must be scoped and authorized server-side.
2. **Least privilege:** customers, vendor members, support staff, and administrators receive only the permissions required for their role.
3. **Financial traceability:** order totals, fees, refunds, COD collections, and vendor settlements must be reconcilable and auditable.
4. **Immutable order snapshots:** the price, product description, and variant details accepted at purchase must remain traceable even if catalogue data changes later.
5. **Idempotent integrations:** payment and courier callbacks must tolerate retries without duplicating financial or fulfilment events.
6. **Secure identity:** no public administrator self-registration; privileged access must be provisioned through a controlled process.
7. **Honest release status:** planned features must not be presented as operational until implemented, tested, and configured.

## 6. Roadmap

### Foundation — in progress
- Application shell and CI.
- Initial marketplace schema.
- Customer identity and session API.

### Marketplace operations — next
- Vendor application and approval.
- Vendor membership and role permissions.
- Server-enforced vendor data boundaries.
- Persistent catalogue, variants, and inventory.
- Operator control area.

### Commerce
- Cart and order creation.
- Multi-vendor order splitting and shipment tracking.
- Order status history and customer notifications.
- Returns and refunds.

### Egypt payment and fulfilment
- Evaluate and contract payment providers.
- Define merchant-of-record and vendor settlement arrangements.
- Implement verified payment callbacks and reconciliation.
- Evaluate courier coverage, API support, COD remittance, and returns.
- Support controlled manual fulfilment where needed.

### Launch readiness
- Email verification and password recovery.
- Bot mitigation, monitoring, backups, and incident procedures.
- Security and tenant-isolation testing.
- Staging and production environments.
- Operational and support playbooks.

## 7. How developers can contribute

1. Review the implementation plan in `docs/GLAMY_IMPLEMENTATION_PLAN.md`.
2. Review the active pull requests and work from feature branches.
3. Keep changes scoped to one milestone.
4. Add or update migrations for schema changes.
5. Add tests for authorization boundaries and business-critical behavior.
6. Run:
   ```bash
   npm install
   npm run typecheck
   npm run build
   ```
7. Document environment variables, migrations, and any external service assumptions.
8. Do not commit credentials, production data, API keys, or real customer information.

## 8. Repository

- GitHub: https://github.com/GoooGzzz/Glamy
- Foundation plan: `docs/GLAMY_IMPLEMENTATION_PLAN.md`
- Current identity work: `feat/identity-auth`

## 9. What GLAMY can become

GLAMY is intended to provide more than a storefront: a shared commerce platform connecting customers, independent beauty vendors, marketplace operations, payments, and fulfilment in one coherent system.

We welcome developers and technical partners who can help build reliable, secure, accessible, and locally relevant marketplace infrastructure. The standard is working software, clear evidence, and transparent delivery status—not feature claims without implementation.
