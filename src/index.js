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

    // 💡 IMPORTANT: Do not forward browser headers to Google! 
    // Forwarding Host, Origin, or Referer can trigger Google's security/blocked pages.
    const newHeaders = new Headers();
    newHeaders.set("Content-Type", "application/json");

    const init = {
      method: request.method,
      headers: newHeaders,
      redirect: "follow"
    };

    if (request.method !== "GET" && request.method !== "HEAD") {
      init.body = await request.text();
    }

    try {
      const resp = await fetch(targetUrl, init);
      const text = await resp.text();
      const contentType = resp.headers.get("Content-Type") || "";

      // If we got HTML, Google is likely showing a "Script error" or "Login" page
      if (contentType.includes("text/html") || text.trim().startsWith("<!DOCTYPE")) {
        return new Response(JSON.stringify({
          ok: false,
          error: "Google returned HTML instead of JSON.",
          details: text.substring(0, 500) // Give the user the start of the error
        }), {
          status: 500,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Content-Type": "application/json"
          }
        });
      }

      return new Response(text, {
        status: resp.status,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Content-Type": "application/json"
        },
      });
    } catch (err) {
      return new Response(JSON.stringify({ ok: false, error: "Proxy Fetch Error: " + err.message }), {
        status: 500,
        headers: { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json" }
      });
    }
  },
};