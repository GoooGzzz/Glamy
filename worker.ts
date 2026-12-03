interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<unknown>;
}
interface D1Database { prepare(query: string): D1PreparedStatement; }
interface Env { ASSETS: { fetch(request: Request): Promise<Response> }; DB: D1Database; }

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
    let body: { email?: string; password?: string };
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON body" }, 400); }
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";
    if (password.length > 128) return json({ error: "Email or password is incorrect" }, 401);
    const user = await env.DB.prepare("SELECT id, password_hash, status FROM users WHERE email = ?").bind(email)
      .first<{ id: string; password_hash: string | null; status: string }>();
    const valid = !!user?.password_hash && user.status === "active" && await verifyPassword(password, user.password_hash);
    if (!valid) return json({ error: "Email or password is incorrect" }, 401);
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
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (path === "/api/health") return json({ ok: true, service: "glamy-api", environment: "cloudflare-workers", timestamp: new Date().toISOString() });
    if (path.startsWith("/api/auth/")) return auth(request, env);
    if (path.startsWith("/api/")) return json({ error: "Not found" }, 404);
    return env.ASSETS.fetch(request);
  },
};
