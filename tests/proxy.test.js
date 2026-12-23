// tests/proxy.test.js
// Main contributor: Jima Khadrou
// -----------------------------------------------------------------------------
// Checks our Cloudflare Pages Function (the Spoonacular proxy) WITHOUT the
// internet: we replace fetch() and Cloudflare's cache with small fakes.
// -----------------------------------------------------------------------------
import { test } from "node:test";
import assert from "node:assert/strict";
import { onRequestGet } from "../functions/api/spoonacular/[[path]].js";

// Fake Cloudflare cache (a Map) and fake Spoonacular (records every call).
const stored = new Map();
globalThis.caches = {
  default: {
    match: async (req) => stored.get(req.url)?.clone(),
    put: async (req, res) => void stored.set(req.url, res),
  },
};
const calls = [];
const usedUpKeys = new Set();
globalThis.fetch = async (url, options) => {
  calls.push({ url, key: options.headers["x-api-key"] });
  if (usedUpKeys.has(options.headers["x-api-key"])) {
    return new Response(JSON.stringify({ code: 402 }), { status: 402 });
  }
  return new Response(JSON.stringify({ results: [{ id: 1 }] }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
};

function call(path, search, env = { SPOONACULAR_KEY: "secret" }) {
  const waits = [];
  const context = {
    request: new Request("https://foodini.pages.dev/api/spoonacular/" + path + search),
    env,
    params: { path: path.split("/") },
    waitUntil: (p) => waits.push(p),
  };
  return onRequestGet(context).then(async (res) => {
    await Promise.all(waits);
    return res;
  });
}

test("forwards an allowed request with the secret key added", async () => {
  calls.length = 0;
  const res = await call("recipes/complexSearch", "?sort=random&number=1");
  assert.equal(res.status, 200);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.spoonacular.com/recipes/complexSearch?sort=random&number=1");
  assert.equal(calls[0].key, "secret");
});

test("blocks endpoints that are not on the allow list", async () => {
  const res = await call("food/jokes/random", "");
  assert.equal(res.status, 404);
});

test("explains a missing key instead of calling Spoonacular", async () => {
  calls.length = 0;
  const res = await call("recipes/complexSearch", "?sort=popularity", {});
  assert.equal(res.status, 500);
  assert.equal(calls.length, 0);
});

test("caches the same daily request, but never random ones", async () => {
  calls.length = 0;
  await call("recipes/123/priceBreakdownWidget.json", "");
  await call("recipes/123/priceBreakdownWidget.json", "");
  assert.equal(calls.length, 1); // second answer came from the cache
  await call("recipes/complexSearch", "?sort=random");
  await call("recipes/complexSearch", "?sort=random");
  assert.equal(calls.length, 3); // random searches always go to Spoonacular
});

test("allows recipe information by id, but not other recipe endpoints", async () => {
  calls.length = 0;
  const ok = await call("recipes/456/information", "");
  assert.equal(ok.status, 200);
  assert.equal(calls[0].url, "https://api.spoonacular.com/recipes/456/information");
  const blocked = await call("recipes/456/nutritionWidget.json", "");
  assert.equal(blocked.status, 404);
});

test("moves on to the next key when one key's daily points are used up", async () => {
  calls.length = 0;
  usedUpKeys.add("first");
  const env = { SPOONACULAR_KEY: "first", SPOONACULAR_KEY_2: "second", SPOONACULAR_KEY_3: "third" };
  const res = await call("recipes/complexSearch", "?sort=random&number=2", env);
  assert.equal(res.status, 200);
  assert.deepEqual(
    calls.map((c) => c.key),
    ["first", "second"],
  );
  usedUpKeys.add("second");
  usedUpKeys.add("third");
  const allUsed = await call("recipes/complexSearch", "?sort=random&number=3", env);
  assert.equal(allUsed.status, 402); // every key is used up: the app shows "quota used up"
  usedUpKeys.clear();
});
