# Architecture decisions

## ADR-001: Cloudflare-first application
React + TypeScript + Vite for the web client; Cloudflare Workers for APIs; D1 for relational data; R2 for media. Queues, Workflows and Cron are introduced only for workflows that need asynchronous or durable execution.

## ADR-002: Tenant isolation
Every vendor-owned record carries a vendor identifier. API handlers must derive vendor scope from the authenticated principal and enforce it in SQL predicates. Client-supplied vendor IDs are never authorization.

## ADR-003: Payment integrity
Provider webhooks must be signature-verified, replay-safe and idempotent. A browser return URL cannot mark an order paid. Manual InstaPay transfers require a provider-confirmed flow or reconciliation before paid status.

## ADR-004: Environment separation
Preview and production use separate D1 databases, R2 buckets, secrets and allowed origins. Production secrets are never committed to Git.
