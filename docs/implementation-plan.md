# GLAMY implementation plan

## Product
Egyptian multi-vendor beauty marketplace with four experiences: customer storefront, vendor portal, platform administration and operational Control Tower.

## Required domains
Identity and access; vendor onboarding and verification; catalogue and product variants; inventory and reservations; carts and checkout; split vendor orders and shipments; payment attempts and verified webhooks; refunds; finance ledger and vendor settlements; promotions; reviews; support; notifications; exception queue; audit history.

## Delivery sequence
1. Foundation and CI.
2. Identity, roles and tenant-scoped vendor authorization.
3. Vendor onboarding, catalogue moderation and inventory.
4. Storefront, cart, address book and idempotent COD checkout.
5. Wallet / supported InstaPay provider sandbox, signed webhooks and reconciliation.
6. Courier adapter, manual fulfillment, split shipments and COD reconciliation.
7. Control Tower, analytics, support, security, accessibility, backup and restore.

## Non-negotiable acceptance rules
- API authorization is enforced server-side on every vendor-owned resource.
- Order item prices and discounts are immutable snapshots.
- Checkout and webhook processing are idempotent.
- Payment state is never trusted from browser redirects or uploaded screenshots.
- Every financial/admin mutation has an audit record.
- Tests cover cross-vendor access, payment event replay, order retry and shipment split.
- Production integrations require merchant/provider approval and live credentials.

## Launch decisions still required
Merchant of record; KYC policy; commissions and settlement schedule; provider and InstaPay product; courier partners and COD remittance; returns/warranty policy; vendor-fulfilled versus centrally controlled shipments.
