
/**
 * Same-origin proxy for lead submissions -> ecom-engine webhook.
 * Browsers post to /api/lead (port 443, never blocked by mobile carriers);
 * the nonstandard :10000 hop happens server-side where it always works.
 */
import { ENGINE as ENGINE_BASE } from "@/lib/engine";

export const runtime = "nodejs";

// 09.12.2026: Funnel :10000 was dead since the server rebuild (502 "upstream"), now via the tunnel.
const ENGINE = `${ENGINE_BASE}/lead`;

export async function POST(req: Request) {
  try {
    const body = await req.text();
    const r = await fetch(ENGINE, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Forwarded-For": (req.headers.get("x-forwarded-for") || "").split(",")[0].trim(),
      },
      body,
      signal: AbortSignal.timeout(12000),
    });
    return new Response(await r.text(), {
      status: r.status,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response(JSON.stringify({ ok: false, err: "upstream" }), {
      status: 502,
      headers: { "Content-Type": "application/json" },
    });
  }
}
