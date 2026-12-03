# GLAMY System Architecture

GLAMY is an Egypt-first, bilingual beauty marketplace. The architecture separates the customer experience, API boundary, marketplace data, and external commerce providers so each area can evolve without weakening tenant or financial controls.

## System context

```mermaid
flowchart LR
  C[Customers] --> FE[React + TypeScript storefront]
  V[Future vendor operators] --> FE
  O[Future marketplace operations] --> FE
  FE -->|HTTPS / same-origin API| W[Cloudflare Worker]
  FE -->|Static assets| A[Cloudflare Assets]
  W --> D[(Cloudflare D1)]
  W -. future media .-> R[(Cloudflare R2)]
  W -. future events .-> Q[Queues / Workflows]
  W -. future integration .-> P[Payment providers]
  W -. future integration .-> L[Courier partners]
  G[GitHub Actions] -->|CI checks| REPO[GitHub repository]
  REPO -->|reviewed deployment pipeline planned| W
```

**Current implementation:** React + TypeScript + Vite storefront, Worker API entry point, health endpoint, customer registration/login/session/logout endpoints, and SQL migrations. The D1 binding and production infrastructure have not yet been provisioned.

**Planned integrations:** R2 media storage, asynchronous queues/workflows, payment providers, courier partners, and automated deployment to production. These are architectural targets, not live integrations.

## Runtime request path

1. The browser loads the Vite-built static application through the Worker asset binding.
2. Browser API requests use same-origin `/api/*` routes.
3. The Worker validates the route and request, then uses parameterized D1 statements.
4. Authenticated requests present the `glamy_session` cookie. The Worker hashes the opaque token and looks up the matching server-side session.
5. Responses carrying user or account information are marked `Cache-Control: no-store`.

## Trust boundaries and engineering rules

- **Browser is untrusted:** never accept a vendor ID, role, price, commission, payment state, or stock adjustment as authoritative merely because the client sent it.
- **Tenant isolation:** every vendor-owned read and write must be scoped by a vendor membership checked on the server. This authorization layer is not yet implemented.
- **Financial integrity:** order line items must preserve immutable product/price snapshots; payment events must be verified and idempotent before changing financial state.
- **Least privilege:** customer, vendor, and platform-operator permissions must be distinct. Do not expose platform roles through public registration.
- **Secrets:** provider credentials and deployment tokens belong in managed secrets, never in source control.
- **Operational traceability:** sensitive actions, vendor approvals, order changes, refunds, and settlement events should create audit records.

## Data domains

- Identity: `users`, `auth_sessions`, `auth_rate_limits`
- Marketplace supply: `vendors`, `vendor_members`
- Catalogue and stock: `categories`, `products`, `product_variants`, `inventory`
- Commerce: `orders`, `order_items`
- Fulfilment and payment evidence: `shipments`, `payment_events`
- Governance: `audit_logs`

See [Database Model](DATABASE.md) for the current migration-backed entity relationship diagram.

## Deployment sequence

1. Configure and review the Cloudflare Worker and static asset settings.
2. Provision a D1 database and bind it as `DB`.
3. Apply migrations in order and verify the schema in the target environment.
4. Configure HTTPS, domain routing, observability, and managed secrets.
5. Add automated tests for authentication, authorization, and data isolation.
6. Deploy to a staging environment, validate migrations and rollback procedures, then promote through reviewed release controls.

Do not deploy this branch as a production marketplace yet. Vendor authorization, checkout, payment verification, courier workflows, and production operational controls remain incomplete.
