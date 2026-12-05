# GLAMY Database Model

This document describes the tables present in the current SQL migrations. Preview deployments create and bind a dedicated `glamy-marketplace-preview` D1 database and apply migrations before deploying the Worker. This does not provision or modify production resources.

## Entity relationship diagram

```mermaid
erDiagram
  USERS ||--o{ VENDOR_MEMBERS : joins
  VENDORS ||--o{ VENDOR_MEMBERS : has
  CATEGORIES ||--o{ CATEGORIES : parent_of
  VENDORS ||--o{ PRODUCTS : owns
  CATEGORIES o|--o{ PRODUCTS : classifies
  PRODUCTS ||--o{ PRODUCT_VARIANTS : has
  PRODUCT_VARIANTS ||--o| INVENTORY : stock_record
  VENDORS ||--o{ INVENTORY : controls
  USERS o|--o{ ORDERS : places
  ORDERS ||--|{ ORDER_ITEMS : contains
  VENDORS ||--o{ ORDER_ITEMS : fulfils
  PRODUCTS ||--o{ ORDER_ITEMS : referenced_by
  PRODUCT_VARIANTS o|--o{ ORDER_ITEMS : selected_as
  ORDERS ||--o{ SHIPMENTS : split_into
  VENDORS ||--o{ SHIPMENTS : fulfils
  ORDERS ||--o{ PAYMENT_EVENTS : records
  USERS o|--o{ AUDIT_LOGS : acts
  USERS ||--o{ AUTH_SESSIONS : owns
```

## Tables

| Domain | Table | Purpose |
|---|---|---|
| Identity | `users` | Customer identity, contact details, account status, password hash, platform role |
| Identity | `auth_sessions` | Hashed opaque session token, user, expiry and last-seen timestamps |
| Identity | `auth_rate_limits` | Hashed rate-limit key and attempt-window state |
| Marketplace | `vendors` | Vendor profile, unique slug, approval status and commission basis points |
| Marketplace | `vendor_members` | User membership and vendor-scoped role |
| Catalogue | `categories` | Bilingual category hierarchy |
| Catalogue | `products` | Vendor-owned bilingual product listing, price, moderation status, product image/source references, price-check date and demo-only flag |
| Catalogue | `product_variants` | SKU and bilingual option values |
| Inventory | `inventory` | Per-variant stock, reservations and reorder level |
| Commerce | `orders` | Customer/order contact snapshot, totals, payment method/status and order status |
| Commerce | `order_items` | Vendor-specific order lines with product name, SKU and unit-price snapshots |
| Fulfilment | `shipments` | Per-vendor shipment, courier/tracking details, COD collection and status |
| Payments | `payment_events` | Provider event record with unique provider/event identifier and verification flag |
| Governance | `audit_logs` | Actor, action, entity and metadata record |

## Important constraints already in the schema

- Vendor slugs are unique; product slugs are unique within a vendor.
- Product SKU values are globally unique.
- Inventory quantities cannot be negative, and reserved quantity cannot exceed on-hand quantity.
- Order item quantities must be positive; monetary amount columns use integer minor units.
- Payment provider event IDs are unique per provider to support deduplication.
- Vendor commission is stored in basis points and constrained to 0–10,000.
- Status and role values are constrained by SQL CHECK clauses.

## Authorization requirements for future implementation

The schema alone does not enforce vendor tenant isolation. Every vendor API must:
1. Authenticate the caller.
2. Resolve active membership for the requested vendor.
3. Check the required vendor role for the operation.
4. Scope all data queries and mutations by the authorized vendor ID.
5. Record sensitive changes in `audit_logs`.

Never trust a vendor ID or role supplied only by the browser.

## Migration history

- `0001_marketplace_core.sql`: core marketplace, catalogue, stock, orders, fulfilment, payment-event and audit tables.
- `0002_identity_auth.sql`: platform role, sessions and authentication rate-limit tables.
- `0003_customer_commerce.sql`: persistent customer carts and customer order lookup index.
- `0004_demo_catalogue.sql`: product image/source metadata and 13 clearly marked, non-purchasable retail reference products.
- `0005_salon_appointments.sql`: customer appointment requests with pending salon confirmation and unpaid wallet/InstaPay deposit metadata.
- `0006_admin_username.sql`: nullable unique username used for administrator sign-in.

The preview workflow provisions the named D1 database if missing, then runs `wrangler d1 migrations apply --remote` before deploying. It generates a temporary Wrangler config with the discovered database ID; the file is ignored by Git. Run this workflow only on `feat/identity-auth`. Production provisioning is a separate operation and is intentionally outside this workflow.
