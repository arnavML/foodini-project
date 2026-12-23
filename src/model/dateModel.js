// dateModel.js
// Main contributor: Arnav
// -----------------------------------------------------------------------------
// Small helpers for "which day is it?". The daily dish, streaks and the daily
// leaderboard are all keyed by a date string like "2026-11-25".
// We use the player's LOCAL date (everyone in our group is in Sweden).
// -----------------------------------------------------------------------------

// Date -> "YYYY-MM-DD"
export function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

// Today's date key.
export function todayKey() {
  return toDateKey(new Date());
}

// "2026-11-25" -> "2026-11-24"
export function previousDateKey(dateKey) {
  const [y, m, d] = dateKey.split("-").map(Number);
  return toDateKey(new Date(y, m - 1, d - 1));
}

// Turns a text (e.g. a date key) into a stable number. The same text always
// gives the same number, so every player gets the same daily dish and the
// same card order. (This is the well known "djb2" string hash.)
export function hashString(text) {
  let hash = 5381;
  for (let i = 0; i < text.length; i++) {
    hash = (hash * 33 + text.charCodeAt(i)) % 2147483647;
  }
  return hash;
}

// Milliseconds from `date` until the next local midnight, when a new day
// (new dish, new daily bonus) starts.
export function msUntilTomorrow(date) {
  const midnight = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  return midnight.getTime() - date.getTime();
}
