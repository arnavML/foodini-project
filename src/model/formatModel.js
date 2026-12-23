// formatModel.js
// Main contributor: Arnav
// -----------------------------------------------------------------------------
// How the game writes money, dates and counts. Small pure functions.
// -----------------------------------------------------------------------------
// All money is stored in cents (see gameRulesModel.js).
// Whole dollars are shown without cents: 10000 -> "$100", 1234 -> "$12.34"
export function formatMoney(cents) {
  const sign = cents < 0 ? "-" : "";
  const dollars = Math.abs(cents) / 100;
  return sign + "$" + (Number.isInteger(dollars) ? String(dollars) : dollars.toFixed(2));
}

// "2026-12-08" -> "8 Dec"
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function formatDay(dateKey) {
  const [, month, day] = dateKey.split("-").map(Number);
  return day + " " + MONTHS[month - 1];
}

// The money bar as 10 blocks, one per tenth of the budget.
// true = still yours, false = spent. Any money left in a block keeps it full,
// so the last block only empties when you are at $0.
// moneyBlocks(4600, 10000) -> [true x5, false x5]
export function moneyBlocks(balance, budget) {
  const full = Math.ceil((Math.max(0, balance) / budget) * 10);
  const blocks = [];
  for (let i = 0; i < 10; i++) blocks.push(i < full);
  return blocks;
}

// plural(1, "card") -> "1 card", plural(3, "card") -> "3 cards"
export function plural(count, word, pluralWord) {
  return count + " " + (count === 1 ? word : pluralWord || word + "s");
}

// Milliseconds -> "5h 12m", or "12m" in the last hour.
export function countdownText(ms) {
  const minutes = Math.max(1, Math.ceil(ms / 60000));
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? hours + "h " + (minutes % 60) + "m" : minutes + "m";
}
