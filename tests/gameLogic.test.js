// tests/gameLogic.test.js
// -----------------------------------------------------------------------------
// Automatic checks of the game rules. Run with:   npm test
// Uses Node's built-in test runner, so nothing extra to install.
// -----------------------------------------------------------------------------
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  discountedPrice,
  pickSpinReward,
  pickMysteryTile,
  lotteryPath,
  guessEffectsState,
  lotteryHopMs,
  LOTTERY_HOPS,
  findSpinReward,
} from "../src/model/bonusLogicModel.js";
import {
  isCorrectGuess,
  normalizeTitle,
  suggestDishNames,
  coreTitle,
  simpleDishName,
  findDishFamily,
  isSimpleDish,
  firstLetterClue,
  dishAnswer,
  dishGroup,
  editDistance,
} from "../src/model/dishNameModel.js";
import { formatDay, moneyBlocks, plural, formatMoney } from "../src/model/formatModel.js";
import {
  buildCards,
  computeBalance,
  computeStatus,
  ingredientCardPrice,
  makeShareText,
  makeDish,
  isWonCB,
  isWrongCB,
  priceLevel,
  priceScaleTexts,
} from "../src/model/gameLogicModel.js";
import { fitsFilters, pickDish } from "../src/model/pickDishModel.js";
import { computeBestStreak, makeCalendarData, makeFlipDistribution, computeStreak, computeStats } from "../src/model/statsLogicModel.js";
import {
  START_BUDGET,
  WRONG_GUESS_PENALTY,
  CLUE_CARDS,
  MAX_INGREDIENT_CARDS,
  SPIN_REWARDS,
  MAX_SPIN_BONUS,
  MAX_BONUS_DRAWS,
  MYSTERY_KINDS,
  DIET_OPTIONS,
} from "../src/model/gameRulesModel.js";

const dish = makeDish(
  {
    id: 42,
    title: "Spaghetti Carbonara",
    image: "x.jpg",
    cuisines: ["Italian"],
    dishTypes: ["main course"],
    diets: [],
    readyInMinutes: 25,
    summary: "<b>Tasty</b> pasta",
  },
  {
    ingredients: [
      { name: "spaghetti", price: 100, image: "spaghetti.jpg" },
      { name: "guanciale", price: 300 },
      { name: "egg", price: 50 },
      { name: "egg", price: 50 }, // duplicate on purpose
      { name: "pecorino", price: 200 },
    ],
  },
);

test("makeDish strips HTML from the summary", () => {
  assert.equal(dish.summary, "Tasty pasta");
});

test("buildCards makes unique ingredient cards plus every clue card", () => {
  const cards = buildCards(dish, "2026-11-25");
  const ingredientCards = cards.filter((c) => c.type === "ingredient");
  assert.equal(ingredientCards.length, Math.min(4, MAX_INGREDIENT_CARDS));
  assert.equal(cards.length, ingredientCards.length + CLUE_CARDS.length);
});

test("buildCards gives the same order for the same day", () => {
  const a = buildCards(dish, "2026-11-25").map((c) => c.id);
  const b = buildCards(dish, "2026-11-25").map((c) => c.id);
  assert.deepEqual(a, b);
});

test("expensive ingredients cost more to flip", () => {
  assert.ok(ingredientCardPrice(300, 650) > ingredientCardPrice(50, 650));
});

test("balance subtracts flipped cards and wrong guesses", () => {
  const cards = [
    { id: "a", price: 40 },
    { id: "b", price: 80 },
  ];
  const guesses = [{ correct: false }, { correct: false }];
  assert.equal(computeBalance(cards, ["a"], guesses), START_BUDGET - 40 - 2 * WRONG_GUESS_PENALTY);
});

test("status: won, lost by giving up, lost by money, playing", () => {
  assert.equal(computeStatus(100, [{ correct: true }], false), "won");
  assert.equal(computeStatus(100, [], true), "lost");
  assert.equal(computeStatus(0, [], false), "lost");
  assert.equal(computeStatus(100, [], false), "playing");
});

test("guesses match by id or by name", () => {
  assert.ok(isCorrectGuess({ recipeId: 42, text: "whatever" }, dish));
  assert.ok(isCorrectGuess({ text: "  spaghetti carbonara! " }, dish));
  assert.ok(!isCorrectGuess({ text: "lasagna" }, dish));
  assert.equal(normalizeTitle("Mac & Cheese"), "mac cheese");
});

test("close spellings and filler words still count, other dishes don't", () => {
  assert.equal(editDistance("carbonara", "carbonnara"), 1);
  assert.equal(coreTitle("The Best Spaghetti Carbonara!"), "carbonara spaghetti");
  assert.ok(isCorrectGuess({ text: "spagetti carbonara" }, dish)); // one typo
  assert.ok(isCorrectGuess({ text: "carbonara spaghetti" }, dish)); // word order
  assert.ok(isCorrectGuess({ text: "easy homemade spaghetti carbonara" }, dish)); // filler words
  const tacos = { id: 7, title: "Fish Tacos" };
  assert.ok(isCorrectGuess({ text: "fish taco" }, tacos)); // plural
  assert.ok(!isCorrectGuess({ text: "beef tacos" }, tacos)); // a different dish
  const tikka = { id: 8, title: "Chicken Tikka Masala" };
  assert.ok(!isCorrectGuess({ text: "chicken" }, tikka)); // too vague
  assert.ok(!isCorrectGuess({ text: "chicken tikka" }, tikka));
  assert.ok(isCorrectGuess({ text: "chiken tika masala" }, tikka)); // two typos in 20 letters
});

test("shared callbacks", () => {
  assert.deepEqual([{ won: true }, { won: false }].filter(isWonCB).length, 1);
  assert.deepEqual([{ correct: true }, { correct: false }].filter(isWrongCB).length, 1);
});

test("streak counts consecutive won daily games", () => {
  const history = [
    { mode: "daily", dateKey: "2026-11-23", won: true },
    { mode: "daily", dateKey: "2026-11-24", won: true },
    { mode: "free", dateKey: "2026-11-25", won: true }, // free play doesn't count
  ];
  assert.equal(computeStreak(history, "2026-11-25"), 2); // today not played yet
  history.push({ mode: "daily", dateKey: "2026-11-25", won: true });
  assert.equal(computeStreak(history, "2026-11-25"), 3);
  assert.equal(computeStreak(history, "2026-11-27"), 0);
});

test("losing today's daily game breaks the streak", () => {
  const history = [
    { mode: "daily", dateKey: "2026-11-23", won: true },
    { mode: "daily", dateKey: "2026-11-24", won: true },
    { mode: "daily", dateKey: "2026-11-25", won: false },
  ];
  assert.equal(computeStreak(history, "2026-11-25"), 0);
  assert.equal(computeStreak(history, "2026-11-26"), 0); // and it stays broken tomorrow
});

test("stats", () => {
  const s = computeStats([
    { won: true, score: 300 },
    { won: false, score: 0 },
    { won: true, score: 100 },
  ]);
  // average over ALL games: (300 + 0 + 100) / 3
  assert.deepEqual(s, {
    played: 3,
    won: 2,
    winRate: 67,
    averageScore: 133,
    bestScore: 300,
  });
});

test("share text", () => {
  const game = {
    mode: "daily",
    dateKey: "2026-11-25",
    flippedIds: ["ing-0", "clue-photo"],
    guesses: [{ correct: false }, { correct: true }],
  };
  assert.equal(makeShareText(game, 6450, "won"), "Foodini 2026-11-25 🍝 $64.50 left\n🥕🟦❌✅");
});

test("suggestions match every typed word and skip duplicates", () => {
  const names = [
    { id: 1, title: "Spaghetti Carbonara" },
    { id: 2, title: "Spaghetti Bolognese" },
    { id: 3, title: "Chicken Curry" },
    { id: 4, title: "spaghetti carbonara" },
  ];
  assert.deepEqual(
    suggestDishNames(names, "spag carb").map((n) => n.id),
    [1],
  );
  assert.equal(suggestDishNames(names, "spaghetti").length, 2);
  assert.equal(suggestDishNames(names, "s").length, 2); // one letter is enough
  assert.deepEqual(suggestDishNames(names, "g"), []); // ... but it must start a word
  assert.deepEqual(suggestDishNames(names, " "), []);
  const order = [{ id: 7, title: "Beef Curry" }, { id: 8, title: "Curry Soup" }];
  assert.deepEqual(suggestDishNames(order, "c").map((n) => n.id), [8, 7]); // names that begin with it come first
});

test("money is shown from cents", () => {
  assert.equal(formatMoney(10000), "$100");
  assert.equal(formatMoney(650), "$6.50");
  assert.equal(formatMoney(5), "$0.05");
  assert.equal(formatMoney(-1000), "-$10");
});

test("a fresh game starts with the full $100 budget", () => {
  assert.equal(START_BUDGET, 10000);
  assert.equal(computeBalance([], [], []), START_BUDGET);
});

test("small text helpers", () => {
  assert.equal(formatDay("2026-12-08"), "8 Dec");
  assert.equal(plural(1, "card"), "1 card");
  assert.equal(plural(0, "wrong guess", "wrong guesses"), "0 wrong guesses");
});

test("money blocks: one per tenth of the budget, rounded up", () => {
  assert.deepEqual(moneyBlocks(4600, 10000).filter(Boolean).length, 5);
  assert.deepEqual(moneyBlocks(10000, 10000).filter(Boolean).length, 10);
  assert.deepEqual(moneyBlocks(0, 10000).filter(Boolean).length, 0);
  assert.equal(moneyBlocks(50, 10000).length, 10);
});

test("pickDish only picks ready dishes that are not excluded and match the filters", () => {
  const list = [
    { id: 1, title: "Lasagna", cuisines: ["Italian"], diets: [], ready: true },
    {
      id: 2,
      title: "Pad Thai",
      cuisines: ["Thai"],
      diets: ["lacto ovo vegetarian"],
      ready: true,
    },
    { id: 3, title: "Ramen", cuisines: ["Japanese"], diets: [], ready: true },
    {
      id: 4,
      title: "Risotto",
      cuisines: ["Italian"],
      diets: ["vegetarian"],
      ready: false,
    },
  ];
  const any = { cuisine: "", diet: "" };
  assert.equal(pickDish(list, [1, 3], any, 0).id, 2);
  assert.equal(pickDish(list, [1, 3], any, 0.99).id, 2); // 4 is not ready yet
  assert.equal(pickDish(list, [], any, 0.99).id, 3);
  assert.equal(pickDish(list, [1, 2, 3], any, 0.5), null);
  assert.equal(pickDish(list, [], { cuisine: "Italian", diet: "" }, 0.99).id, 1);
  assert.equal(pickDish(list, [], { cuisine: "", diet: "vegetarian" }, 0).id, 2);
  assert.equal(pickDish(list, [], { cuisine: "Thai", diet: "vegan" }, 0), null);
  assert.ok(fitsFilters(list[1], { cuisine: "Thai", diet: "vegetarian" }));
  assert.ok(!fitsFilters(list[3], { cuisine: "Italian", diet: "" })); // not ready yet
  // The filter must be spelled like Spoonacular's own diet names, or it never finds a dish.
  assert.ok(DIET_OPTIONS.includes("pescatarian"));
});

test("daily spin: every random number lands on a reward, each slice equally wide", () => {
  assert.equal(pickSpinReward(0).id, SPIN_REWARDS[0].id);
  assert.equal(pickSpinReward(0.999999).id, SPIN_REWARDS[SPIN_REWARDS.length - 1].id);
  assert.equal(pickSpinReward(1).id, SPIN_REWARDS[SPIN_REWARDS.length - 1].id); // never off the end
  const counts = {};
  for (let i = 0; i < 600; i++) {
    const id = pickSpinReward(i / 600).id;
    counts[id] = (counts[id] || 0) + 1;
  }
  for (const reward of SPIN_REWARDS) assert.equal(counts[reward.id], 600 / SPIN_REWARDS.length);
  assert.equal(findSpinReward("halfPrice").percent, 50);
  assert.equal(findSpinReward(null), null);
});

test("daily bonus: the best possible day fits under the firestore.rules score limit", () => {
  const amounts = SPIN_REWARDS.filter((r) => r.type === "money").map((r) => r.amount);
  assert.equal(Math.max(...amounts), MAX_SPIN_BONUS);
  assert.equal(START_BUDGET + MAX_BONUS_DRAWS * MAX_SPIN_BONUS, 17500);
});

test("pickMysteryTile: same day -> same tile, never the photo, scratch or cookie", () => {
  const cards = [
    { id: "ing-0", kind: "ingredient" },
    { id: "ing-1", kind: "ingredient" },
    { id: "clue-cuisine", kind: "cuisine" },
    { id: "clue-photo", kind: "photo" },
  ];
  const kinds = new Set();
  for (let day = 1; day <= 28; day++) {
    const key = "2026-12-" + String(day).padStart(2, "0");
    const tile = pickMysteryTile(cards, key);
    assert.deepEqual(pickMysteryTile(cards, key), tile);
    assert.notEqual(tile.cardId, "clue-photo");
    assert.ok(MYSTERY_KINDS.includes(tile.kind));
    kinds.add(tile.kind);
  }
  assert.equal(kinds.size, 2); // both kinds show up over a month
  assert.equal(pickMysteryTile([{ id: "clue-photo", kind: "photo" }], "2026-12-21"), null);
});

test("priceLevel picks one of five price colours, and the scale has a text for each", () => {
  assert.equal(priceLevel(0), 0); // a free card
  assert.deepEqual([200, 399, 400, 600, 800, 1600, 2000, 3000].map(priceLevel), [0, 0, 1, 1, 2, 3, 3, 4]);
  assert.equal(priceLevel(6000), 4); // the photo at double price
  assert.deepEqual(priceScaleTexts(), ["Under $4", "$4+", "$7+", "$12+", "$25+"]);
});

test("computeBalance adds the spin bonus and uses what was really paid for discounted cards", () => {
  const cards = [
    { id: "a", price: 1000 },
    { id: "b", price: 3000 },
  ];
  assert.equal(discountedPrice(3000, 50), 1500);
  assert.equal(discountedPrice(3000, 100), 0);
  assert.equal(discountedPrice(333, 50), 167); // whole cents
  assert.equal(computeBalance(cards, ["a", "b"], [], 2000, { b: 0 }), START_BUDGET + 2000 - 1000);
  assert.equal(computeBalance(cards, ["a"], [], 0, {}), START_BUDGET - 1000); // old saves: no paidPrices
});

test("lotteryPath: ends on the target, never lights a card twice in a row, never the target just before", () => {
  const ids = ["a", "b", "c", "d", "e"];
  for (let run = 0; run < 50; run++) {
    const path = lotteryPath(ids, "c");
    assert.equal(path.length, LOTTERY_HOPS);
    assert.equal(path[path.length - 1], "c");
    assert.notEqual(path[path.length - 2], "c");
    for (let i = 1; i < path.length; i++) assert.notEqual(path[i], path[i - 1]);
    for (const id of path) assert.ok(ids.includes(id));
  }
  assert.deepEqual(lotteryPath(["x"], "x"), ["x", "x", "x"]); // only one card left
});

test("lotteryHopMs: slows down towards the end", () => {
  assert.ok(lotteryHopMs(0, LOTTERY_HOPS) < lotteryHopMs(LOTTERY_HOPS - 1, LOTTERY_HOPS));
  assert.ok(lotteryHopMs(LOTTERY_HOPS - 1, LOTTERY_HOPS) >= 400);
});

test("guessEffectsState: shields and curses queue up for the next wrong guesses", () => {
  const wrong = { text: "x", correct: false };
  const shieldThenCurse = [
    { kind: "shield", after: 0 },
    { kind: "curse", after: 0 },
  ];
  assert.deepEqual(guessEffectsState([], shieldThenCurse), {
    change: 0,
    used: [false, false],
    next: "shield",
  });
  assert.deepEqual(guessEffectsState([wrong], shieldThenCurse), {
    change: 1000,
    used: [true, false],
    next: "curse",
  });
  const both = guessEffectsState([wrong, wrong], shieldThenCurse);
  assert.deepEqual(both, { change: 0, used: [true, true], next: null }); // +$10 then -$10
  // drawn after one wrong guess: only guesses after it count
  assert.deepEqual(guessEffectsState([wrong], [{ kind: "curse", after: 1 }]), {
    change: 0,
    used: [false],
    next: "curse",
  });
});

test("best streak, calendar and flip distribution for the Stats page", () => {
  const history = [
    { mode: "daily", dateKey: "2026-12-01", won: true, flips: 2 },
    { mode: "daily", dateKey: "2026-12-02", won: true, flips: 5 },
    { mode: "daily", dateKey: "2026-12-03", won: true, flips: 9 },
    { mode: "daily", dateKey: "2026-12-05", won: false, flips: 4 },
    { mode: "daily", dateKey: "2026-12-06", won: true, flips: 3 },
    { mode: "free", dateKey: "2026-12-06", won: true, flips: 1 },
  ];
  assert.equal(computeBestStreak(history), 3);
  assert.equal(computeBestStreak([]), 0);
  const days = makeCalendarData(history, "2026-12-06", 7);
  assert.equal(days.length, 7);
  assert.deepEqual(
    days.map((d) => d.state),
    ["none", "won", "won", "won", "none", "lost", "won"],
  );
  assert.equal(days[6].today, true);
  assert.deepEqual(
    makeFlipDistribution(history).map((row) => row.count),
    [2, 1, 1, 1],
  );
});

test("everyday names: long recipe titles become names people can guess", () => {
  const long = "Slow Cooker Thai Red Chicken Curry with Coconut Rice";
  assert.equal(simpleDishName(long), "Thai Red Chicken Curry");
  assert.equal(simpleDishName("Instant Pot Beef Stew"), "Beef Stew");
  assert.equal(simpleDishName("Grandma's Shepherd's Pie"), "Shepherd Pie");
  assert.equal(simpleDishName("Jean's Seafood Gumbo"), "Seafood Gumbo");
  assert.equal(simpleDishName("Pasta With Tuna"), "Pasta with Tuna"); // "with" stays when one word would be left
  assert.equal(findDishFamily(simpleDishName(long)).group, "Curry");
  assert.equal(findDishFamily("Garlicky Kale"), null);
  assert.ok(isSimpleDish("Instant Pot Beef Stew"));
  assert.ok(!isSimpleDish(long)); // 4 words: too specific for the daily dish
  assert.ok(!isSimpleDish("Garlicky Kale")); // not a well-known kind of dish
  assert.equal(firstLetterClue("Mac and Cheese"), "M… · 3 words");
});

test("naming the dish well enough counts as right", () => {
  const curry = {
    id: 9,
    title: "Slow Cooker Thai Red Chicken Curry with Coconut Rice",
  };
  assert.ok(isCorrectGuess({ text: "chicken curry" }, curry));
  assert.ok(isCorrectGuess({ text: "thai red chicken curry" }, curry));
  assert.ok(!isCorrectGuess({ text: "curry" }, curry)); // too vague
  assert.ok(!isCorrectGuess({ text: "beef curry" }, curry)); // a different dish
  assert.ok(!isCorrectGuess({ text: "chicken rice" }, curry)); // not the kind of dish
  assert.ok(isCorrectGuess({ text: "chili" }, { id: 10, title: "The Best Vegan Chili" }));
});

test("the daily pick prefers easy-to-name dishes", () => {
  const list = [
    {
      id: 1,
      title: "Cauliflower, Brown Rice, and Vegetable Fried Rice",
      cuisines: [],
      diets: [],
      ready: true,
    },
    {
      id: 2,
      title: "Instant Pot Beef Stew",
      cuisines: [],
      diets: [],
      ready: true,
    },
  ];
  const any = { cuisine: "", diet: "" };
  assert.equal(pickDish(list, [], any, 0).id, 2);
  assert.equal(pickDish(list, [2], any, 0).id, 1); // no easy dish left: any dish
});

test("suggestions show each everyday name once", () => {
  const names = [
    { id: 1, title: "Crockpot Beef Stew" },
    { id: 2, title: "Easy Beef Stew with Carrots" },
  ];
  assert.deepEqual(suggestDishNames(names, "stew"), [{ id: 1, title: "Beef Stew" }]);
});

test("hand-checked answers win over the automatic name", () => {
  const soup = { id: 715392, title: "Easy Slow Cooker Chicken Tortilla Soup" };
  assert.equal(dishAnswer(soup), "Chicken Tortilla Soup");
  assert.ok(isCorrectGuess({ text: "chicken tortilla soup" }, soup));
  assert.ok(isCorrectGuess({ text: "tortilla soup" }, soup));
  assert.equal(dishGroup("Lemon Garlic Chicken"), "Chicken dish");
  assert.equal(dishGroup("Chicken Tortilla Soup"), "Soup");
  const list = [
    { id: 1, title: "Beef Stew", cuisines: [], diets: [], ready: true },
    { id: 715392, title: soup.title, cuisines: [], diets: [], ready: true },
    {
      id: 715596,
      title: "Learning to live healthier",
      cuisines: [],
      diets: [],
      ready: true,
    }, // dropped
  ];
  const any = { cuisine: "", diet: "" };
  assert.equal(pickDish(list, [], any, 0.99).id, 715392); // checked dishes first
  assert.equal(pickDish(list, [715392], any, 0.99).id, 1); // never the dropped one
});

test("the daily pick never repeats an ANSWER while others are left", () => {
  const list = [
    { id: 1, title: "Roast Chicken", ready: true },
    { id: 2, title: "Easy Roast Chicken", ready: true },
    { id: 3, title: "Beef Stew", ready: true },
  ];
  const any = { cuisine: "", diet: "" };
  for (const number of [0, 0.5, 0.99]) assert.equal(pickDish(list, [1], any, number, ["Roast Chicken"]).id, 3);
  // nothing new left: a repeat is better than no game
  assert.equal(pickDish(list, [1, 3], any, 0, ["Roast Chicken", "Beef Stew"]).id, 2);
});
