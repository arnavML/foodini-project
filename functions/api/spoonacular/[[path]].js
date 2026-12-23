// functions/api/spoonacular/[[path]].js
// Main contributor: Jima Khadrou
// -----------------------------------------------------------------------------
// OUR OWN API PROXY, running on Cloudflare (a "Pages Function").
//
// The browser calls   /api/spoonacular/recipes/complexSearch?...
// and this function calls https://api.spoonacular.com/recipes/complexSearch?...
// with our secret key added on the SERVER side.
//
// Why?
//   1. The Spoonacular key stays secret: it is a Cloudflare environment
//      variable (SPOONACULAR_KEY), never part of the JavaScript users download.
//   2. No CORS problem: the browser only talks to our own domain.
//   3. Caching: the same request gives the same answer all day, so Cloudflare's
//      cache answers it for free the second time. That protects our small quota
//      (50 points/day for each key on the free plan).
//
// "[[path]]" in the file name means "match any number of path parts", so
// params.path is e.g. ["recipes", "716429", "priceBreakdownWidget.json"].
// -----------------------------------------------------------------------------

// Only these Spoonacular endpoints may be used through our proxy, so nobody
// can use our key for anything else.
const ALLOWED_PATHS = [
  /^recipes\/complexSearch$/,
  /^recipes\/\d+\/information$/,
  /^recipes\/\d+\/priceBreakdownWidget\.json$/,
];

// How long an answer stays in the cache.
const ONE_DAY_SECONDS = 60 * 60 * 24;

// An error answer: a status code and a message, as JSON.
function jsonError(status, message) {
  return new Response(JSON.stringify({ message }), {
    status,
    headers: { "content-type": "application/json" },
  });
}

// We may have several free keys (50 points/day each): SPOONACULAR_KEY,
// SPOONACULAR_KEY_2, SPOONACULAR_KEY_3, ... (Cloudflare secrets). Missing ones
// are skipped.
function apiKeys(env) {
  const names = ["SPOONACULAR_KEY", "SPOONACULAR_KEY_2", "SPOONACULAR_KEY_3", "SPOONACULAR_KEY_4"];
  return names
    .map(function valueCB(name) {
      return env[name];
    })
    .filter(Boolean);
}

// Cloudflare calls this for every GET request to /api/spoonacular/...
// It checks the path, looks in the cache, asks Spoonacular if needed, and saves
// a good answer in the cache.
export async function onRequestGet(context) {
  const { request, env, params } = context;
  const path = [].concat(params.path || []).join("/");

  if (
    !ALLOWED_PATHS.some(function matchesCB(pattern) {
      return pattern.test(path);
    })
  ) {
    return jsonError(404, "This Spoonacular endpoint is not available through Foodini.");
  }
  const keys = apiKeys(env);
  if (keys.length === 0) {
    return jsonError(500, "The server has no SPOONACULAR_KEY. Add it in Cloudflare Pages settings.");
  }

  const incoming = new URL(request.url);
  const target = "https://api.spoonacular.com/" + path + incoming.search;

  // A random search must give a new answer every time, so it is never cached.
  // (The app doesn't ask for one now: free play picks from our own database.)
  const cacheable = incoming.searchParams.get("sort") !== "random";
  const cache = caches.default;
  const cacheKey = new Request(incoming.toString(), { method: "GET" });

  if (cacheable) {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
  }

  // Try the keys in order. 402 means "this key's daily points are used up",
  // so then we move on to the next key.
  let upstream = null;
  for (const key of keys) {
    upstream = await fetch(target, { headers: { "x-api-key": key } });
    if (upstream.status !== 402) break;
  }
  const body = await upstream.text();
  const response = new Response(body, {
    status: upstream.status,
    headers: {
      "content-type": upstream.headers.get("content-type") || "application/json",
      "cache-control": cacheable && upstream.status === 200 ? "public, max-age=" + ONE_DAY_SECONDS : "no-store",
    },
  });

  // waitUntil: the player gets the answer now, and Cloudflare saves it afterwards.
  // (An answer can be read only once, so the cache gets a clone.)
  if (cacheable && upstream.status === 200) {
    context.waitUntil(cache.put(cacheKey, response.clone()));
  }
  return response;
}
