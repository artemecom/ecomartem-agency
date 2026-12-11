/**
 * Public entrance to the ecom-engine server (shared-brain, 127.0.0.1:8020).
 * 09.12.2026: Tailscale Funnel :10000 died with the server rebuild, so forms and the
 * landing counter go through a Cloudflare tunnel run by ecom-tunnel.service on the server.
 * If the server restarts the tunnel, its address changes: the server alerts HQ, update it here
 * (or set ENGINE_URL in Vercel) and redeploy.
 */
export const ENGINE = (process.env.ENGINE_URL || "https://pursue-trace-insert-phd.trycloudflare.com").replace(/\/+$/, "");
