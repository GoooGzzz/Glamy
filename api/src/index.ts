export interface Env {
  DB: D1Database;
  MEDIA?: R2Bucket;
  ENVIRONMENT?: string;
}

const json = (data: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") ?? "";
    const allowed = (env as Env & { ALLOWED_ORIGINS?: string }).ALLOWED_ORIGINS?.split(",").map(v => v.trim()) ?? [];
    const corsOrigin = allowed.includes(origin) ? origin : "";
    const cors = { "access-control-allow-origin": corsOrigin, "access-control-allow-methods": "GET,POST,OPTIONS", "access-control-allow-headers": "content-type,authorization,idempotency-key", "vary": "Origin" };

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (url.pathname === "/api/health") return json({ status: "ok", service: "glamy-api", environment: env.ENVIRONMENT ?? "unknown" }, 200, cors);
    if (url.pathname === "/api/v1/catalogue" && request.method === "GET") {
      try {
        const rows = await env.DB.prepare(
          "SELECT p.id, p.slug, p.name_en, p.name_ar, p.description_en, p.price_minor, p.currency, p.status, v.display_name AS vendor_name FROM products p JOIN vendors v ON v.id = p.vendor_id WHERE p.status = 'approved' AND v.status = 'approved' ORDER BY p.created_at DESC LIMIT 50"
        ).all();
        return json({ data: rows.results ?? [] }, 200, cors);
      } catch {
        return json({ error: { code: "CATALOGUE_UNAVAILABLE", message: "Catalogue is not initialized yet." } }, 503, cors);
      }
    }
    return json({ error: { code: "NOT_FOUND", message: "Endpoint not found." } }, 404, cors);
  }
};