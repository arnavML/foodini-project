// priceColorView.js
// -----------------------------------------------------------------------------
// The colour of a price: green (cheap) -> yellow -> red (expensive).
// Used by the tiles (cardGridView.jsx) and the price list (howToPlayView.jsx).
//
//   priceColor(level) -> a CSS colour; level is 0 (cheap) to 100 (expensive)
//   PRICE_SCALE       -> the whole scale as a CSS background
// -----------------------------------------------------------------------------
const CHEAP = "var(--color-hit)";
const MIDDLE = "var(--color-mustard)";
const EXPENSIVE = "var(--color-miss)";

export function priceColor(level) {
  if (level <= 50) return `color-mix(in oklab, ${MIDDLE} ${level * 2}%, ${CHEAP})`;
  return `color-mix(in oklab, ${EXPENSIVE} ${(level - 50) * 2}%, ${MIDDLE})`;
}

export const PRICE_SCALE = `linear-gradient(to right in oklab, ${CHEAP}, ${MIDDLE}, ${EXPENSIVE})`;
