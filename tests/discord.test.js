// tests/discord.test.js
// -----------------------------------------------------------------------------
// Checks the Discord function (functions/api/discord.js) WITHOUT the internet:
// fetch() is replaced by a fake Firestore and a fake Discord.
// -----------------------------------------------------------------------------
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { onRequestGet, onRequestPost, makeMessage } from "../functions/api/discord.js";

const WEBHOOK = "https://discord.com/api/webhooks/123/abc-DEF_4";
const TOKEN = "x." + Buffer.from(JSON.stringify({ user_id: "uid1" })).toString("base64url") + ".y";
let posted, firestoreCalls, savedScore, discordStatus, stored;

beforeEach(() => {
  posted = [];
  firestoreCalls = [];
  discordStatus = 200;
  savedScore = {
    createTime: new Date().toISOString(),
    fields: { name: { stringValue: "Ada Lovelace" }, score: { integerValue: "6250" }, won: { booleanValue: true }, flips: { integerValue: "5" } },
  };
  stored = new Map();
  globalThis.caches = {
    default: {
      match: async (req) => stored.get(req.url)?.clone(),
      put: async (req, res) => void stored.set(req.url, res),
      delete: async (req) => stored.delete(req.url),
    },
  };
  globalThis.fetch = async (url, options) => {
    if (url.startsWith("https://firestore.googleapis.com/")) {
      firestoreCalls.push({ url, authorization: options.headers.authorization });
      return savedScore ? Response.json(savedScore) : new Response("{}", { status: 404 });
    }
    posted.push({ url, message: JSON.parse(options.body) });
    return new Response("{}", { status: discordStatus });
  };
});

function post(options = {}) {
  const { env = { DISCORD_WEBHOOK_URL: WEBHOOK }, token = TOKEN, body = { dateKey: "2026-12-22" } } = options;
  const request = new Request("https://foodini.pages.dev/api/discord", {
    method: "POST",
    headers: token ? { authorization: "Bearer " + token } : {},
    body: JSON.stringify(body),
  });
  return onRequestPost({ request, env });
}

test("posts the score from the leaderboard, read with the player's own login", async () => {
  const response = await post({ body: { dateKey: "2026-12-22", score: 999999, name: "Cheater" } });
  assert.deepEqual(await response.json(), { posted: true });
  assert.ok(firestoreCalls[0].url.endsWith("/leaderboards/2026-12-22/scores/uid1"));
  assert.equal(firestoreCalls[0].authorization, "Bearer " + TOKEN);
  assert.equal(posted[0].url, WEBHOOK + "?wait=true");
  const embed = posted[0].message.embeds[0];
  assert.equal(embed.title, "Ada solved today's dish!");
  assert.match(embed.description, /\$62\.50\*\* left · 5 cards flipped/);
});

test("the same score is posted only once, and an old one not at all", async () => {
  await post();
  assert.equal((await post()).status, 409);
  assert.equal(posted.length, 1);
  stored.clear();
  savedScore.createTime = new Date(Date.now() - 11 * 60 * 1000).toISOString();
  assert.equal((await post()).status, 409);
  assert.equal(posted.length, 1);
});

test("refuses requests without a login, a day or a saved score", async () => {
  assert.equal((await post({ token: "" })).status, 401);
  assert.equal((await post({ token: "nonsense" })).status, 401);
  assert.equal((await post({ body: { dateKey: "../../users" } })).status, 400);
  savedScore = null;
  assert.equal((await post()).status, 404);
  assert.equal(posted.length, 0);
});

test("does nothing when no channel is connected", async () => {
  for (const url of [undefined, "https://example.com/api/webhooks/1/a"]) {
    const env = { DISCORD_WEBHOOK_URL: url };
    assert.deepEqual(await (await post({ env })).json(), { posted: false });
    assert.deepEqual(await onRequestGet({ env }).json(), { connected: false });
  }
  assert.deepEqual(await onRequestGet({ env: { DISCORD_WEBHOOK_URL: WEBHOOK + "\n" } }).json(), { connected: true });
  assert.equal(firestoreCalls.length + posted.length, 0);
});

test("if Discord fails, it says so and can be tried again", async () => {
  discordStatus = 429;
  assert.equal((await post()).status, 502);
  discordStatus = 200;
  assert.equal((await post()).status, 200);
});

test("a name can't ping people or add formatting", () => {
  const lost = makeMessage({ name: "@everyone", score: 0, won: false, flips: 1 });
  assert.equal(lost.embeds[0].title, "\\@everyone didn't get today's dish");
  assert.equal(lost.embeds[0].description.split("\n")[0], "1 card flipped");
  assert.deepEqual(lost.allowed_mentions, { parse: [] });
  assert.equal(makeMessage({ name: "[x](http://a.b)", score: 0, won: true, flips: 0 }).embeds[0].title.includes("[x]("), false);
  assert.match(makeMessage({ name: "Åsa", score: 0, won: true, flips: 0 }).embeds[0].title, /^Åsa solved/);
});
