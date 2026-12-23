// statsLogicModel.js
// Main contributor: Radoa Ahmed
// -----------------------------------------------------------------------------
// Everything that is calculated from the HISTORY of finished games: the streak,
// the numbers and the charts on the Stats page. Pure functions.
// -----------------------------------------------------------------------------
import { previousDateKey } from "./dateModel.js";
import { historyAnswer } from "./dishNameModel.js";
import { formatDay } from "./formatModel.js";
import { isWonCB } from "./gameLogicModel.js";

// ---------------------------------------------------------------------------
// 1. Statistics from the history list
// ---------------------------------------------------------------------------
// A history entry looks like:
//   { dateKey, mode: "daily" | "free", dishId, title, image, score, won, flips, guesses }

// How many days in a row the player solved the daily dish.
//   - today won            -> count today and the days before it
//   - today not played yet -> count from yesterday (the streak isn't lost yet)
//   - today LOST           -> 0, the streak is broken
export function computeStreak(history, today) {
  const wonDays = {};
  let lostToday = false;
  function rememberDayCB(entry) {
    if (entry.mode !== "daily") return;
    if (entry.won) wonDays[entry.dateKey] = true;
    else if (entry.dateKey === today) lostToday = true;
  }
  history.forEach(rememberDayCB);
  if (lostToday) return 0;

  let day = wonDays[today] ? today : previousDateKey(today);
  let streak = 0;
  while (wonDays[day]) {
    streak++;
    day = previousDateKey(day);
  }
  return streak;
}

// averageScore counts EVERY game: a lost game (or giving up) scores $0, so it
// pulls the average down. That matches what "score" means everywhere else.
export function computeStats(history) {
  function sumScoreCB(sum, entry) {
    return sum + entry.score;
  }
  function scoreCB(entry) {
    return entry.score;
  }
  const played = history.length;
  const wonGames = history.filter(isWonCB);
  return {
    played,
    won: wonGames.length,
    winRate: played ? Math.round((wonGames.length / played) * 100) : 0,
    averageScore: played ? Math.round(history.reduce(sumScoreCB, 0) / played) : 0,
    bestScore: wonGames.length ? Math.max(...wonGames.map(scoreCB)) : 0,
  };
}

// ---------------------------------------------------------------------------
// 2. Data for the charts on the Stats page (recharts wants arrays of objects)
// ---------------------------------------------------------------------------

// Last 14 daily games -> [{ day: "25 Nov", score: 64.5, title, won }, ...]
// oldest first (score in DOLLARS here, because the chart shows it directly).
// title and won are shown when the player clicks a bar.
export function makeScoreChartData(history) {
  function isDailyCB(entry) {
    return entry.mode === "daily";
  }
  function byDateCB(a, b) {
    return a.dateKey < b.dateKey ? -1 : 1;
  }
  function toPointCB(entry) {
    return {
      day: formatDay(entry.dateKey),
      score: entry.score / 100,
      title: historyAnswer(entry),
      won: entry.won,
    };
  }
  return history.filter(isDailyCB).sort(byDateCB).slice(-14).map(toPointCB);
}

// The longest run of daily wins on days in a row, ever.
export function computeBestStreak(history) {
  function wonDailyCB(entry) {
    return entry.mode === "daily" && entry.won;
  }
  function dateKeyCB(entry) {
    return entry.dateKey;
  }
  const days = [...new Set(history.filter(wonDailyCB).map(dateKeyCB))].sort();
  let best = 0;
  let run = 0;
  days.forEach(function countRunCB(day, index) {
    run = index > 0 && previousDateKey(day) === days[index - 1] ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

// The last `count` days ending today, oldest first, for the calendar on the
// Stats page: [{ dateKey, day: 21, state: "won" | "lost" | "none", today }].
export function makeCalendarData(history, today, count) {
  const stateOf = {};
  function rememberCB(entry) {
    if (entry.mode === "daily") stateOf[entry.dateKey] = entry.won ? "won" : "lost";
  }
  history.forEach(rememberCB);
  const days = [];
  let day = today;
  for (let i = 0; i < count; i++) {
    days.unshift({
      dateKey: day,
      day: Number(day.slice(8)),
      state: stateOf[day] || "none",
      today: day === today,
    });
    day = previousDateKey(day);
  }
  return days;
}

// How many cards solved games took, Wordle style: [{ label: "0-2", count }].
// Only won games count (a lost game has no "cards to solve").
export const FLIP_BUCKETS = [
  { label: "0–2", most: 2 },
  { label: "3–4", most: 4 },
  { label: "5–6", most: 6 },
  { label: "7+", most: Infinity },
];
export function makeFlipDistribution(history) {
  const counts = FLIP_BUCKETS.map(function zeroCB() {
    return 0;
  });
  history.forEach(function countCB(entry) {
    if (!entry.won) return;
    function fitsCB(bucket) {
      return (entry.flips || 0) <= bucket.most;
    }
    counts[FLIP_BUCKETS.findIndex(fitsCB)]++;
  });
  return FLIP_BUCKETS.map(function toRowCB(bucket, index) {
    return { label: bucket.label, count: counts[index] };
  });
}
