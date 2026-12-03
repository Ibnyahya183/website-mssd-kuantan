// MSSD Kuantan Archery Portal - Cloudflare Worker + Static Assets
// Route /api/ianseo server-side; all other requests are served from public/.
const IANSEO_BASE = "https://www.ianseo.net/TourList.php";
const FRESH_SECONDS = 15 * 60;
const STALE_SECONDS = 24 * 60 * 60;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api/ianseo") return handleIanseo(request, ctx, url);
    if (env?.ASSETS?.fetch) return env.ASSETS.fetch(request);
    return new Response("Static assets binding ASSETS is not configured", {
      status: 500,
      headers: { "content-type": "text/plain; charset=utf-8" }
    });
  }
};

async function handleIanseo(request, ctx, url) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  const nowYear = Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kuala_Lumpur', year: 'numeric' }).format(new Date()));
  const year = Number.parseInt(url.searchParams.get("year") || String(nowYear), 10);
  if (!Number.isInteger(year) || year < nowYear - 1 || year > nowYear + 1) {
    return json({ ok: false, error: "Invalid year", year }, 400);
  }

  const cache = caches.default;
  const freshKey = new Request(new URL(`/__mssd_ianseo_fresh_v3?year=${year}`, url.origin), { method: "GET" });
  const staleKey = new Request(new URL(`/__mssd_ianseo_stale_v3?year=${year}`, url.origin), { method: "GET" });
  try {
    const fresh = await cache.match(freshKey);
    if (fresh) return withCacheHeader(fresh, request.method, "HIT");
  } catch (_) {}

  const upstreamUrl = `${IANSEO_BASE}?Year=${year}&comptime=&countryid=MAS&timeType=local`;
  try {
    // Limit the upstream wait so the homepage cannot hang indefinitely.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    let upstream, body;
    try {
      upstream = await fetch(upstreamUrl, {
        method: "GET",
        redirect: "follow",
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; MSSD-Kuantan-Archery-Portal/1.1; public tournament list)",
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "ms-MY,ms;q=0.9,en;q=0.8",
          "Referer": "https://www.ianseo.net/TourList.php?countryid=MAS&timeType=local"
        }
      });
      if (!upstream.ok) throw new Error(`IANSEO HTTP ${upstream.status}`);
      body = await upstream.text();
    } finally {
      clearTimeout(timer);
    }
    const validPage = body.length > 300 && /<html|<table|<tbody/i.test(body) && /ianseo|tournament|kejuaraan/i.test(body);
    if (!validPage) throw new Error("IANSEO returned an unexpected page (possibly blocked or changed)");

    const response = new Response(body, {
      status: 200,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": `public, max-age=${FRESH_SECONDS}`,
        "x-mssd-ianseo-source": "ianseo.net",
        "x-mssd-ianseo-cache": "MISS"
      }
    });
    // Keep a short fresh cache and a separate 24-hour stale fallback.
    try {
      const freshCopy = new Response(body, { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": `public, max-age=${FRESH_SECONDS}` } });
      const staleCopy = new Response(body, { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": `public, max-age=${STALE_SECONDS}` } });
      ctx.waitUntil(Promise.all([cache.put(freshKey, freshCopy), cache.put(staleKey, staleCopy)]));
    } catch (_) {}
    return request.method === "HEAD" ? new Response(null, { status: 200, headers: response.headers }) : response;
  } catch (error) {
    try {
      const stale = await cache.match(staleKey);
      if (stale) return withCacheHeader(stale, request.method, "STALE");
    } catch (_) {}
    return json({ ok: false, source: "ianseo.net", year, error: String(error?.message || error) }, 502, {
      "cache-control": "no-store",
      "x-mssd-ianseo-source": "ianseo.net"
    });
  }
}

function withCacheHeader(response, method, state) {
  const headers = new Headers(response.headers);
  headers.set("x-mssd-ianseo-cache", state);
  headers.set("x-mssd-ianseo-source", "ianseo.net");
  return new Response(method === "HEAD" ? null : response.body, { status: response.status, headers });
}

function json(value, status = 200, extra = {}) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...extra }
  });
}
