import { ENGINE } from "@/lib/engine";

export const runtime = "nodejs";

/**
 * Landing counter (09.12.2026): /t.js on /gid and /magazin posts batches of events here,
 * this route forwards them server-side to ecom-engine (table landing_events).
 */
export async function POST(req: Request) {
  const body = await req.text();
  if (!body || body.length > 30000) return new Response(null, { status: 204 });
  try {
    await fetch(`${ENGINE}/t`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-T-Key": "eca-land-2026",
        "X-Country": req.headers.get("x-vercel-ip-country") || "",
        "X-Client-Ip": (req.headers.get("x-forwarded-for") || "").split(",")[0].trim(),
      },
      body,
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // never break the page because of the counter
  }
  return new Response(null, { status: 204 });
}
