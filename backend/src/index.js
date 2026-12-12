// 잇다 API 입구. 주소에 따라 알맞은 처리로 보내고, 허용된 프론트 주소에만 응답해요(CORS).
import { createOrder } from "./routes/orders.js";
import { confirmPayment } from "./routes/payments.js";
import { fail } from "./lib.js";

const routes = {
  "POST /api/orders": createOrder,
  "POST /api/payments/confirm": confirmPayment,
  "GET /api/health": async () => new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } }),
};

function cors(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const ok = allowed.includes(origin) || /^https:\/\/[a-z0-9-]+\.itda\.pages\.dev$/.test(origin); // Cloudflare 미리보기 주소
  return ok ? {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  } : { Vary: "Origin" };
}

export default {
  async fetch(request, env) {
    const headers = cors(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    const { pathname } = new URL(request.url);
    const handler = routes[`${request.method} ${pathname.replace(/\/$/, "")}`];
    const res = handler ? await handler({ request, env }) : fail("없는 주소예요.", 404);
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(headers)) out.headers.set(k, v);
    return out;
  },
};
