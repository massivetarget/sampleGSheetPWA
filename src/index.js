const TARGET = "https://script.google.com/macros/s/AKfycbww-Iy6RGU_t3OUIe0Ub5k0aK3BI26dCVr01EKuLkURkFG70n9B753WYPIeYtOULzuwgQ/exec";
const SECRET = "e709039ecbcbf6c8a15c5bdb5507351f"; // same as Apps Script

export default {
  async fetch(request, env, ctx) {
    // Handle preflight
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, X-Api-Token",
        },
      });
    }

    // 🔒 Require token for POST requests
    if (request.method === "POST") {
      const body = await request.clone().json().catch(() => ({}));
      const token = body.token || request.headers.get("X-Api-Token");
      if (token !== SECRET) {
        return new Response(JSON.stringify({ ok: false, error: "Unauthorized" }), {
          status: 403,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Content-Type": "application/json",
          },
        });
      }
    }

    // Forward to Apps Script
    const url = new URL(request.url);
    const targetUrl = TARGET + (url.search || "");
    const init = {
      method: request.method,
      headers: request.headers,
      body:
        request.method !== "GET" && request.method !== "HEAD"
          ? await request.text()
          : undefined,
    };

    const resp = await fetch(targetUrl, init);
    const text = await resp.text();

    // Return with CORS headers
    return new Response(text, {
      status: resp.status,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, X-Api-Token",
        "Content-Type": "application/json",
      },
    });
  },
};
