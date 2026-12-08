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

// Free play: how many BRAND NEW dishes (2 API requests each) one player may
// fetch per day. Dishes already saved in Firestore are always free to play.
// Our free Spoonacular key only has 50 points per day, shared by everyone!
export const FREE_PLAY_NEW_DISHES_PER_DAY = 3;

// The dish list grows a little every day: the first player of the day fetches
// NAME_PAGES_PER_DAY more pages of 100 popular main courses (≈ 2 points each),
// until we have MAX_DISH_NAMES. Spoonacular stops at offset 900, so 1000 is
// the most one search can give.
export const NAME_PAGES_PER_DAY = 3;
export const MAX_DISH_NAMES = 1000;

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
export const DIET_OPTIONS = ["", "vegetarian", "vegan", "gluten free", "ketogenic", "pescetarian"];
