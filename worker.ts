interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}
interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<T[]>;
}
interface Env { ASSETS: { fetch(request: Request): Promise<Response> }; DB: D1Database; ADMIN_BOOTSTRAP_TOKEN?: string; }

const SESSION_SECONDS = 60 * 60 * 24 * 30;
const PBKDF2_ITERATIONS = 310_000;
const encoder = new TextEncoder();
function json(data: unknown, status = 200, headers: HeadersInit = {}): Response {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}
function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (v) => v.toString(16).padStart(2, "0")).join("");
}
function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}
async function sha256(value: string): Promise<string> {
  return bytesToHex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value))));
}
async function passwordHash(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: PBKDF2_ITERATIONS }, key, 256);
  return `pbkdf2-sha256$${PBKDF2_ITERATIONS}$${bytesToHex(salt)}$${bytesToHex(new Uint8Array(bits))}`;
}
async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algorithm, iterationsText, saltHex, expectedHex] = stored.split("$");
  const iterations = Number(iterationsText);
  if (algorithm !== "pbkdf2-sha256" || !Number.isInteger(iterations) || iterations < 100_000 || !saltHex || !expectedHex) return false;
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: hexToBytes(saltHex), iterations }, key, 256);
  const actual = new Uint8Array(bits);
  const expected = hexToBytes(expectedHex);
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i];
  return diff === 0;
}
function cookieValue(request: Request, name: string): string | null {
  for (const part of (request.headers.get("Cookie") ?? "").split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return value.join("=") || null;
  }
  return null;
}
function sessionCookie(token: string, maxAge: number): string {
  return `glamy_session=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("Origin");
  return !origin || origin === new URL(request.url).origin;
}
async function rateLimited(request: Request, db: D1Database): Promise<boolean> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const key = await sha256(`glamy-auth:${ip}`);
  await db.prepare(`INSERT INTO auth_rate_limits (key_hash, attempts, window_expires_at)
    VALUES (?, 1, datetime('now', '+15 minutes'))
    ON CONFLICT(key_hash) DO UPDATE SET
    attempts = CASE WHEN window_expires_at <= CURRENT_TIMESTAMP THEN 1 ELSE attempts + 1 END,
    window_expires_at = CASE WHEN window_expires_at <= CURRENT_TIMESTAMP THEN datetime('now', '+15 minutes') ELSE window_expires_at END`).bind(key).run();
  const row = await db.prepare("SELECT attempts FROM auth_rate_limits WHERE key_hash = ?").bind(key).first<{ attempts: number }>();
  return (row?.attempts ?? 0) > 10;
}
async function createSession(userId: string, db: D1Database): Promise<Response> {
  const raw = crypto.getRandomValues(new Uint8Array(32));
  let binary = "";
  for (const byte of raw) binary += String.fromCharCode(byte);
  const token = btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  const tokenHash = await sha256(token);
  await db.prepare("DELETE FROM auth_sessions WHERE expires_at <= CURRENT_TIMESTAMP").run();
  await db.prepare("INSERT INTO auth_sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").bind(tokenHash, userId).run();
  const user = await db.prepare("SELECT id, email, phone, full_name, platform_role FROM users WHERE id = ?").bind(userId).first();
  return json({ ok: true, user }, 200, { "Set-Cookie": sessionCookie(token, SESSION_SECONDS) });
}
async function auth(request: Request, env: Env): Promise<Response> {
  const path = new URL(request.url).pathname;
  if (request.method === "POST" && !sameOrigin(request)) return json({ error: "Invalid request origin" }, 403);
  if (path === "/api/auth/register" && request.method === "POST") {
    if (await rateLimited(request, env.DB)) return json({ error: "Too many attempts. Try again later." }, 429);
    let body: { fullName?: string; email?: string; phone?: string; password?: string };
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON body" }, 400); }
    const fullName = body.fullName?.trim() ?? "";
    const email = body.email?.trim().toLowerCase() ?? "";
    const phone = body.phone?.trim() ?? "";
    const password = body.password ?? "";
    if (fullName.length < 2 || fullName.length > 100) return json({ error: "Enter a valid full name" }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return json({ error: "Enter a valid email address" }, 400);
    if (phone && !/^\+?[0-9\s()-]{7,20}$/.test(phone)) return json({ error: "Enter a valid phone number" }, 400);
    if (password.length < 12 || password.length > 128) return json({ error: "Password must be 12–128 characters" }, 400);
    const existing = await env.DB.prepare("SELECT id FROM users WHERE email = ? OR (? <> '' AND phone = ?)").bind(email, phone, phone).first();
    if (existing) return json({ error: "An account with these details already exists" }, 409);
    const id = crypto.randomUUID();
    const hash = await passwordHash(password);
    await env.DB.prepare("INSERT INTO users (id, email, phone, full_name, password_hash, status) VALUES (?, ?, ?, ?, ?, 'active')").bind(id, email, phone || null, fullName, hash).run();
    return createSession(id, env.DB);
  }
  if (path === "/api/auth/login" && request.method === "POST") {
    if (await rateLimited(request, env.DB)) return json({ error: "Too many attempts. Try again later." }, 429);
    let body: { email?: string; identifier?: string; password?: string };
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON body" }, 400); }
    const identifier = (body.identifier ?? body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";
    if (password.length > 128 || identifier.length > 254) return json({ error: "Username or password is incorrect" }, 401);
    const user = await env.DB.prepare("SELECT id, password_hash, status FROM users WHERE lower(email) = ? OR lower(username) = ?").bind(identifier, identifier)
      .first<{ id: string; password_hash: string | null; status: string }>();
    const valid = !!user?.password_hash && user.status === "active" && await verifyPassword(password, user.password_hash);
    if (!valid) return json({ error: "Username or password is incorrect" }, 401);
    return createSession(user.id, env.DB);
  }
  if (path === "/api/auth/me" && request.method === "GET") {
    const token = cookieValue(request, "glamy_session");
    if (!token) return json({ user: null }, 401);
    const tokenHash = await sha256(token);
    const user = await env.DB.prepare(`SELECT u.id, u.email, u.phone, u.full_name, u.platform_role
      FROM auth_sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.expires_at > CURRENT_TIMESTAMP AND u.status = 'active'`).bind(tokenHash).first();
    if (!user) return json({ user: null }, 401);
    await env.DB.prepare("UPDATE auth_sessions SET last_seen_at = CURRENT_TIMESTAMP WHERE token_hash = ?").bind(tokenHash).run();
    return json({ user });
  }
  if (path === "/api/auth/logout" && request.method === "POST") {
    const token = cookieValue(request, "glamy_session");
    if (token) await env.DB.prepare("DELETE FROM auth_sessions WHERE token_hash = ?").bind(await sha256(token)).run();
    return json({ ok: true }, 200, { "Set-Cookie": sessionCookie("", 0) });
  }
  return json({ error: "Not found" }, 404);
}

type SessionUser = { id: string; email: string; phone: string | null; full_name: string; platform_role: string };
async function sessionUser(request: Request, db: D1Database): Promise<SessionUser | null> {
  const token = cookieValue(request, "glamy_session");
  if (!token) return null;
  return db.prepare(`SELECT u.id, u.email, u.phone, u.full_name, u.platform_role
    FROM auth_sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > CURRENT_TIMESTAMP AND u.status = 'active'`)
    .bind(await sha256(token)).first<SessionUser>();
}
async function bootstrapAdmin(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const configuredToken = env.ADMIN_BOOTSTRAP_TOKEN ?? "";
  const suppliedToken = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (configuredToken.length < 32 || suppliedToken !== configuredToken) return json({ error: "Not found" }, 404);
  if (!sameOrigin(request)) return json({ error: "Invalid request origin" }, 403);
  const existing = await env.DB.prepare("SELECT id FROM users WHERE platform_role = 'admin' LIMIT 1").first();
  if (existing) return json({ error: "Administrator already provisioned" }, 409);
  let body: { username?: string; fullName?: string; email?: string; password?: string };
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON body" }, 400); }
  const username = body.username?.trim() ?? "";
  const fullName = body.fullName?.trim() ?? "";
  const email = body.email?.trim().toLowerCase() || null;
  const password = body.password ?? "";
  if (!/^[a-zA-Z0-9._-]{3,40}$/.test(username) || fullName.length < 2 || fullName.length > 100 ||
      (email && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)) ||
      password.length < 16 || password.length > 128)
    return json({ error: "Provide a valid username, name, optional email and a 16–128 character password" }, 400);
  const duplicate = await env.DB.prepare("SELECT id FROM users WHERE lower(username) = lower(?) OR (? IS NOT NULL AND lower(email) = ?)").bind(username, email, email).first();
  if (duplicate) return json({ error: "Username or email already exists" }, 409);
  const id = crypto.randomUUID();
  await env.DB.prepare("INSERT INTO users (id, email, full_name, password_hash, status, platform_role, username) VALUES (?, ?, ?, ?, 'active', 'admin', ?)")
    .bind(id, email, fullName, await passwordHash(password), username).run();
  return createSession(id, env.DB);
}

async function adminSection(request: Request, env: Env): Promise<Response> {
  const user = await sessionUser(request, env.DB);
  if (!user) return json({ error: "Authentication required" }, 401);
  if (user.platform_role !== "admin") return json({ error: "Administrator access required" }, 403);
  const section = new URL(request.url).searchParams.get("section") ?? "overview";
  const queries: Record<string, string> = {
    orders: "SELECT id, order_number AS reference, customer_name AS name, customer_phone AS contact, total_minor AS amount_minor, payment_method, payment_status, order_status AS status, created_at FROM orders ORDER BY created_at DESC LIMIT 100",
    vendors: "SELECT id, display_name AS name, slug, contact_email AS email, contact_phone AS phone, commission_bps, status, created_at FROM vendors ORDER BY created_at DESC LIMIT 100",
    catalogue: "SELECT p.id, p.name_en AS name, p.name_ar AS name_ar, p.brand, p.price_minor AS amount_minor, p.currency, p.status, v.display_name AS vendor, p.created_at FROM products p JOIN vendors v ON v.id=p.vendor_id ORDER BY p.created_at DESC LIMIT 100",
    customers: "SELECT full_name AS name, email, phone, status, created_at FROM users WHERE platform_role='customer' ORDER BY created_at DESC LIMIT 100",
    appointments: "SELECT id, reference, salon_name AS salon, service_id AS service, appointment_date AS date, appointment_time AS time, price_minor AS amount_minor, deposit_status, appointment_status AS status, created_at FROM salon_appointment_requests ORDER BY appointment_date DESC, appointment_time DESC LIMIT 100",
    inventory: "SELECT p.name_en AS product, v.display_name AS vendor, pv.sku, i.quantity_on_hand AS on_hand, i.quantity_reserved AS reserved, (i.quantity_on_hand-i.quantity_reserved) AS available, i.reorder_level AS reorder_at, i.updated_at FROM inventory i JOIN product_variants pv ON pv.id=i.variant_id JOIN products p ON p.id=pv.product_id JOIN vendors v ON v.id=i.vendor_id ORDER BY available ASC LIMIT 100",
    categories: "SELECT name_en AS name, name_ar, slug, sort_order, is_active FROM categories ORDER BY sort_order, name_en LIMIT 100",
    shipments: "SELECT s.id, o.order_number AS order_ref, v.display_name AS vendor, s.courier_name AS courier, s.tracking_number, s.fulfillment_mode, s.status, s.shipping_fee_minor AS fee_minor, s.cod_collected_minor AS cod_minor, s.updated_at FROM shipments s JOIN orders o ON o.id=s.order_id JOIN vendors v ON v.id=s.vendor_id ORDER BY s.updated_at DESC LIMIT 100",
    audit: "SELECT action, entity_type, entity_id, metadata_json, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 100"
  };
  if (section === "finance") {
    const [payments, totals, commissions] = await Promise.all([
      env.DB.prepare("SELECT payment_status AS status, COUNT(*) AS transactions, SUM(total_minor) AS amount_minor FROM orders GROUP BY payment_status ORDER BY amount_minor DESC").all(),
      env.DB.prepare("SELECT COUNT(*) AS orders, COALESCE(SUM(CASE WHEN payment_status='paid' THEN total_minor ELSE 0 END),0) AS paid_minor, COALESCE(SUM(CASE WHEN payment_status='pending' THEN total_minor ELSE 0 END),0) AS pending_minor, COALESCE(SUM(CASE WHEN payment_status='refunded' THEN total_minor ELSE 0 END),0) AS refunded_minor FROM orders").first(),
      env.DB.prepare("SELECT COALESCE(SUM(commission_minor),0) AS commission_minor FROM order_items").first()
    ]);
    return json({ section, available: true, metrics: [{label:"Orders",value:totals?.orders??0},{label:"Paid volume (EGP)",value:((totals?.paid_minor??0)/100).toLocaleString("en-EG",{minimumFractionDigits:2})},{label:"Pending volume (EGP)",value:((totals?.pending_minor??0)/100).toLocaleString("en-EG",{minimumFractionDigits:2})},{label:"Refunded volume (EGP)",value:((totals?.refunded_minor??0)/100).toLocaleString("en-EG",{minimumFractionDigits:2})},{label:"Recorded commissions (EGP)",value:((commissions?.commission_minor??0)/100).toLocaleString("en-EG",{minimumFractionDigits:2})}], columns:["status","transactions","amount_minor"], rows:payments.results, note:"Derived from recorded orders and order items. This is platform-recorded volume, not bank settlement or audited profit." });
  }
  if (section === "reports") {
    const [orders, products, vendors, appointments] = await Promise.all([
      env.DB.prepare("SELECT order_status AS label, COUNT(*) AS value FROM orders GROUP BY order_status").all(),
      env.DB.prepare("SELECT status AS label, COUNT(*) AS value FROM products GROUP BY status").all(),
      env.DB.prepare("SELECT status AS label, COUNT(*) AS value FROM vendors GROUP BY status").all(),
      env.DB.prepare("SELECT appointment_status AS label, COUNT(*) AS value FROM salon_appointment_requests GROUP BY appointment_status").all()
    ]);
    return json({section,available:true,metrics:[],columns:["area","status","records"],rows:[...orders.results.map((x:any)=>({area:"Orders",status:x.label,records:x.value})),...products.results.map((x:any)=>({area:"Products",status:x.label,records:x.value})),...vendors.results.map((x:any)=>({area:"Partners",status:x.label,records:x.value})),...appointments.results.map((x:any)=>({area:"Appointments",status:x.label,records:x.value}))],note:"Live grouped counts from the configured database."});
  }
  if (section === "settings") return json({section,available:true,metrics:[{label:"Currency",value:"EGP"},{label:"Market",value:"Egypt"},{label:"Languages",value:"Arabic / English"},{label:"Authentication",value:"HttpOnly secure session"},{label:"Administrator role",value:"Role-checked on every admin API request"},{label:"Payment integrations",value:"Not configured"},{label:"Courier integrations",value:"Not configured"}],columns:[],rows:[],note:"Environment and integration status. Secrets are never displayed in this panel."});
  if (section === "security") {
    const [admins,sessions,logs] = await Promise.all([
      env.DB.prepare("SELECT COUNT(*) AS count FROM users WHERE platform_role='admin' AND status='active'").first(),
      env.DB.prepare("SELECT COUNT(*) AS count FROM auth_sessions WHERE expires_at>CURRENT_TIMESTAMP").first(),
      env.DB.prepare("SELECT action,entity_type,entity_id,created_at FROM audit_logs ORDER BY created_at DESC LIMIT 50").all()
    ]);
    return json({section,available:true,metrics:[{label:"Active administrators",value:(admins as any)?.count??0},{label:"Unexpired sessions",value:(sessions as any)?.count??0}],columns:["action","entity_type","entity_id","created_at"],rows:logs.results,note:"Session counts include all unexpired accounts. Revoke access by suspending the relevant account; never share administrator passwords."});
  }
  if (queries[section]) {
    const result = await env.DB.prepare(queries[section]).all();
    return json({section,available:true,metrics:[],columns:result.results.length?Object.keys(result.results[0] as Record<string,unknown>):[],rows:result.results,note:"Live database records. No illustrative records are mixed into this list."});
  }
  if (["marketing","content","support"].includes(section)) return json({section,available:false,metrics:[],columns:[],rows:[],note:"This operational module is not yet backed by a database workflow. It is intentionally shown as not configured rather than populated with pretend records."});
  return json({error:"Unknown admin section"},404);
}


async function adminAction(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!sameOrigin(request)) return json({ error: "Invalid request origin" }, 403);
  const user = await sessionUser(request, env.DB);
  if (!user) return json({ error: "Authentication required" }, 401);
  if (user.platform_role !== "admin") return json({ error: "Administrator access required" }, 403);
  let body: { entity?: string; id?: string; status?: string };
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON body" }, 400); }
  const entity = body.entity ?? "", id = body.id?.trim() ?? "", status = body.status ?? "";
  if (!id || id.length > 128 || !/^[a-zA-Z0-9_-]+$/.test(id)) return json({ error: "Invalid record identifier" }, 400);
  const rules: Record<string, { table: string; field: string; values: string[] }> = {
    orders: { table: "orders", field: "order_status", values: ["placed","confirmed","processing","shipped","delivered","cancelled","returned"] },
    shipments: { table: "shipments", field: "status", values: ["pending","ready","picked_up","in_transit","out_for_delivery","delivered","failed","returned"] },
    vendors: { table: "vendors", field: "status", values: ["pending","approved","rejected","suspended"] },
    catalogue: { table: "products", field: "status", values: ["draft","pending_review","active","rejected","archived"] },
    appointments: { table: "salon_appointment_requests", field: "appointment_status", values: ["requested","confirmed","cancelled","completed"] }
  };
  const rule = rules[entity];
  if (!rule || !rule.values.includes(status)) return json({ error: "Unsupported action or status" }, 400);
  const result = await env.DB.prepare(`UPDATE ${rule.table} SET ${rule.field} = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
    .bind(status, id).run();
  const changed = (result as { meta?: { changes?: number } })?.meta?.changes ?? 0;
  if (!changed) return json({ error: "Record not found or unchanged" }, 404);
  await env.DB.prepare("INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, metadata_json) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(crypto.randomUUID(), user.id, "admin.status_updated", entity, id, JSON.stringify({ field: rule.field, value: status })).run();
  return json({ ok: true, entity, id, status });
}

async function adminApi(request: Request, env: Env): Promise<Response> {
  if (new URL(request.url).pathname === "/api/admin/bootstrap") return bootstrapAdmin(request, env);
  if (new URL(request.url).pathname === "/api/admin/section" && request.method === "GET") return adminSection(request, env);
  if (new URL(request.url).pathname === "/api/admin/action") return adminAction(request, env);
  if (request.method !== "GET" || new URL(request.url).pathname !== "/api/admin/overview") return json({ error: "Not found" }, 404);
  const user = await sessionUser(request, env.DB);
  if (!user) return json({ error: "Authentication required" }, 401);
  if (user.platform_role !== "admin") return json({ error: "Administrator access required" }, 403);
  const [customers, vendors, pendingVendors, products, pendingProducts, orders, pendingOrders, appointments, pendingAppointments, recentOrders, recentVendors] = await Promise.all([
    env.DB.prepare("SELECT COUNT(*) AS count FROM users WHERE platform_role = 'customer' AND status = 'active'").first<{count:number}>(),
    env.DB.prepare("SELECT COUNT(*) AS count FROM vendors WHERE status = 'approved'").first<{count:number}>(),
    env.DB.prepare("SELECT COUNT(*) AS count FROM vendors WHERE status = 'pending'").first<{count:number}>(),
    env.DB.prepare("SELECT COUNT(*) AS count FROM products WHERE status = 'active'").first<{count:number}>(),
    env.DB.prepare("SELECT COUNT(*) AS count FROM products WHERE status = 'pending_review'").first<{count:number}>(),
    env.DB.prepare("SELECT COUNT(*) AS count FROM orders").first<{count:number}>(),
    env.DB.prepare("SELECT COUNT(*) AS count FROM orders WHERE order_status IN ('placed','confirmed','processing')").first<{count:number}>(),
    env.DB.prepare("SELECT COUNT(*) AS count FROM salon_appointment_requests").first<{count:number}>(),
    env.DB.prepare("SELECT COUNT(*) AS count FROM salon_appointment_requests WHERE appointment_status = 'requested'").first<{count:number}>(),
    env.DB.prepare("SELECT order_number, customer_name, total_minor, order_status, payment_status, created_at FROM orders ORDER BY created_at DESC LIMIT 8").all(),
    env.DB.prepare("SELECT display_name, status, created_at FROM vendors ORDER BY created_at DESC LIMIT 6").all()
  ]);
  return json({ counts: { customers: customers?.count ?? 0, vendors: vendors?.count ?? 0, pendingVendors: pendingVendors?.count ?? 0, products: products?.count ?? 0, pendingProducts: pendingProducts?.count ?? 0, orders: orders?.count ?? 0, pendingOrders: pendingOrders?.count ?? 0, appointments: appointments?.count ?? 0, pendingAppointments: pendingAppointments?.count ?? 0 }, recentOrders: recentOrders.results, recentVendors: recentVendors.results });
}

async function commerce(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (request.method === "GET" && url.pathname === "/api/products") {
    const category = url.searchParams.get("category");
    const search = (url.searchParams.get("q") ?? "").trim().slice(0, 80);
    const rows = await env.DB.prepare(`SELECT p.id, p.slug, p.name_en, p.name_ar, p.brand,
      p.description_en, p.description_ar, p.price_minor, p.currency, p.category_id, p.image_url, p.source_url, p.price_checked_at, p.is_demo,
      c.name_en AS category_en, c.name_ar AS category_ar, v.display_name AS vendor_name
      FROM products p JOIN vendors v ON v.id = p.vendor_id
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE p.status = 'active' AND v.status = 'approved'
      AND (? IS NULL OR p.category_id = ?)
      AND (? = '' OR p.name_en LIKE ? OR p.name_ar LIKE ? OR p.brand LIKE ?)
      ORDER BY p.created_at DESC LIMIT 60`)
      .bind(category, category, search, `%${search}%`, `%${search}%`, `%${search}%`).all();
    return json({ products: rows.results });
  }
  if (url.pathname === "/api/cart" && request.method === "GET") {
    const user = await sessionUser(request, env.DB);
    if (!user) return json({ error: "Authentication required" }, 401);
    const rows = await env.DB.prepare(`SELECT ci.product_id, ci.quantity, p.name_en, p.name_ar,
      p.brand, p.price_minor, p.currency, p.slug, v.display_name AS vendor_name
      FROM customer_cart_items ci
      JOIN customer_carts cc ON cc.id = ci.cart_id
      JOIN products p ON p.id = ci.product_id
      JOIN vendors v ON v.id = p.vendor_id
      WHERE cc.customer_id = ? AND p.status = 'active' AND v.status = 'approved'`)
      .bind(user.id).all();
    return json({ items: rows.results });
  }
  if (url.pathname === "/api/cart/items" && request.method === "PUT") {
    if (!sameOrigin(request)) return json({ error: "Invalid request origin" }, 403);
    const user = await sessionUser(request, env.DB);
    if (!user) return json({ error: "Authentication required" }, 401);
    let body: { productId?: string; quantity?: number };
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON body" }, 400); }
    const productId = body.productId?.trim() ?? "";
    const quantity = body.quantity;
    if (!productId || !Number.isInteger(quantity) || (quantity as number) < 0 || (quantity as number) > 99)
      return json({ error: "Provide a productId and quantity from 0 to 99" }, 400);
    const product = await env.DB.prepare(`SELECT p.id FROM products p JOIN vendors v ON v.id = p.vendor_id
      WHERE p.id = ? AND p.status = 'active' AND v.status = 'approved'`).bind(productId).first();
    if (!product) return json({ error: "Product is unavailable" }, 404);
    const cartId = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO customer_carts (id, customer_id) VALUES (?, ?) ON CONFLICT(customer_id) DO NOTHING")
      .bind(cartId, user.id).run();
    const cart = await env.DB.prepare("SELECT id FROM customer_carts WHERE customer_id = ?").bind(user.id).first<{ id: string }>();
    if (!cart) return json({ error: "Could not open cart" }, 500);
    if (quantity === 0) {
      await env.DB.prepare("DELETE FROM customer_cart_items WHERE cart_id = ? AND product_id = ?").bind(cart.id, productId).run();
    } else {
      await env.DB.prepare(`INSERT INTO customer_cart_items (id, cart_id, product_id, quantity)
        VALUES (?, ?, ?, ?) ON CONFLICT(cart_id, product_id) DO UPDATE SET
        quantity = excluded.quantity, updated_at = CURRENT_TIMESTAMP`)
        .bind(crypto.randomUUID(), cart.id, productId, quantity).run();
    }
    return json({ ok: true });
  }
  if (url.pathname === "/api/orders" && request.method === "POST") {
    if (!sameOrigin(request)) return json({ error: "Invalid request origin" }, 403);
    const user = await sessionUser(request, env.DB);
    if (!user) return json({ error: "Authentication required" }, 401);
    let body: { customerName?: string; customerPhone?: string; address?: Record<string, unknown>; paymentMethod?: string };
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON body" }, 400); }
    const customerName = body.customerName?.trim() ?? user.full_name;
    const customerPhone = body.customerPhone?.trim() ?? user.phone ?? "";
    const address = body.address;
    const paymentMethod = body.paymentMethod ?? "cod";
    if (customerName.length < 2 || customerName.length > 100 || !/^\+?[0-9\s()-]{7,20}$/.test(customerPhone))
      return json({ error: "A valid customer name and phone number are required" }, 400);
    if (!address || typeof address !== "object" || Array.isArray(address) ||
      !["street", "city", "governorate"].every((key) => typeof address[key] === "string" && String(address[key]).trim().length > 0))
      return json({ error: "Address must include street, city and governorate" }, 400);
    if (!["cod", "wallet", "instapay"].includes(paymentMethod))
      return json({ error: "Unsupported payment method" }, 400);
    const cart = await env.DB.prepare(`SELECT ci.product_id, ci.quantity, p.vendor_id, p.name_en,
      p.price_minor, p.currency, p.is_demo FROM customer_cart_items ci
      JOIN customer_carts cc ON cc.id = ci.cart_id
      JOIN products p ON p.id = ci.product_id
      JOIN vendors v ON v.id = p.vendor_id
      WHERE cc.customer_id = ? AND p.status = 'active' AND v.status = 'approved'`)
      .bind(user.id).all<{ product_id: string; quantity: number; vendor_id: string; name_en: string; price_minor: number; currency: string; is_demo: number }>();
    if (!cart.results.length) return json({ error: "Your cart is empty or contains unavailable products" }, 400);
    if (cart.results.some((item) => item.is_demo === 1)) return json({ error: "This is a GLAMY catalogue preview. Demo products cannot be purchased." }, 409);
    if (cart.results.length !== (await env.DB.prepare("SELECT COUNT(*) AS count FROM customer_cart_items ci JOIN customer_carts cc ON cc.id = ci.cart_id WHERE cc.customer_id = ?").bind(user.id).first<{count:number}>())?.count)
      return json({ error: "Your cart contains unavailable products. Review it before checkout." }, 409);
    const currency = cart.results[0].currency;
    if (cart.results.some((item) => item.currency !== currency)) return json({ error: "Mixed currencies are not supported in one order" }, 409);
    const subtotal = cart.results.reduce((sum, item) => sum + item.price_minor * item.quantity, 0);
    const orderId = crypto.randomUUID();
    const orderNumber = `GLM-${new Date().toISOString().slice(0,10).replace(/-/g,"")}-${crypto.randomUUID().slice(0,8).toUpperCase()}`;
    const statements = [
      env.DB.prepare(`INSERT INTO orders (id, order_number, customer_id, customer_name, customer_phone,
        address_json, currency, subtotal_minor, total_minor, payment_method, payment_status, order_status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'placed')`)
        .bind(orderId, orderNumber, user.id, customerName, customerPhone, JSON.stringify(address), currency, subtotal, subtotal, paymentMethod),
      ...cart.results.map((item) => env.DB.prepare(`INSERT INTO order_items
        (id, order_id, vendor_id, product_id, product_name_snapshot, unit_price_minor, quantity)
        VALUES (?, ?, ?, ?, ?, ?, ?)`).bind(crypto.randomUUID(), orderId, item.vendor_id, item.product_id, item.name_en, item.price_minor, item.quantity)),
      env.DB.prepare("DELETE FROM customer_cart_items WHERE cart_id = (SELECT id FROM customer_carts WHERE customer_id = ?)").bind(user.id)
    ];
    await env.DB.batch(statements);
    return json({ ok: true, order: { id: orderId, orderNumber, subtotalMinor: subtotal, currency, paymentMethod, status: "placed" } }, 201);
  }
  if (url.pathname === "/api/orders" && request.method === "GET") {
    const user = await sessionUser(request, env.DB);
    if (!user) return json({ error: "Authentication required" }, 401);
    const rows = await env.DB.prepare(`SELECT id, order_number, currency, subtotal_minor, total_minor,
      payment_method, payment_status, order_status, created_at FROM orders
      WHERE customer_id = ? ORDER BY created_at DESC LIMIT 50`).bind(user.id).all();
    return json({ orders: rows.results });
  }
  return json({ error: "Not found" }, 404);
}

const salonDirectory: Record<string, string> = {
  "beauty-and-more": "Beauty & More",
  "bqueen-mohandessin": "BQueen Salon",
  "elle-zamalek": "ELLE Salon",
  "jt-degla-maadi": "JT Beauty Center",
  "four-golden-square": "FOUR Beauty Lounge",
};
const salonServicePrices: Record<string, number> = { blowout: 75_000, manicure: 55_000, facial: 120_000 };
const salonTimes = new Set(["11:00", "13:00", "15:00", "17:00", "19:00"]);
async function salonAppointments(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (request.method === "POST" && !sameOrigin(request)) return json({ error: "Invalid request origin" }, 403);
  const user = await sessionUser(request, env.DB);
  if (!user) return json({ error: "Authentication required" }, 401);
  if (request.method === "GET") {
    const rows = await env.DB.prepare(`SELECT id, reference, salon_slug, salon_name, service_id,
      appointment_date, appointment_time, currency, price_minor, deposit_minor, payment_method,
      deposit_status, appointment_status, created_at
      FROM salon_appointment_requests WHERE customer_id = ?
      ORDER BY appointment_date DESC, appointment_time DESC LIMIT 50`).bind(user.id).all();
    return json({ appointments: rows.results });
  }
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let body: { salonSlug?: string; serviceId?: string; appointmentDate?: string; appointmentTime?: string; paymentMethod?: string };
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON body" }, 400); }
  const salonSlug = body.salonSlug ?? "";
  const serviceId = body.serviceId ?? "";
  const appointmentDate = body.appointmentDate ?? "";
  const appointmentTime = body.appointmentTime ?? "";
  const paymentMethod = body.paymentMethod ?? "";
  const price = salonServicePrices[serviceId];
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(appointmentDate) ? new Date(`${appointmentDate}T00:00:00Z`) : null;
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  const lastBookableDay = new Date(today); lastBookableDay.setUTCDate(lastBookableDay.getUTCDate() + 60);
  if (!salonDirectory[salonSlug] || !price || !parsedDate || Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== appointmentDate || parsedDate < today || parsedDate > lastBookableDay ||
      !salonTimes.has(appointmentTime) || !["wallet", "instapay"].includes(paymentMethod))
    return json({ error: "Choose an available salon, service, date, time and wallet or InstaPay payment method" }, 400);
  const id = crypto.randomUUID();
  const dateToken = appointmentDate.replace(/-/g, "");
  const reference = `GLS-${dateToken}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  const deposit = Math.ceil(price * 0.2);
  try {
    await env.DB.prepare(`INSERT INTO salon_appointment_requests
      (id, reference, customer_id, salon_slug, salon_name, service_id, appointment_date, appointment_time,
       price_minor, deposit_minor, payment_method)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(id, reference, user.id, salonSlug, salonDirectory[salonSlug], serviceId, appointmentDate,
        appointmentTime, price, deposit, paymentMethod).run();
  } catch {
    return json({ error: "That time was just requested. Please choose another appointment time." }, 409);
  }
  return json({ appointment: { id, reference, salonSlug, salonName: salonDirectory[salonSlug], serviceId,
    appointmentDate, appointmentTime, currency: "EGP", priceMinor: price, depositMinor: deposit,
    paymentMethod, depositStatus: "pending", status: "requested" } }, 201);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (path === "/api/health") {
      try {
        await env.DB.prepare("SELECT 1 AS ready").first();
        return json({ ok: true, service: "glamy-api", environment: "cloudflare-workers", database: "ready", timestamp: new Date().toISOString() });
      } catch {
        return json({ ok: false, service: "glamy-api", environment: "cloudflare-workers", database: "unavailable", timestamp: new Date().toISOString() }, 503);
      }
    }
    if (path.startsWith("/api/auth/")) return auth(request, env);
    if (path.startsWith("/api/admin/")) return adminApi(request, env);
    if (path === "/api/salon-appointments") return salonAppointments(request, env);
    if (path === "/api/products" || path === "/api/cart" || path === "/api/cart/items" || path === "/api/orders") return commerce(request, env);
    if (path.startsWith("/api/")) return json({ error: "Not found" }, 404);
    return env.ASSETS.fetch(request);
  },
};
