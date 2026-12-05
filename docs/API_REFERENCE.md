# GLAMY API Reference

This reference documents the routes currently implemented in `worker.ts`. It is intentionally not a specification for future endpoints.

## Base URL

Use the same origin as the GLAMY web application. Local Vite development serves the frontend; the Worker API requires a configured Worker runtime and D1 binding.

## Conventions

- Request and response bodies use JSON unless otherwise stated.
- Authenticated browser requests rely on the `glamy_session` cookie. Use `credentials: "include"` in browser fetch calls.
- API responses set `Cache-Control: no-store`.
- POST routes reject a supplied `Origin` header when it differs from the request origin. A missing Origin header is currently accepted.
- Authentication attempts are rate-limited by client IP using D1 state.
- The session cookie is Secure, HttpOnly, SameSite=Strict, Path=/, with a 30-day maximum age.

## Health

### `GET /api/health`

Returns a basic Worker health response. This confirms the Worker route is responding; it does not prove database connectivity or end-to-end marketplace readiness.

Example response:

```json
{
  "ok": true,
  "service": "glamy-api",
  "environment": "cloudflare-workers",
  "timestamp": "2026-12-03T12:00:00.000Z"
}
```

## Register customer

### `POST /api/auth/register`

Creates a customer account and starts a session.

Request:

```json
{
  "fullName": "Example Customer",
  "email": "customer@example.com",
  "phone": "+201000000000",
  "password": "a-long-example-password"
}
```

Validation:
- `fullName`: 2–100 characters.
- `email`: valid email-like format, maximum 254 characters; normalized to lowercase.
- `phone`: optional; when supplied, 7–20 characters matching the accepted phone punctuation/digit pattern.
- `password`: 12–128 characters.

Success: `200`, JSON containing `ok: true` and the created user object; sets the session cookie.

Possible errors:
- `400`: invalid JSON or field validation.
- `403`: supplied Origin does not match request origin.
- `409`: account details already exist.
- `429`: rate limit exceeded.

Public registration creates the default customer role. It does not create vendors or administrators.

## Login

### `POST /api/auth/login`

Request:

```json
{
  "email": "customer@example.com",
  "password": "a-long-example-password"
}
```

Success: `200`, JSON containing `ok: true` and the user object; sets a new session cookie.

Possible errors:
- `401`: email or password is incorrect, account is not active, or credentials are invalid.
- `403`: supplied Origin does not match request origin.
- `429`: rate limit exceeded.
- `400`: invalid JSON.

## Current session

### `GET /api/auth/me`

Returns the authenticated user when a valid session cookie is present.

Success: `200` with `{ "user": { ... } }`.

Unauthenticated or invalid session: `401` with `{ "user": null }`.

## Logout

### `POST /api/auth/logout`

Revokes the current server-side session when a valid session cookie is present and expires the browser cookie.

Success: `200` with `{ "ok": true }`.

## Salon appointment requests

### `POST /api/salon-appointments`

Creates a customer-owned appointment request for one of the five listed Cairo salon branches. The request stores an estimated service price, a 20% deposit amount, and the selected wallet or InstaPay method. It does not capture payment or confirm the appointment; `depositStatus` is `pending` and the salon must accept the request before payment is completed.

Request:

```json
{
  "salonSlug": "elle-zamalek",
  "serviceId": "blowout",
  "appointmentDate": "2026-12-10",
  "appointmentTime": "13:00",
  "paymentMethod": "wallet"
}
```

Accepted service IDs are `blowout`, `manicure`, and `facial`. Times are selected from the UI's current sample slots. The Worker calculates the service price and deposit; browser-submitted prices are ignored. Requests require an authenticated customer and same-origin POST. Unique salon/date/time conflicts return `409`.

### `GET /api/salon-appointments`

Returns the authenticated customer's appointment requests. An unauthenticated request returns `401`.

## Browser example

```ts
const response = await fetch("/api/auth/me", {
  method: "GET",
  credentials: "include",
});

if (response.status === 401) {
  // No active customer session.
} else if (!response.ok) {
  throw new Error("Unable to load the current session");
}

const result = await response.json();
```

## Security implementation notes

- Passwords are derived with PBKDF2-HMAC-SHA-256 using 310,000 iterations and a unique random salt.
- Session tokens are random opaque values; only their SHA-256 hashes are stored in D1.
- The current rate limiter is IP-based and uses a 15-minute window with a threshold of more than 10 attempts.
- Sessions expire after 30 days and expired rows are cleaned when a new session is created.

These controls are an initial implementation, not a completed production security programme. Email verification, password reset, bot mitigation, stronger abuse controls, monitoring/alerting, automated security tests, and a controlled administrator provisioning process remain launch requirements.

## Planned, not implemented

There are currently no implemented public endpoints for vendor applications, vendor catalogue management, inventory, payment capture/webhooks, shipment tracking, returns, payouts, or marketplace reporting. Salon payments are recorded as pending preferences; no wallet or InstaPay integration captures the deposit yet.
