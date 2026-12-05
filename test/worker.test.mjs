import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker.ts";

const env = {
  ASSETS: { fetch: async () => new Response("asset") },
  DB: {
    prepare() {
      throw new Error("Database should not be accessed by these unauthenticated requests");
    },
  },
};

test("health endpoint reports service and database readiness", async () => {
  const readyEnv = { ...env, DB: { prepare: (query) => ({ first: async () => query === "SELECT 1 AS ready" ? { ready: 1 } : null }) } };
  const response = await worker.fetch(new Request("https://glamy.test/api/health"), readyEnv);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json().then(({ ok, service, database }) => ({ ok, service, database })), {
    ok: true,
    service: "glamy-api",
    database: "ready",
  });
  assert.equal(response.headers.get("cache-control"), "no-store");
});

test("health endpoint returns 503 when D1 is unavailable", async () => {
  const response = await worker.fetch(new Request("https://glamy.test/api/health"), env);
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json().then(({ ok, database }) => ({ ok, database })), { ok: false, database: "unavailable" });
});

test("cart read requires a customer session", async () => {
  const response = await worker.fetch(new Request("https://glamy.test/api/cart"), env);
  assert.equal(response.status, 401);
});

test("order history requires a customer session", async () => {
  const response = await worker.fetch(new Request("https://glamy.test/api/orders"), env);
  assert.equal(response.status, 401);
});

test("cart mutation rejects a cross-origin request", async () => {
  const response = await worker.fetch(new Request("https://glamy.test/api/cart/items", {
    method: "PUT",
    headers: { Origin: "https://attacker.test", "Content-Type": "application/json" },
    body: JSON.stringify({ productId: "p1", quantity: 1 }),
  }), env);
  assert.equal(response.status, 403);
});

test("checkout rejects a cross-origin request", async () => {
  const response = await worker.fetch(new Request("https://glamy.test/api/orders", {
    method: "POST",
    headers: { Origin: "https://attacker.test", "Content-Type": "application/json" },
    body: JSON.stringify({}),
  }), env);
  assert.equal(response.status, 403);
});

test("salon appointment requests require a customer session", async () => {
  const response = await worker.fetch(new Request("https://glamy.test/api/salon-appointments", {
    method: "POST",
    headers: { Origin: "https://glamy.test", "Content-Type": "application/json" },
    body: JSON.stringify({ salonSlug: "elle-zamalek", serviceId: "blowout", appointmentDate: "2026-12-10", appointmentTime: "13:00", paymentMethod: "wallet" }),
  }), env);
  assert.equal(response.status, 401);
});

test("salon appointment requests reject cross-origin submissions", async () => {
  const response = await worker.fetch(new Request("https://glamy.test/api/salon-appointments", {
    method: "POST",
    headers: { Origin: "https://attacker.test", "Content-Type": "application/json" },
    body: JSON.stringify({ salonSlug: "elle-zamalek", serviceId: "blowout", appointmentDate: "2026-12-10", appointmentTime: "13:00", paymentMethod: "wallet" }),
  }), env);
  assert.equal(response.status, 403);
});

test("salon appointment history requires a customer session", async () => {
  const response = await worker.fetch(new Request("https://glamy.test/api/salon-appointments"), env);
  assert.equal(response.status, 401);
});

test("admin actions require an authenticated administrator", async () => {
  const response = await worker.fetch(new Request("https://glamy.test/api/admin/action", {
    method: "POST",
    headers: { Origin: "https://glamy.test", "Content-Type": "application/json" },
    body: JSON.stringify({ entity: "orders", id: "order-1", status: "confirmed" }),
  }), env);
  assert.equal(response.status, 401);
});

test("admin actions reject cross-origin requests before session lookup", async () => {
  const response = await worker.fetch(new Request("https://glamy.test/api/admin/action", {
    method: "POST",
    headers: { Origin: "https://attacker.test", "Content-Type": "application/json" },
    body: JSON.stringify({ entity: "vendors", id: "vendor-1", status: "approved" }),
  }), env);
  assert.equal(response.status, 403);
});
