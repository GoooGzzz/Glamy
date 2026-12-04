# GLAMY administration scope

The `/admin` workspace is designed as the central control room for the full beauty marketplace.

## Operational modules

- Executive overview: clearly labelled fictional client-preview metrics plus a separate live database area.
- Orders: order reference, customer, contact, amount, payment method/status and fulfilment status.
- Fulfilment: shipment, courier, tracking, COD collected, shipping fee and delivery status.
- Partners: vendor onboarding state, contacts and commission rate.
- Products: catalogue records, Arabic/English names, price, vendor and moderation status.
- Inventory: SKU, on-hand, reserved, available and reorder threshold.
- Categories: bilingual category taxonomy and activation status.
- Appointments: salon, service, date/time, deposit and appointment status.
- Customers: customer account directory and account status.
- Finance: recorded paid/pending/refunded order volume, payment status groups and recorded product commissions.
- Marketing, content and support: reserved modules; marked not connected until dedicated campaign/content/ticket workflows and tables exist.
- Reports: live grouped operational counts.
- Security: active admin/session counts and audit log viewer.
- Settings: current market, currency, languages, authentication mode and integration configuration status.

## Important operational boundary

The current admin API is read-only except for the separately documented one-time first-admin bootstrap endpoint. The dashboard does not yet perform order status changes, vendor approval, product moderation, stock adjustments, appointment changes, refunds, campaign publishing, support ticket actions, user suspension, or settings writes. Those require audited mutation endpoints, validation, confirmation and permission scopes. The UI does not pretend these workflows are live.

Finance figures are calculated from stored order and order-item records. They are not bank settlement statements, tax reports, audited profit, or payment-provider reconciliation. Payment and courier integrations remain unconfigured until real provider credentials and account approval are supplied.

Fictional overview numbers are display-only and are never inserted into live tables or presented as real platform records.
