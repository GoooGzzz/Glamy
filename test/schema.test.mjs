import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../worker.ts";

class SQLiteD1 {
  constructor(db) { this.db = db; }
  prepare(query) {
    let values = [];
    return {
      bind(...args) { values = args; return this; },
      first: async () => this.db.prepare(query).get(...values) ?? null,
      all: async () => ({ results: this.db.prepare(query).all(...values) }),
      run: async () => {
        const result = this.db.prepare(query).run(...values);
        return { meta: { changes: result.changes } };
      },
    };
  }
}

function migratedDatabase() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  const migrations = readdirSync(new URL("../migrations/", import.meta.url))
    .filter((name) => /^\d+.*\.sql$/.test(name)).sort();
  for (const migration of migrations) db.exec(readFileSync(new URL(`../migrations/${migration}`, import.meta.url), "utf8"));
  return db;
}

test("all ordered D1 migrations apply and provide tables and columns used by the Worker", () => {
  const db = migratedDatabase();
  assert.equal(readdirSync(new URL("../migrations/", import.meta.url)).filter((name) => /^\d+.*\.sql$/.test(name)).length, 6);

  const expected = {
    users: ["id", "email", "phone", "full_name", "password_hash", "status", "platform_role", "username"],
    auth_sessions: ["token_hash", "user_id", "expires_at", "last_seen_at"],
    auth_rate_limits: ["key_hash", "attempts", "window_expires_at"],
    products: ["id", "vendor_id", "category_id", "name_en", "name_ar", "price_minor", "currency", "status", "is_demo"],
    orders: ["id", "order_number", "customer_id", "customer_name", "customer_phone", "total_minor", "payment_method", "payment_status", "order_status"],
    order_items: ["order_id", "vendor_id", "product_id", "commission_minor"],
    shipments: ["order_id", "vendor_id", "status"],
    audit_logs: ["actor_user_id", "action", "entity_type", "entity_id", "metadata_json"],
    customer_carts: ["id", "customer_id"],
    customer_cart_items: ["cart_id", "product_id", "quantity"],
    salon_appointment_requests: ["id", "reference", "customer_id", "salon_slug", "service_id", "appointment_date", "appointment_time", "price_minor", "deposit_minor", "deposit_status", "appointment_status"],
  };
  for (const [table, columns] of Object.entries(expected)) {
    const actual = new Set(db.prepare(`PRAGMA table_info(${table})`).all().map(({ name }) => name));
    for (const column of columns) assert.ok(actual.has(column), `${table}.${column} is required by Worker queries`);
  }

  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM products WHERE is_demo = 1").get().n, 13);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM users WHERE platform_role = 'admin'").get().n, 0);
  db.close();
});

test("admin bootstrap and username sign-in work against the migrated schema", async () => {
  const db = migratedDatabase();
  const env = {
    ASSETS: { fetch: async () => new Response("asset") },
    DB: new SQLiteD1(db),
    ADMIN_BOOTSTRAP_TOKEN: "test-only-bootstrap-token-never-deployed",
  };
  const bootstrap = await worker.fetch(new Request("https://glamy.test/api/admin/bootstrap", {
    method: "POST",
    headers: { Origin: "https://glamy.test", Authorization: `Bearer ${env.ADMIN_BOOTSTRAP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ username: "schema-admin", fullName: "Schema Test Admin", password: "test-only-password-12345" }),
  }), env);
  assert.equal(bootstrap.status, 200, await bootstrap.clone().text());
  assert.equal((await bootstrap.json()).user.platform_role, "admin");

  const login = await worker.fetch(new Request("https://glamy.test/api/auth/login", {
    method: "POST",
    headers: { Origin: "https://glamy.test", "Content-Type": "application/json", "CF-Connecting-IP": "127.0.0.5" },
    body: JSON.stringify({ identifier: "schema-admin", password: "test-only-password-12345" }),
  }), env);
  assert.equal(login.status, 200, await login.clone().text());
  const cookie = login.headers.get("set-cookie").split(";")[0];
  const overview = await worker.fetch(new Request("https://glamy.test/api/admin/overview", { headers: { Cookie: cookie } }), env);
  assert.equal(overview.status, 200, await overview.clone().text());
  assert.equal((await overview.json()).counts.customers, 0);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM users WHERE platform_role = 'admin'").get().n, 1);
  db.close();
});
