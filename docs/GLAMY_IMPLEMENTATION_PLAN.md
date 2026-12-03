# GLAMY — Implementation Plan

**Prepared:** 2026-12-03  
**Brand:** GLAMY  
**Market:** Egypt  
**Business model:** Multi-vendor marketplace  
**Languages:** Arabic (RTL) and English (LTR)  
**Payments:** Cash on Delivery, digital wallets, InstaPay (subject to provider capability and merchant onboarding)  
**Shipping:** Integrated courier APIs and manual fulfillment

## 1. Repository audit

The GitHub repository `GoooGzzz/Glamy` was accessible on 2026-12-03. GitHub reported:
- Public repository; default branch: `main`.
- Reported repository size: 0.
- No branches returned by the branch search.
- File retrieval returned the explicit GitHub error: `This repository is empty.`

The following paths were checked and were not present: `README.md`, `package.json`, `glamy.html`, `index.html`, `wrangler.toml`, and `wrangler.jsonc`.

**Audit result:** no application source, framework, tests, schema, deployment configuration, or existing integration can currently be verified. This plan establishes a greenfield baseline. Any prototype held outside this repository must be inspected separately before its code or behavior is treated as authoritative.

## 2. Product scope

GLAMY is a multi-vendor beauty commerce platform with four primary experiences:

1. **Customer storefront:** discovery, search, categories, brands, product details, variants/shades, cart, checkout, order tracking, returns, reviews and support.
2. **Vendor portal:** onboarding, verification, catalogue, stock, vendor orders, fulfillment, promotions, performance and settlement statements.
3. **Platform administration:** vendor moderation, catalogue approval, commission rules, order intervention, payments, refunds, shipping, customer support, roles and audit logs.
4. **Control Tower:** operational queue for unconfirmed COD, pending payments, low stock, delayed dispatch, courier exceptions, failed delivery, refunds, vendor performance and reconciliation.

## 3. Recommended technical architecture

- **Frontend:** React + TypeScript + Vite; responsive, mobile-first, Arabic RTL and English LTR.
- **API/business logic:** Cloudflare Workers.
- **Relational data:** Cloudflare D1.
- **Images and documents:** Cloudflare R2.
- **Async jobs:** Cloudflare Queues; use Workflows for durable multi-step operations where needed.
- **Scheduled work:** Cron Triggers for reminders, reconciliation and monitoring.
- **Source control and automation:** GitHub Actions for lint, type-check, tests, migrations checks and deployment.
- **Environments:** separate development, staging and production configuration and resources.

Use Cloudflare bindings for Cloudflare services. Keep secrets out of Git and Wrangler vars; use Worker secrets. Generate binding types from Wrangler configuration. Use separate staging and production resources.

## 4. Domain model

Initial relational domains:
- Identity: users, sessions, roles, permissions, addresses.
- Marketplace: vendors, vendor staff, verification documents, commission plans.
- Catalogue: brands, categories, products, variants, attributes, media.
- Inventory: vendor stock, stock movements, reservations, thresholds.
- Commerce: carts, orders, order items, shipments, delivery events.
- Payments: payment attempts, provider events, refunds, reconciliation.
- Finance: ledger entries, commissions, vendor balances, settlement batches, COD collections.
- Engagement: promotions, coupons, wishlists, reviews, loyalty events.
- Operations: support conversations, notifications, exception queue, audit events.

Every vendor-owned entity must be tenant-scoped. Vendor users must not read or modify another vendor's private data. Use explicit permission checks in the API, not frontend-only hiding.

## 5. Order and fulfillment lifecycle

Suggested order lifecycle:
1. Cart validation and stock availability check.
2. Order creation with immutable item price/discount snapshots.
3. Payment selection and payment attempt creation, or COD confirmation.
4. Stock reservation and vendor allocation.
5. Vendor acceptance and preparation.
6. One or more shipment records created for the order.
7. Courier handover or manual tracking entry.
8. Delivery attempts and status updates.
9. Delivery confirmation and COD reconciliation where applicable.
10. Returns/refunds, settlement and customer review.

Support split fulfillment: one basket may generate shipments from multiple vendors. Keep order-level customer visibility while tracking each shipment independently. Use idempotency keys for checkout and webhook processing; preserve an auditable status history.

## 6. Egypt payment and settlement plan

- **COD:** confirmation workflow, courier collection tracking, delivered/returned reconciliation.
- **Wallets:** integrate through an approved payment provider; verify signed server-to-server notifications before changing payment state.
- **InstaPay:** evaluate a provider-supported QR/payment-request flow and reconciliation process. Do not assume that a manual consumer transfer provides an API or instant merchant confirmation.
- **Refunds:** record request, approval, provider reference, completion and ledger impact.
- **Marketplace settlements:** define who is merchant of record, collection ownership, commission calculation, refunds, reserves, payout timing and COD cash responsibility before enabling vendor withdrawals.

Kashier is one provider candidate for technical due diligence because its documentation describes wallets, InstaPay QR/payment requests, webhooks, refunds and reconciliation. No provider is selected or contracted by this plan. Confirm merchant eligibility, supported flows, fees, settlement, connected accounts and payout terms directly with the provider.

## 7. Shipping plan

Implement a common shipping adapter interface:
- Integrated courier adapter: create shipment, cancel shipment, fetch tracking, receive signed webhook updates, retrieve COD/fee details where supported.
- Manual fulfillment: operator selects courier and enters tracking reference, fees, status and collection details.
- Shipment exception queue: delayed pickup, failed delivery, address issue, return-to-origin and COD discrepancy.

Select courier partners only after confirming Egypt coverage, API access, webhook quality, COD remittance process, service-level terms and return handling.

## 8. Delivery phases and acceptance criteria

### Phase 0 — Foundation
- Create project structure, linting, formatting, TypeScript checks and test runner.
- Add environment templates and secret-handling guidance.
- Establish staging/production configuration and deployment workflow.
- Add README, architecture decision records and contribution instructions.

**Exit:** clean install, reproducible build, automated checks and a documented staging deployment path.

### Phase 1 — Identity and marketplace core
- Authentication, password/session lifecycle and role-based access.
- Vendor onboarding and approval.
- Tenant-scoped API authorization.
- Initial D1 migrations and seed data.

**Exit:** customer, vendor staff and platform admin can sign in with verified permissions; cross-vendor access tests pass.

### Phase 2 — Catalogue and inventory
- Categories, brands, products, variants, media and search/filtering.
- Vendor stock, reservations and stock movement history.
- Product moderation and bulk import.

**Exit:** vendor can manage its catalogue and stock; storefront only exposes approved and available listings.

### Phase 3 — Storefront and checkout
- Arabic/English UI, responsive design, product discovery, cart and address book.
- Shipping estimates, coupon rules and order price snapshots.
- Idempotent order creation and stock reservation.

**Exit:** complete test purchase flow with COD in staging and no duplicate orders on retry.

### Phase 4 — Payments and finance
- Payment provider sandbox integration for wallets and supported InstaPay flow.
- Signed webhook verification, idempotent event handling and reconciliation.
- Commission ledger, refunds and settlement reports.

**Exit:** successful, failed, pending and refunded payment scenarios reconcile correctly; no order is marked paid from an unverified browser redirect or screenshot.

### Phase 5 — Shipping and operations
- Courier adapter, manual shipping, tracking timeline and shipment split.
- Vendor fulfillment queues and COD reconciliation.
- Control Tower exceptions and operator actions.

**Exit:** multi-vendor order can be fulfilled across separate shipments and exceptions are visible and auditable.

### Phase 6 — Growth and launch readiness
- Promotions, reviews, wishlist, loyalty and notification preferences.
- Analytics, vendor performance and customer support.
- Security, accessibility, performance, backup/restore and recovery tests.

**Exit:** launch checklist passes, policies are published, support and incident ownership are defined, and production credentials are configured securely.

## 9. Control Tower design principles

Every exception should show: severity, affected order/vendor/customer, age, cause, owner, recommended next action and action history. Prioritize actionable exceptions over vanity metrics. Support filters by status, vendor, courier, age and financial exposure.

## 10. Non-functional requirements

- Server-side authorization and tenant isolation.
- Validated inputs, rate limiting, secure session handling and CSRF protection where applicable.
- Signed and idempotent payment/courier webhooks.
- Immutable audit trail for financial and administrative actions.
- Database migrations with rollback/recovery strategy.
- Automated unit, API, authorization, integration and end-to-end tests.
- Arabic RTL and English LTR coverage, accessible forms and mobile-first performance.
- Observability for errors, queue failures, payment mismatches and courier exceptions.
- Backups and tested restore procedure.

## 11. Decisions required before production integrations

1. Merchant of record and legal contracting entity.
2. Vendor onboarding/KYC documents and approval policy.
3. Commission calculation, settlement cycle, reserves and refund liability.
4. Payment provider and exact InstaPay/wallet product availability for the merchant.
5. Initial courier partners, geographic coverage and COD remittance terms.
6. Returns, cancellations, warranty and customer-data policies.
7. Whether vendors can fulfill their own shipments or all shipments are centrally controlled.

## 12. Definition of done

A feature is not complete merely because its UI is visible. It must persist real data, enforce authorization on the server, handle failures and retries, provide an auditable history, pass automated tests, and work in the staging environment with real integration sandboxes. Production launch requires merchant/provider approvals and live credentials supplied through secure secret configuration.
