// gameLogicModel.js
// -----------------------------------------------------------------------------
// The RULES of Foodini as small "pure" functions.
// Pure = they only use their parameters and return a result. They never fetch,
// never touch the model, never touch the screen. That makes them easy to test
// (see tests/gameLogic.test.js) and easy to explain to a TA.
// -----------------------------------------------------------------------------
import {
  START_BUDGET,
  WRONG_GUESS_PENALTY,
  MAX_INGREDIENT_CARDS,
  INGREDIENT_PRICE_POOL,
  PRICE_STEPS,
  MIN_INGREDIENT_PRICE,
  MAX_INGREDIENT_PRICE,
  CLUE_CARDS,
  SPIN_REWARDS,
  MYSTERY_KINDS,
  STREAK_FOR_EXTRA_SPIN,
  METHOD_PHRASES,
  DESCRIBING_WORDS,
  DISH_FAMILIES,
  SIMPLE_NAME_MAX_WORDS,
  KEEP_BEFORE_APOSTROPHE,
  MAIN_INGREDIENT_GROUPS,
} from "./gameRulesModel.js";
import { DISH_ANSWERS, DROPPED_DISHES } from "./dishAnswersModel.js";
import { hashString, previousDateKey } from "./dateModel.js";

const INGREDIENT_IMAGE_URL = "https://spoonacular.com/cdn/ingredients_100x100/";

// ---------------------------------------------------------------------------
// 0. Showing money
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Small shared callbacks for filter()/some(). They are exported so the model
// and the presenters use the SAME ones instead of writing their own copies.
// ---------------------------------------------------------------------------

// A history entry (or leaderboard entry) that was won.
export function isWonCB(entry) {
  return entry.won;
}
// A guess that was wrong.
export function isWrongCB(guess) {
  return !guess.correct;
}
// A guess that was correct.
export function isCorrectCB(guess) {
  return guess.correct;
}
// An entry of the dish list that is ready to play (it has its prices).
export function isReadyCB(entry) {
  return entry.ready;
}

// ---------------------------------------------------------------------------
// 1. Making a "dish" object
// ---------------------------------------------------------------------------

// Spoonacular gives us two big objects (recipe information + price breakdown).
// We keep only what the game needs. This small object is also what we save in
// Firestore as "today's dish", so it must contain plain data only.
export function makeDish(recipeInfo, priceBreakdown) {
  function toIngredientCB(ingredient) {
    return {
      name: ingredient.name,
      image: ingredient.image ? INGREDIENT_IMAGE_URL + ingredient.image : null,
      price: ingredient.price || 0, // US cents, from Spoonacular
    };
  }
  return {
    id: recipeInfo.id,
    title: recipeInfo.title,
    image: recipeInfo.image || null,
    cuisines: recipeInfo.cuisines || [],
    dishTypes: recipeInfo.dishTypes || [],
    diets: recipeInfo.diets || [],
    readyInMinutes: recipeInfo.readyInMinutes || null,
    summary: stripHtml(recipeInfo.summary || ""),
    sourceUrl: recipeInfo.sourceUrl || recipeInfo.spoonacularSourceUrl || null,
    ingredients: ((priceBreakdown && priceBreakdown.ingredients) || []).map(toIngredientCB),
  };
}

// Spoonacular summaries contain HTML like "<b>pasta</b>". We only want text.
export function stripHtml(html) {
  return html.replace(/<[^>]*>/g, "");
}

// ---------------------------------------------------------------------------
// 2. Dealing the cards
// ---------------------------------------------------------------------------

// Removes duplicate ingredients (Spoonacular sometimes lists "salt" twice).
function uniqueIngredients(ingredients) {
  const seen = {};
  function isNewCB(ingredient) {
    const key = ingredient.name.toLowerCase();
    if (seen[key]) return false;
    seen[key] = true;
    return true;
  }
  return ingredients.filter(isNewCB);
}

// Card price for one ingredient, based on its share of the total cost.
export function ingredientCardPrice(ingredientCents, totalCents) {
  if (!totalCents) return MIN_INGREDIENT_PRICE;
  const raw = (ingredientCents / totalCents) * INGREDIENT_PRICE_POOL;
  const roundedToFive = Math.round(raw / 50) * 50; // whole 50 cents, e.g. $6.50
  return Math.min(MAX_INGREDIENT_PRICE, Math.max(MIN_INGREDIENT_PRICE, roundedToFive));
}

// What a clue card says when it is flipped.
function clueText(kind, dish) {
  if (kind === "cuisine") return dish.cuisines.length ? dish.cuisines.join(", ") : "No specific origin";
  if (kind === "dishType") {
    const group = dishGroup(dishAnswer(dish));
    if (group) return group;
    return dish.dishTypes.length ? dish.dishTypes.slice(0, 2).join(", ") : "Unknown";
  }
  if (kind === "letters") return firstLetterClue(dishAnswer(dish));
  if (kind === "diet") return dish.diets.length ? dish.diets.join(", ") : "No special diet";
  if (kind === "time") return dish.readyInMinutes ? dish.readyInMinutes + " minutes" : "Unknown";
  if (kind === "photo") return ""; // the photo itself is the clue
  return "";
}

// Shuffles a copy of the array. The SAME seed text always gives the SAME
// order, so every player sees today's cards in the same places.
export function seededShuffle(array, seedText) {
  const copy = [...array];
  let seed = hashString(seedText);
  function nextRandom() {
    seed = (seed * 16807) % 2147483647; // simple "Park-Miller" random generator
    return seed / 2147483647;
  }
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(nextRandom() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Builds every card for a dish. Each card:
//   { id, type: "ingredient" | "clue", kind, label, emoji, price, text, image }
export function buildCards(dish, seedText) {
  const ingredients = uniqueIngredients(dish.ingredients);
  function sumCentsCB(sum, ingredient) {
    return sum + ingredient.price;
  }
  const totalCents = ingredients.reduce(sumCentsCB, 0);

  function byPriceDescendingCB(a, b) {
    return b.price - a.price;
  }
  function toIngredientCardCB(ingredient, index) {
    return {
      id: "ing-" + index,
      type: "ingredient",
      kind: "ingredient",
      label: "Ingredient",
      emoji: "?", // the same for all: what it is stays a secret until it is flipped
      price: ingredientCardPrice(ingredient.price, totalCents),
      text: ingredient.name,
      image: ingredient.image,
    };
  }
  const ingredientCards = [...ingredients].sort(byPriceDescendingCB).slice(0, MAX_INGREDIENT_CARDS).map(toIngredientCardCB);

  function toClueCardCB(clue) {
    return {
      id: "clue-" + clue.kind,
      type: "clue",
      kind: clue.kind,
      label: clue.label,
      emoji: clue.emoji,
      price: clue.price,
      text: clueText(clue.kind, dish),
      image: clue.kind === "photo" ? dish.image : null,
    };
  }
  const clueCards = CLUE_CARDS.map(toClueCardCB);

  return seededShuffle([...ingredientCards, ...clueCards], seedText + "-" + dish.id);
}

// ---------------------------------------------------------------------------
// 2b. Everyday names (see "Easy names" in gameRulesModel.js)
// ---------------------------------------------------------------------------

// "Tacos" and "taco" are the same word for us.
function singularCB(word) {
  return word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
}

// "Slow Cooker Thai Red Chicken Curry with Coconut Rice!" -> "Thai Red Chicken Curry"
export function simpleDishName(title) {
  const main = (title || "")
    .replace(/\(.*?\)/g, " ") // "(Gluten Free)"
    .split(/:| - | – | \| /)[0]; // "Tikka Masala: Indian takeout at home"
  // "... with Coconut Rice" goes, unless only one word is left ("Pasta with Tuna" stays)
  const beforeWith = main.split(/\b(?:with|over|served|topped|on a bed)\b/i)[0];
  const head = (normalizeTitle(beforeWith).includes(" ") ? beforeWith : main).replace(
    /\b([a-z]+)['’]s\b/gi, // "Jean's Seafood Gumbo" -> "Seafood Gumbo"
    function ownerCB(whole, owner) {
      return KEEP_BEFORE_APOSTROPHE.includes(owner.toLowerCase()) ? owner : " ";
    },
  );
  let text = " " + normalizeTitle(head) + " ";
  function dropPhraseCB(phrase) {
    text = text.split(" " + phrase + " ").join(" ");
  }
  METHOD_PHRASES.forEach(dropPhraseCB);
  function keepWordCB(word) {
    return word && !DESCRIBING_WORDS.includes(word);
  }
  const words = text.split(" ").filter(keepWordCB);
  while (words.length && ["and", "or", "in", "of", "on"].includes(words[0])) words.shift();
  while (words.length && ["and", "or", "in", "of", "on"].includes(words[words.length - 1])) words.pop();
  if (words.length === 0) return title || "";
  function capitalCB(word) {
    if (["and", "with", "in", "of"].includes(word)) return word;
    return word[0].toUpperCase() + word.slice(1);
  }
  return words.map(capitalCB).join(" ");
}

// The ANSWER for a dish ({ id, title }): the hand-checked name from
// dishAnswersModel.js, or for newer dishes the automatic simpleDishName.
export function dishAnswer(entry) {
  return DISH_ANSWERS[entry.id] || simpleDishName(entry.title);
}

// The answer of a finished game (a history entry has dishId + the recipe title).
export function historyAnswer(entry) {
  return dishAnswer({ id: entry.dishId, title: entry.title });
}

// The best-known kind of dish in an everyday name: { group: "Curry", phrase: "tikka masala" }
// (the longest phrase wins, so "fried rice" beats "rice"). null if none.
export function findDishFamily(name) {
  const words = normalizeTitle(name).split(" ").map(singularCB);
  const joined = " " + words.join(" ") + " ";
  let best = null;
  Object.keys(DISH_FAMILIES).forEach(function groupCB(group) {
    DISH_FAMILIES[group].forEach(function phraseCB(phrase) {
      const singular = phrase.split(" ").map(singularCB).join(" ");
      if (joined.includes(" " + singular + " ") && (!best || singular.length > best.phrase.length)) {
        best = { group, phrase: singular };
      }
    });
  });
  return best;
}

// A dish we can fairly ask for: a short everyday name of a well-known kind of dish.
export function isSimpleDish(title) {
  const wordCount = simpleDishName(title).split(" ").length;
  return wordCount <= SIMPLE_NAME_MAX_WORDS && findDishFamily(simpleDishName(title)) !== null;
}

// What the "Dish type" clue shows for an everyday name: the kind of dish
// ("Curry"), else the main ingredient ("Chicken dish"), else null.
export function dishGroup(name) {
  const family = findDishFamily(name);
  if (family) return family.group;
  const words = normalizeTitle(name).split(" ").map(singularCB);
  function inNameCB(group) {
    return MAIN_INGREDIENT_GROUPS[group].map(singularCB).some(function wordCB(word) {
      return words.includes(word);
    });
  }
  return Object.keys(MAIN_INGREDIENT_GROUPS).find(inNameCB) || null;
}

// The "First letter" clue: "Chicken Tikka Masala" -> "C… · 3 words"
export function firstLetterClue(name) {
  return name[0].toUpperCase() + "… · " + plural(name.split(" ").length, "word");
}

// ---------------------------------------------------------------------------
// 3. Money, guesses and the end of a game
// ---------------------------------------------------------------------------

// "Spaghetti Carbonara!" -> "spaghetti carbonara"
export function normalizeTitle(text) {
  return (text || "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// "Piña" -> "Pina", so it can be typed on any keyboard
export function plainLetters(text) {
  return (text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// Guess-box suggestions, from the first letter: every name that has all the
// typed words in it. One letter must START a word ("c" gives "Chicken Curry",
// not "Tacos"). Names that begin with what you typed come first, then A to Z.
// names: [{ id, title }]. No duplicates.
export function suggestNames(names, typedText) {
  const typed = normalizeTitle(plainLetters(typedText));
  if (!typed) return [];
  const words = typed.split(" ");
  const seenTitles = {};
  function toSearchableCB(name) {
    const search = normalizeTitle(plainLetters(name.title));
    return { name: { id: name.id, title: name.title }, search, first: search.startsWith(typed) };
  }
  function matchesCB(item) {
    if (seenTitles[item.search]) return false;
    function inTitleCB(word) {
      return word.length === 1 ? (" " + item.search).includes(" " + word) : item.search.includes(word);
    }
    if (!words.every(inTitleCB)) return false;
    seenTitles[item.search] = true;
    return true;
  }
  function byRelevanceCB(a, b) {
    return b.first - a.first || a.search.localeCompare(b.search);
  }
  function toNameCB(item) {
    return item.name;
  }
  return names.map(toSearchableCB).filter(matchesCB).sort(byRelevanceCB).map(toNameCB);
}

// The same for dishes: their EVERYDAY names (dishAnswer), so 20 different
// "... Chicken Curry" recipes show up once.
export function suggestDishNames(names, typedText) {
  function toEverydayCB(name) {
    return { id: name.id, title: dishAnswer(name) };
  }
  return suggestNames(names.map(toEverydayCB), typedText);
}

// Words that don't change WHICH dish it is. "Easy Homemade Chicken Curry"
// and "chicken curry" are the same answer.
const FILLER_WORDS = [
  "a",
  "an",
  "the",
  "and",
  "with",
  "in",
  "of",
  "on",
  "my",
  "best",
  "easy",
  "quick",
  "simple",
  "homemade",
  "classic",
  "perfect",
  "delicious",
  "healthy",
  "authentic",
  "traditional",
  "recipe",
  "style",
];

// The words that matter, in a fixed order, so that typos and word order can
// be compared. "The Best Spaghetti Carbonara!" -> "carbonara spaghetti"
// (a final "s" is dropped from each word, so "tacos" = "taco").
export function coreTitle(text) {
  function isUsefulCB(word) {
    return !FILLER_WORDS.includes(word);
  }
  return normalizeTitle(text).split(" ").filter(isUsefulCB).map(singularCB).sort().join(" ");
}

// How many single-letter changes (add, remove, swap one letter) turn a into b.
// "carbonara" -> "carbonnara" is 1. (The classic "Levenshtein distance".)
export function editDistance(a, b) {
  let previousRow = [];
  for (let j = 0; j <= b.length; j++) previousRow.push(j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const change = a[i - 1] === b[j - 1] ? 0 : 1;
      row.push(Math.min(previousRow[j] + 1, row[j - 1] + 1, previousRow[j - 1] + change));
    }
    previousRow = row;
  }
  return previousRow[b.length];
}

// Do two cores match, allowing about one typo for every 6 letters (at most 3)?
export function closeEnough(guessCore, dishCore) {
  if (!guessCore || !dishCore) return false;
  const allowedTypos = Math.min(3, Math.floor(dishCore.length / 6));
  return editDistance(guessCore, dishCore) <= allowedTypos;
}

// Is this guessed word one of the name's words (a typo allowed in long words)?
function wordInNameCB(nameWords) {
  return function inNameCB(word) {
    function sameCB(nameWord) {
      return nameWord === word || (word.length >= 5 && editDistance(nameWord, word) <= 1);
    }
    return nameWords.some(sameCB);
  };
}

// A guess is { text, recipeId } (recipeId is set when the text came from the
// autocomplete list). It is correct if:
//   - the id matches, or
//   - it is the full title or the everyday name (simpleDishName), once filler
//     words, word order and small typos are ignored, or
//   - it names the dish well enough: every guessed word is in the everyday
//     name, the kind of dish is in it, and it has at least 2 words (or the
//     whole name). "chicken curry" counts for "Thai Red Chicken Curry", but
//     "curry" alone or "beef curry" don't.
export function isCorrectGuess(guess, dish) {
  if (guess.recipeId && guess.recipeId === dish.id) return true;
  if (normalizeTitle(guess.text) === normalizeTitle(dish.title)) return true;
  const guessCore = coreTitle(guess.text);
  const simpleName = dishAnswer(dish);
  if (closeEnough(guessCore, coreTitle(dish.title)) || closeEnough(guessCore, coreTitle(simpleName))) return true;

  const family = findDishFamily(simpleName);
  const guessWords = guessCore.split(" ").filter(Boolean);
  const nameWords = coreTitle(simpleName).split(" ");
  if (!family || guessWords.length < Math.min(2, nameWords.length)) return false;
  const familyWords = family.phrase.split(" ");
  return guessWords.every(wordInNameCB(nameWords)) && familyWords.every(wordInNameCB(guessWords));
}

// Money left = start budget + spin bonus - what the flipped cards cost -
// wrong guess penalties. paidPrices remembers what was REALLY paid for a card
// (less than its price if a spin discount was used); other cards cost their price.
export function computeBalance(cards, flippedIds, guesses, bonusMoney = 0, paidPrices = {}) {
  function isFlippedCB(card) {
    return flippedIds.includes(card.id);
  }
  function sumPriceCB(sum, card) {
    return sum + (paidPrices[card.id] ?? card.price);
  }
  const spent = cards.filter(isFlippedCB).reduce(sumPriceCB, 0);
  const penalties = guesses.filter(isWrongCB).length * WRONG_GUESS_PENALTY;
  return START_BUDGET + bonusMoney - spent - penalties;
}

// A price with a discount in percent, in whole cents: (1000, 50) -> 500
export function discountedPrice(price, percent) {
  return Math.round((price * (100 - percent)) / 100);
}

// Which price colour a price gets: 0 (cheapest) to 4 (most expensive).
export function priceLevel(cents) {
  function isReachedCB(step) {
    return cents >= step;
  }
  return PRICE_STEPS.filter(isReachedCB).length;
}

// The texts under the price colours: ["Under $4", "$4+", "$7+", "$12+", "$25+"]
export function priceScaleTexts() {
  function toTextCB(step) {
    return formatMoney(step) + "+";
  }
  return ["Under " + formatMoney(PRICE_STEPS[0]), ...PRICE_STEPS.map(toTextCB)];
}

// The daily spin: which slice of SPIN_REWARDS a random number from 0 up to 1
// (Math.random()) lands on. The number is a parameter so tests can choose it.
export function pickSpinReward(randomNumber) {
  const index = Math.floor(randomNumber * SPIN_REWARDS.length);
  return SPIN_REWARDS[Math.min(Math.max(index, 0), SPIN_REWARDS.length - 1)];
}

// How much a wheel "shield" or "curse" changes the wrong-guess penalties.
// Shields and curses from the daily bonus. effects = [{ kind: "shield" |
// "curse", after: wrong guesses made before it was drawn }], oldest first.
// They queue up: each one takes the next wrong guess after it was drawn that
// an earlier one hasn't taken. A shield gives that guess's penalty back (+),
// a curse charges it twice (-). So shield + curse = the next wrong guess is
// free and the one after costs double.
// Returns { change: cents to add to the balance, used: [true/false per
//           effect], next: the kind waiting for the next wrong guess or null }
export function guessEffectsState(guesses, effects) {
  const wrong = guesses.filter(isWrongCB).length;
  let taken = 0; // the last wrong guess (1, 2, ...) an effect has taken
  let change = 0;
  let next = null;
  const used = effects.map(function useCB(effect) {
    const target = Math.max(effect.after, taken) + 1;
    taken = target;
    if (target <= wrong) {
      change += effect.kind === "shield" ? WRONG_GUESS_PENALTY : -WRONG_GUESS_PENALTY;
      return true;
    }
    if (!next && target === wrong + 1) next = effect.kind;
    return false;
  });
  return { change, used, next };
}

// The card lottery for a price prize (free / half / double): a light hops over
// the face-down cards and stops on the card the model already picked.
// Returns the card ids it visits, in order; the last one is always targetId.
// No card is lit twice in a row, and the hop just before the end is never the
// target (so it "almost" stops one card early).
export const LOTTERY_HOPS = 22;
export function lotteryPath(cardIds, targetId, random = Math.random) {
  if (cardIds.length < 2) return [targetId, targetId, targetId]; // nothing to choose: just blink it
  const path = [];
  let previous = null;
  for (let hop = 0; hop < LOTTERY_HOPS - 1; hop++) {
    const nearEnd = hop === LOTTERY_HOPS - 2;
    function allowedCB(id) {
      return id !== previous && !(nearEnd && id === targetId);
    }
    const choices = cardIds.filter(allowedCB);
    const pick = choices.length ? choices[Math.floor(random() * choices.length)] : targetId;
    path.push(pick);
    previous = pick;
  }
  path.push(targetId);
  return path;
}
// How long (ms) the light stays on hop number "hop" of "hops": fast at first,
// then slowing down a lot towards the end, like a wheel running out of speed.
export function lotteryHopMs(hop, hops) {
  const progress = hops > 1 ? hop / (hops - 1) : 1;
  return Math.round(45 + 470 * Math.pow(progress, 2.8));
}

// Today's mystery tile: { cardId, kind: "scratch" | "cookie" }, or null with
// no cards. The same seed text (the day) always gives the same tile, so a
// reload can't move it. Never the blurred photo (its back is the photo, with
// no room for the bonus mark) or the Origin card (some dishes have none).
export function pickMysteryTile(cards, seedText) {
  function allowedCB(card) {
    return card.kind !== "photo" && card.kind !== "cuisine";
  }
  const candidates = cards.filter(allowedCB);
  if (!candidates.length) return null;
  const card = seededShuffle(candidates, seedText + "/mystery")[0];
  const kind = MYSTERY_KINDS[hashString(seedText + "/mystery-kind") % MYSTERY_KINDS.length];
  return { cardId: card.id, kind };
}

// Daily bonus draws allowed today: 1, or 2 with a streak of STREAK_FOR_EXTRA_SPIN days.
export function spinsPerDay(streak) {
  return streak >= STREAK_FOR_EXTRA_SPIN ? 2 : 1;
}

// The reward with this id, or null (no spin yet).
export function findSpinReward(rewardId) {
  function sameIdCB(reward) {
    return reward.id === rewardId;
  }
  return SPIN_REWARDS.find(sameIdCB) || null;
}

// "playing" | "won" | "lost"
export function computeStatus(balance, guesses, gaveUp) {
  if (guesses.some(isCorrectCB)) return "won";
  if (gaveUp || balance <= 0) return "lost";
  return "playing";
}

// The text players paste to friends, e.g.
//   Foodini 2026-11-25 🍝 $64.50 left
//   🥕🥕🟦❌✅
export function makeShareText(game, balance, status) {
  function cardEmojiCB(cardId) {
    return cardId.startsWith("ing-") ? "🥕" : "🟦";
  }
  function guessEmojiCB(guess) {
    return guess.correct ? "✅" : "❌";
  }
  // We show flips first, then guesses (we don't store the exact order).
  const row = game.flippedIds.map(cardEmojiCB).join("") + game.guesses.map(guessEmojiCB).join("");
  const headline = status === "won" ? "🍝 " + formatMoney(balance) + " left" : "😵 didn't get it";
  const name = game.mode === "daily" ? "Foodini " + game.dateKey : "Foodini free play";
  return name + " " + headline + "\n" + row;
}

// ---------------------------------------------------------------------------
// 4. Statistics from the history list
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
// 5. Data for the charts on the Stats page (recharts wants arrays of objects)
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

// Picks a random PLAYABLE dish from our database list (see dishCacheService.js)
// that is not in excludeIds and matches the filters ({ cuisine, diet }, ""
// means any). Used for the daily dish (excludeIds = old daily dishes) and free
// play (excludeIds = dishes you played). randomNumber is Math.random(), passed
// in so tests can choose it. Returns null when nothing fits.
// usedAnswers: answers that were already played. Two different recipes can
// both be "Roast Chicken", so leaving out only the ids would let the same
// answer come back. (Ignored when nothing else is left.)
export function pickDish(list, excludeIds, filters, randomNumber, usedAnswers = []) {
  function matchesDietCB(diet) {
    return diet.includes(filters.diet); // "lacto ovo vegetarian" matches "vegetarian"
  }
  function fitsCB(entry) {
    if (!entry.ready || excludeIds.includes(entry.id)) return false;
    if (filters.cuisine && !(entry.cuisines || []).includes(filters.cuisine)) return false;
    if (filters.diet && !(entry.diets || []).some(matchesDietCB)) return false;
    return true;
  }
  const candidates = list.filter(fitsCB);
  if (candidates.length === 0) return null;
  // Hand-checked dishes first (dishAnswersModel.js), then dishes whose
  // automatic everyday name is easy, and the rest only when nothing else fits.
  // Dropped dishes are never picked.
  function keptCB(entry) {
    return !DROPPED_DISHES.includes(entry.id);
  }
  function checkedCB(entry) {
    return Boolean(DISH_ANSWERS[entry.id]);
  }
  function simpleCB(entry) {
    return isSimpleDish(entry.title);
  }
  function newAnswerCB(entry) {
    return !usedAnswers.includes(dishAnswer(entry));
  }
  const allKept = candidates.filter(keptCB);
  const fresh = allKept.filter(newAnswerCB);
  const kept = fresh.length ? fresh : allKept;
  const checked = kept.filter(checkedCB);
  const simple = kept.filter(simpleCB);
  const pool = checked.length ? checked : simple.length ? simple : kept.length ? kept : candidates;
  return pool[Math.floor(randomNumber * pool.length)];
}
