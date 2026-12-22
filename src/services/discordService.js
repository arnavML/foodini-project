// discordService.js
// -----------------------------------------------------------------------------
// Asks OUR server to post today's finished game to our Discord channel
// (functions/api/discord.js, which knows the channel's secret address).
// We only send the day and a proof of who we are: the server reads the score
// from the leaderboard itself, so nobody can post a made-up one.
// Resolves to { posted: true }, or { posted: false } if no channel is connected.
// -----------------------------------------------------------------------------
import { auth } from "./firebaseService.js";

export function postToDiscord(dateKey) {
  if (!auth.currentUser) return Promise.reject(new Error("Not logged in"));
  function sendACB(token) {
    return fetch("/api/discord", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer " + token },
      body: JSON.stringify({ dateKey }),
    });
  }
  function responseACB(response) {
    if (!response.ok) throw new Error("Posting to Discord failed (" + response.status + ")");
    return response.json();
  }
  return auth.currentUser.getIdToken().then(sendACB).then(responseACB);
}
