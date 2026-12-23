// gameRulesModel.js
// Main contributor: Arnav
// -----------------------------------------------------------------------------
// ALL the numbers that decide how the game feels, in one place.
// Want the game easier or harder? Change the numbers here and nowhere else.
//
// MONEY IS ALWAYS STORED IN CENTS (whole numbers), e.g. 10000 = $100.
// Computers can't store 0.1 exactly as a decimal number (0.1 + 0.2 is
// 0.30000000000000004 in JavaScript), so we count cents and only turn them
// into "$x.xx" when we show them (formatMoney in formatModel.js).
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

// Where the next price colour starts: under $4 green, $4+ lime, $7+ yellow,
// $12+ orange, $25+ red. The steps are not equal on purpose: most cards are
// cheap, so the low prices need more colours.
export const PRICE_STEPS = [400, 700, 1200, 2500];

// Clue cards have fixed prices chosen by us (the app).
// "kind" tells gameLogicModel.js what to show on the card.
export const CLUE_CARDS = [
  { kind: "cuisine", label: "Origin", emoji: "🌍", price: 1600 },
  { kind: "dishType", label: "Dish type", emoji: "🍽️", price: 800 },
  { kind: "letters", label: "First letter", emoji: "🔤", price: 2000 },
  { kind: "diet", label: "Diet", emoji: "🥦", price: 600 },
  { kind: "time", label: "Cooking time", emoji: "⏱️", price: 400 },
  { kind: "photo", label: "Blurred photo", emoji: "📷", price: 3000 },
];

// The drink challenge (drinkLogicModel.js): same start money and penalty as
// the dish. All cards together cost more than $100 for a drink with many
// ingredients, so you can't just flip everything.
export const DRINK_INGREDIENT_PRICES = [2400, 1800, 1400, 1000, 800, 600, 400, 400]; // first ingredient = most telling
export const DRINK_CLUE_CARDS = [
  { kind: "glass", label: "Glass", emoji: "🍸", price: 800 },
  { kind: "alcohol", label: "Alcohol?", emoji: "🍹", price: 400 },
  { kind: "letters", label: "First letter", emoji: "🔤", price: 2000 },
  { kind: "photo", label: "Blurred photo", emoji: "📷", price: 3000 },
];

// ----- Easy names ----------------------------------------------------------
// Spoonacular's titles are long and very specific ("Slow Cooker Thai Red
// Chicken Curry with Coconut Rice"). Nobody can guess that. So the game works
// with the EVERYDAY NAME of a dish (dishNameModel.simpleDishName):
//   1. cut off everything after "with", ":", "(" ... -> "Slow Cooker Thai Red Chicken Curry"
//   2. drop cooking-method and describing words     -> "Thai Red Chicken Curry"
// A guess is right if it names the dish well enough ("chicken curry"), the
// guess box suggests everyday names, and the daily dish is a dish whose
// everyday name is short (at most SIMPLE_NAME_MAX_WORDS words) and is a
// well-known kind of dish from DISH_FAMILIES.

// Whole phrases that only say HOW it was cooked (removed before the words below).
export const METHOD_PHRASES = [
  "slow cooker",
  "crock pot",
  "crockpot",
  "instant pot",
  "pressure cooker",
  "air fryer",
  "sheet pan",
  "one pot",
  "one pan",
  "one skillet",
  "make ahead",
  "no bake",
  "gluten free",
  "dairy free",
  "grain free",
  "sugar free",
  "low carb",
  "low fat",
  "whole30",
  "30 minute",
  "20 minute",
  "15 minute",
  "10 minute",
  "5 ingredient",
  "3 ingredient",
  "better than takeout",
];
// Single words that don't change WHICH dish it is.
export const DESCRIBING_WORDS = [
  "a",
  "an",
  "the",
  "my",
  "best",
  "easy",
  "easiest",
  "quick",
  "simple",
  "homemade",
  "classic",
  "perfect",
  "delicious",
  "healthy",
  "healthier",
  "authentic",
  "traditional",
  "recipe",
  "style",
  "creamy",
  "cheesy",
  "spicy",
  "crispy",
  "crunchy",
  "hearty",
  "savory",
  "tasty",
  "yummy",
  "amazing",
  "ultimate",
  "favorite",
  "favourite",
  "famous",
  "copycat",
  "weeknight",
  "skinny",
  "lighter",
  "light",
  "fresh",
  "rustic",
  "fancy",
  "super",
  "mini",
  "grandma",
  "mom",
  "mama",
  "nana",
  "s",
  "keto",
  "paleo",
  "vegan",
  "vegetarian",
  "skillet",
  "baked",
  "grilled",
  "roasted",
  "sauteed",
  "pan",
  "seared",
  "minute",
  "minutes",
  "great",
  "totally",
  "unctuous",
  "gf",
  "fluffy",
  "zesty",
  "tangy",
  "meaty",
  "chunky",
  "crisp",
  "warm",
  "speedy",
  "excellent",
];
// A name before "'s" is someone's recipe ("Jean's Seafood Gumbo" -> "Seafood Gumbo"),
// except in these dish names.
export const KEEP_BEFORE_APOSTROPHE = ["shepherd", "fisherman", "general", "baker", "farmer", "hunter"];
// The most words an everyday name may have to count as easy (see isSimpleDish).
export const SIMPLE_NAME_MAX_WORDS = 3;

// When a name has no kind of dish from DISH_FAMILIES ("Lemon Garlic Chicken"),
// the "Dish type" clue names its main ingredient group instead.
export const MAIN_INGREDIENT_GROUPS = {
  "Chicken dish": ["chicken", "turkey", "duck", "hen"],
  "Beef dish": ["beef", "veal", "oxtail", "venison", "boar"],
  "Pork dish": ["pork", "ham", "bacon", "chorizo", "sausage"],
  "Lamb dish": ["lamb", "mutton", "kofta"],
  Seafood: [
    "shrimp",
    "prawn",
    "scallop",
    "fish",
    "salmon",
    "tuna",
    "cod",
    "halibut",
    "crab",
    "lobster",
    "mussel",
    "clam",
    "sole",
    "tilapia",
    "mackerel",
    "trout",
    "swordfish",
    "haddock",
    "mahi",
    "seafood",
  ],
  "Egg dish": ["egg", "eggs"],
  Vegetarian: ["tofu", "paneer", "lentil", "chickpea", "bean", "quinoa", "eggplant", "mushroom", "zucchini", "squash"],
};

// Well-known kinds of dishes, by group. The group is what the "Dish type"
// clue shows ("Curry"), the words decide if a dish is well known.
// (Plurals don't matter: "tacos" matches "taco".)
export const DISH_FAMILIES = {
  Pasta: [
    "shells",
    "ditalini",
    "pasta",
    "spaghetti",
    "carbonara",
    "bolognese",
    "lasagna",
    "lasagne",
    "macaroni",
    "mac and cheese",
    "penne",
    "fettuccine",
    "alfredo",
    "linguine",
    "ravioli",
    "tortellini",
    "gnocchi",
    "pesto",
    "ziti",
    "rigatoni",
    "orzo",
    "cannelloni",
    "puttanesca",
  ],
  Noodles: ["pad see ew", "pancit", "mee siam", "noodle", "pad thai", "ramen", "pho", "lo mein", "chow mein", "udon", "soba", "yakisoba", "laksa"],
  Curry: [
    "rogan josh",
    "sambar",
    "curry",
    "tikka masala",
    "korma",
    "vindaloo",
    "dal",
    "dhal",
    "daal",
    "butter chicken",
    "saag",
    "rendang",
    "massaman",
  ],
  Soup: [
    "pozole",
    "bouillabaisse",
    "cioppino",
    "caldo verde",
    "soup",
    "chowder",
    "bisque",
    "gumbo",
    "minestrone",
    "gazpacho",
    "borscht",
    "broth",
    "tom yum",
  ],
  Stew: [
    "etouffee",
    "coq au vin",
    "ratatouille",
    "fesenjan",
    "osso buco",
    "stew",
    "chili",
    "chilli",
    "goulash",
    "ragu",
    "casserole",
    "tagine",
    "cassoulet",
    "pot roast",
    "bourguignon",
  ],
  "Tacos & wraps": [
    "tamale",
    "carnita",
    "taco",
    "burrito",
    "enchilada",
    "quesadilla",
    "fajita",
    "nacho",
    "wrap",
    "tostada",
    "chimichanga",
    "gyro",
    "shawarma",
    "falafel",
  ],
  "Burgers & sandwiches": [
    "cheeseburger",
    "banh mi",
    "blt",
    "grilled cheese",
    "burger",
    "sandwich",
    "sub",
    "panini",
    "sloppy joe",
    "hot dog",
    "slider",
    "melt",
    "club",
    "bagel",
  ],
  "Pizza & bread": ["stromboli", "khachapuri", "knish", "pizza", "calzone", "flatbread", "focaccia", "bruschetta", "garlic bread", "naan", "bread"],
  "Rice dish": [
    "arroz con pollo",
    "pulao",
    "pilau",
    "risotto",
    "paella",
    "fried rice",
    "biryani",
    "pilaf",
    "jambalaya",
    "rice bowl",
    "burrito bowl",
    "sushi",
    "poke",
  ],
  Salad: ["salad", "slaw", "coleslaw", "tabbouleh"],
  "Pie & bake": [
    "galette",
    "coulibiac",
    "toad in the hole",
    "pastitsio",
    "strata",
    "pot pie",
    "shepherd pie",
    "cottage pie",
    "quiche",
    "gratin",
    "bake",
    "moussaka",
    "pie",
    "strudel",
    "tart",
  ],
  "Stir fry": ["stir fry", "kung pao", "teriyaki", "orange chicken", "sweet and sour", "general tso", "bulgogi", "bibimbap"],
  "Meat dish": [
    "cordon bleu",
    "sparerib",
    "tonkatsu",
    "braciole",
    "boudin",
    "kibbeh",
    "lomo saltado",
    "picadillo",
    "larb",
    "steak",
    "roast",
    "meatball",
    "meatloaf",
    "rib",
    "wing",
    "kebab",
    "kabob",
    "skewer",
    "schnitzel",
    "cutlet",
    "pork chop",
    "fried chicken",
    "nugget",
    "tender",
    "satay",
    "souvlaki",
    "stroganoff",
    "sausage",
    "brisket",
    "pulled pork",
    "carnitas",
  ],
  "Fish dish": ["bacalhau", "fish and chips", "fish cake", "crab cake", "shrimp scampi", "scampi", "ceviche", "salmon", "tuna", "cod", "prawn"],
  Dumplings: ["dumpling", "gyoza", "pierogi", "wonton", "empanada", "samosa", "spring roll", "egg roll", "bao"],
  Breakfast: ["pancake", "waffle", "omelette", "omelet", "frittata", "french toast", "shakshuka", "hash", "granola", "porridge", "oatmeal", "crepe"],
  Dessert: [
    "danish",
    "eclair",
    "peach melba",
    "souffle",
    "cake",
    "cupcake",
    "cookie",
    "brownie",
    "muffin",
    "cheesecake",
    "pudding",
    "ice cream",
    "tiramisu",
    "mousse",
    "crumble",
    "cobbler",
    "donut",
    "doughnut",
    "fudge",
    "truffle",
    "smoothie",
    "parfait",
    "pavlova",
    "macaron",
    "scone",
    "banana bread",
  ],
  Snack: ["hummus", "guacamole", "dip", "fries", "chips", "popcorn", "deviled egg", "stuffed pepper"],
};

// Our dish database grows every day (see dishCacheService.js). Playing never
// uses the API; ALL our points go into this. We have 3 free keys (50 points
// a day each, the proxy moves to the next key when one is used up), so 150:
//   - prices for PRICED_DISHES_PER_DAY dishes (1 point each), which makes
//     them playable
//   - INFO_PAGES_PER_DAY searches, each finding 100 more dishes with their
//     info (≈ 4.5 points each), until every search in DISH_SEARCHES is used up
// 100 + 9 × 4.5 ≈ 141 points, a little below 150 so a retry or a test still fits.
export const PRICED_DISHES_PER_DAY = 100;
export const INFO_PAGES_PER_DAY = 9;

// The cuisines we search for ("" = any). Spoonacular accepts these values.
const CUISINES = [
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
// A search for one kind of dish, from any cuisine.
function typeSearchCB(type) {
  return { type, cuisine: "", sortDirection: "desc" };
}
export const OTHER_DISH_TYPES = ["dessert", "soup", "salad", "breakfast", "appetizer", "side dish", "bread"];
export const DISH_SEARCHES = CUISINES.map(cuisineSearchCB)
  .concat([{ type: "main course", cuisine: "", sortDirection: "asc" }])
  .concat(OTHER_DISH_TYPES.map(typeSearchCB));

// ----- The wheel (daily spin) ----------------------------------------------
// Once a day, while the daily game is still going, the player MAY spin the
// wheel. It is a gamble: 7 slices help, 4 hurt, 1 does nothing. Every slice
// is equally likely. Kinds ("type"):
//   money   -> "amount" cents added to today's budget (negative = taken; the
//              wheel never leaves you with less than MIN_AFTER_SPIN)
//   price   -> ONE face-down card, picked by a lottery on the board, costs
//              "percent" % less (100 = free, negative = more: -100 = double)
//   shield  -> your next wrong guess costs nothing
//   curse   -> your next wrong guess costs double
//   nothing -> nothing happens
// "good": true (helps), false (hurts) or null (nothing).
// "label" is printed on the wheel (short!), "title" + "text" in the result.
// The wheel shows the slices in this order, clockwise from the top.
// The pizza wheel and the mystery tile both draw from this list.
// (The biggest money prize is MAX_SPIN_BONUS. If you raise it, or allow more
// draws a day, also raise the leaderboard's score limit in firestore.rules:
// START_BUDGET + MAX_BONUS_DRAWS * MAX_SPIN_BONUS.)
export const SPIN_REWARDS = [
  {
    id: "money5",
    type: "money",
    amount: 500,
    good: true,
    label: "+$5",
    title: "+$5",
    text: "Added to today's budget.",
  },
  {
    id: "lose5",
    type: "money",
    amount: -500,
    good: false,
    label: "−$5",
    title: "−$5",
    text: "Taken from today's budget.",
  },
  {
    id: "freeCard",
    type: "price",
    percent: 100,
    good: true,
    label: "FREE",
    title: "Free card",
    text: "One card on the board, picked by lottery, becomes free.",
  },
  {
    id: "money10",
    type: "money",
    amount: 1000,
    good: true,
    label: "+$10",
    title: "+$10",
    text: "Added to today's budget.",
  },
  {
    id: "double",
    type: "price",
    percent: -100,
    good: false,
    label: "×2",
    title: "Double price",
    text: "One card on the board, picked by lottery, costs double.",
  },
  {
    id: "shield",
    type: "shield",
    good: true,
    label: "SHIELD",
    title: "Shield",
    text: "Your next wrong guess costs nothing.",
  },
  {
    id: "lose10",
    type: "money",
    amount: -1000,
    good: false,
    label: "−$10",
    title: "−$10",
    text: "Taken from today's budget.",
  },
  {
    id: "jackpot",
    type: "money",
    amount: 2500,
    good: true,
    label: "+$25",
    title: "Jackpot: +$25",
    text: "Added to today's budget.",
  },
  {
    id: "halfPrice",
    type: "price",
    percent: 50,
    good: true,
    label: "50% OFF",
    title: "Half price",
    text: "One card on the board, picked by lottery, costs half.",
  },
  {
    id: "blank",
    type: "nothing",
    good: null,
    label: "BLANK",
    title: "Blank",
    text: "Nothing happens. Better luck tomorrow.",
  },
  {
    id: "curse",
    type: "curse",
    good: false,
    label: "CURSE",
    title: "Curse",
    text: "Your next wrong guess costs double.",
  },
  {
    id: "money15",
    type: "money",
    amount: 1500,
    good: true,
    label: "+$15",
    title: "+$15",
    text: "Added to today's budget.",
  },
];
// The jackpot: the most money one draw can give.
export const MAX_SPIN_BONUS = 2500;
export const MIN_AFTER_SPIN = 100; // $1: a money loss can't end your game
// Today's drink unlocks one spin; a daily streak of this many days (or more) also
// gives a free one, without the drink.
export const STREAK_FOR_EXTRA_SPIN = 3;
// The mystery tile: each day one ordinary-looking card on the daily board
// hides a bonus. Flipping it opens a scratch card or a fortune cookie (which
// one is also picked by the day), with a prize from SPIN_REWARDS.
export const MYSTERY_KINDS = ["scratch", "cookie"];
// Most bonus draws in one day: 2 wheel spins (with a streak) + 1 mystery tile.
export const MAX_BONUS_DRAWS = 3;
