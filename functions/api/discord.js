// functions/api/discord.js
// -----------------------------------------------------------------------------
// POSTS A FINISHED DAILY GAME TO OUR DISCORD CHANNEL (a Cloudflare "Pages Function").
//
//   POST /api/discord   header  Authorization: Bearer <Firebase login token>
//                       body    { "dateKey": "2026-12-22" }
//   GET  /api/discord   is a channel connected? -> { "connected": true }
//
// Discord gives a channel a secret address, a "webhook": whoever knows it can
// write in the channel. So it stays on the server, in the Cloudflare secret
// DISCORD_WEBHOOK_URL, and the browser only talks to this function.
//
// The browser does NOT send the text or the score, because then anyone could
// make up a message. It only says "I finished this day's dish" and proves who
// it is. We read the score ourselves from the leaderboard in Firestore, with
// the player's own login token: Firestore checks that the token is real, and
// firestore.rules already checked the score.
// -----------------------------------------------------------------------------
import { firebaseConfig } from "../../src/config/firebaseConfig.js";
import { formatMoney, plural } from "../../src/model/gameLogicModel.js";

const SITE_URL = "https://foodini-8vd.pages.dev";
const FIRESTORE_URL = "https://firestore.googleapis.com/v1/projects/" + firebaseConfig.projectId + "/databases/(default)/documents/";
const WEBHOOK_PATTERN = /^https:\/\/(canary\.|ptb\.)?discord(app)?\.com\/api\/(v\d+\/)?webhooks\/\d+\/[\w-]+$/;
const GREEN = 0x2fa65a; // the stripe next to the message: solved
const RED = 0xe8432e; // not solved
// A score is posted right after it was saved. An older one was already posted.
const MAX_AGE_MS = 10 * 60 * 1000;

function json(status, data) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

// The channel's address, or null if it is missing or isn't a Discord webhook.
function webhookUrl(env) {
  const url = (env.DISCORD_WEBHOOK_URL || "").trim();
  return WEBHOOK_PATTERN.test(url) ? url : null;
}

// The player's uid is written inside the login token (its middle part). We
// only READ it here; Firestore checks the token's signature when we use it.
function uidFromToken(token) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const uid = JSON.parse(atob(payload)).user_id;
    return /^[\w-]+$/.test(uid) ? uid : null;
  } catch {
    return null;
  }
}

// First name only, and no character that means something in Discord (*bold*, links...).
function safeName(name) {
  const first = (name || "").trim().split(/\s+/)[0].slice(0, 30);
  return first.replace(/([^\p{L}\p{N}])/gu, "\\$1") || "Someone";
}

// Exported for the tests. entry = { name, score, won, flips }
export function makeMessage(entry) {
  const cards = plural(entry.flips, "card") + " flipped";
  return {
    embeds: [
      {
        title: entry.won ? safeName(entry.name) + " solved today's dish!" : safeName(entry.name) + " didn't get today's dish",
        description: (entry.won ? "**" + formatMoney(entry.score) + "** left · " : "") + cards + "\n[Can you do better?](" + SITE_URL + ")",
        color: entry.won ? GREEN : RED,
      },
    ],
    allowed_mentions: { parse: [] }, // a player called "@everyone" must not ping anybody
  };
}

export function onRequestGet(context) {
  return json(200, { connected: Boolean(webhookUrl(context.env)) });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const webhook = webhookUrl(env);
  if (!webhook) return json(200, { posted: false }); // no channel connected: nothing to do

  const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
  const uid = uidFromToken(token);
  if (!uid) return json(401, { message: "Log in first." });

  const body = await request.json().catch(function noBodyCB() {
    return null;
  });
  const dateKey = body && body.dateKey;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return json(400, { message: "Which day?" });

  // 1. The score, from the leaderboard.
  const scoreResponse = await fetch(FIRESTORE_URL + "leaderboards/" + dateKey + "/scores/" + uid, {
    headers: { authorization: "Bearer " + token },
  });
  if (!scoreResponse.ok) return json(scoreResponse.status === 404 ? 404 : 403, { message: "No score found for this player and day." });
  const saved = await scoreResponse.json();
  if (Date.now() - Date.parse(saved.createTime) > MAX_AGE_MS) return json(409, { message: "This score is too old to post." });

  // 2. Never the same score twice (Cloudflare's cache remembers it long enough).
  const postedKey = new Request(new URL("/api/discord/posted/" + dateKey + "/" + uid, request.url));
  if (await caches.default.match(postedKey)) return json(409, { message: "This score was already posted." });
  await caches.default.put(postedKey, new Response("yes", { headers: { "cache-control": "public, max-age=" + MAX_AGE_MS / 1000 } }));

  // 3. The message. (Firestore's REST answers look like { score: { integerValue: "6200" } })
  const fields = saved.fields;
  const message = makeMessage({
    name: fields.name.stringValue,
    score: Number(fields.score.integerValue),
    won: fields.won.booleanValue,
    flips: Number(fields.flips.integerValue),
  });
  const discordResponse = await fetch(webhook + "?wait=true", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(message),
  });
  if (!discordResponse.ok) {
    await caches.default.delete(postedKey); // it didn't arrive, so it may be tried again
    return json(502, { message: "Discord answered " + discordResponse.status + "." });
  }
  return json(200, { posted: true });
}
