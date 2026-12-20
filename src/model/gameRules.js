// gameRules.js
// -----------------------------------------------------------------------------
// ALL the numbers that decide how the game feels, in one place.
// Want the game easier or harder? Change the numbers here and nowhere else.
//
// MONEY IS ALWAYS STORED IN CENTS (whole numbers), e.g. 10000 = $100.
// Computers can't store 0.1 exactly as a decimal number (0.1 + 0.2 is
// 0.30000000000000004 in JavaScript), so we count cents and only turn them
// into "$x.xx" when we show them (formatMoney in gameLogic.js).
// -----------------------------------------------------------------------------

// Money every player starts a game with: $100 (a round, easy-to-think-in number)
export const START_BUDGET = 10000;

// Money lost for every wrong guess: $10
export const WRONG_GUESS_PENALTY = 1000;

// How many ingredient cards are dealt (the most expensive ones are picked).
export const MAX_INGREDIENT_CARDS = 8;

// Ingredient cards share this "money pool": an ingredient that is 30% of the
// recipe's real cost (from Spoonacular's price breakdown) gets a card price of
// about 30% of the pool. Expensive ingredients (usually the main protein,
// which gives the dish away) cost more to flip.
export const INGREDIENT_PRICE_POOL = 6000;
export const MIN_INGREDIENT_PRICE = 200; // $2
export const MAX_INGREDIENT_PRICE = 1800; // $18

// Clue cards have fixed prices chosen by us (the app).
// "kind" tells gameLogic.js what to show on the card.
export const CLUE_CARDS = [
  { kind: "cuisine", label: "Origin", emoji: "🌍", price: 1600 },
  { kind: "dishType", label: "Dish type", emoji: "🍽️", price: 800 },
  { kind: "diet", label: "Diet", emoji: "🥦", price: 600 },
  { kind: "time", label: "Cooking time", emoji: "⏱️", price: 400 },
  { kind: "photo", label: "Blurred photo", emoji: "📷", price: 3000 },
];

// Our dish database grows every day (see dishCacheSource.js). Playing never
// uses the API; ALL our points go into this. We have 3 free keys (50 points
// a day each, the proxy moves to the next key when one is used up), so 150:
//   - prices for PRICED_DISHES_PER_DAY dishes (1 point each), which makes
//     them playable
//   - INFO_PAGES_PER_DAY searches, each finding 100 more dishes with their
//     info (≈ 4.5 points each), until every search in DISH_SEARCHES is used up
// 100 + 9 × 4.5 ≈ 141 points, a little below 150 so a retry or a test still fits.
export const PRICED_DISHES_PER_DAY = 100;
export const INFO_PAGES_PER_DAY = 9;

// Options shown on the Free play screen (Spoonacular accepts these values).
export const CUISINE_OPTIONS = [
  "",
  "African",
  "American",
  "British",
  "Chinese",
  "French",
  "German",
  "Greek",
  "Indian",
  "Italian",
  "Japanese",
  "Korean",
  "Mexican",
  "Middle Eastern",
  "Nordic",
  "Spanish",
  "Thai",
  "Vietnamese",
];

// The searches the builder works through, one after the other. One search
// gives at most 1000 dishes (Spoonacular stops at offset 900), so after the
// 1000 most popular main courses we search cuisine by cuisine, then all main
// courses LEAST popular first (Spoonacular has ~1700, so that reaches the
// rest), and then other kinds of dishes. Dishes we already have are skipped.
// (No sauces, marinades or drinks: those aren't fun to guess.)
function cuisineSearchCB(cuisine) {
  return { type: "main course", cuisine, sortDirection: "desc" }; // "" = any cuisine
}
function typeSearchCB(type) {
  return { type, cuisine: "", sortDirection: "desc" };
}
export const OTHER_DISH_TYPES = ["dessert", "soup", "salad", "breakfast", "appetizer", "side dish", "bread"];
export const DISH_SEARCHES = CUISINE_OPTIONS.map(cuisineSearchCB)
  .concat([{ type: "main course", cuisine: "", sortDirection: "asc" }])
  .concat(OTHER_DISH_TYPES.map(typeSearchCB));

export const DIET_OPTIONS = ["", "vegetarian", "vegan", "gluten free", "ketogenic", "pescetarian"];

// ----- Daily spin ("The wheel") ------------------------------------------
// Once a day, while the daily game is still going, the player MAY spin a
// wheel. It's a gamble: most slices help, some hurt. Every slice is equally
// likely. Kinds:
//   money -> "amount" cents added to today's budget (negative = taken away,
//            but the wheel never leaves you with less than MIN_AFTER_SPIN)
//   price -> the NEXT card you flip costs "percent" % less
//            (100 = free, negative = more expensive: -50 = 50% more)
// "good" decides the colour and the reaction (confetti or a shake).
// The wheel shows the slices in this order, clockwise from the top.
// (If you raise the biggest money prize, also raise the leaderboard's score
// limit in firestore.rules: START_BUDGET + MAX_SPIN_BONUS.)
export const SPIN_REWARDS = [
  { id: "money5", emoji: "💰", type: "money", amount: 500, good: true, label: "+$5", description: "$5 added to today's budget." },
  { id: "freeCard", emoji: "🎁", type: "price", percent: 100, good: true, label: "Free card", description: "The next card you flip is free." },
  { id: "lose5", emoji: "💀", type: "money", amount: -500, good: false, label: "−$5", description: "The wheel took $5 from your budget." },
  { id: "money10", emoji: "💰", type: "money", amount: 1000, good: true, label: "+$10", description: "$10 added to today's budget." },
  { id: "halfPrice", emoji: "🏷️", type: "price", percent: 50, good: true, label: "50% off", description: "The next card you flip is half price." },
  { id: "pricier", emoji: "😈", type: "price", percent: -50, good: false, label: "+50% price", description: "The next card you flip costs 50% more." },
  { id: "money20", emoji: "💰", type: "money", amount: 2000, good: true, label: "+$20", description: "$20 added to today's budget." },
  { id: "lose10", emoji: "💀", type: "money", amount: -1000, good: false, label: "−$10", description: "The wheel took $10 from your budget." },
];
export const MAX_SPIN_BONUS = 2000;
export const MIN_AFTER_SPIN = 100; // $1: a bad spin can't end your game
