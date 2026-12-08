// gameLogic.js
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
  MIN_INGREDIENT_PRICE,
  MAX_INGREDIENT_PRICE,
  CLUE_CARDS,
} from "./gameRules.js";
import { hashString, previousDateKey } from "./dateUtils.js";

const INGREDIENT_IMAGE_URL = "https://spoonacular.com/cdn/ingredients_100x100/";

// ---------------------------------------------------------------------------
// 0. Showing money
// ---------------------------------------------------------------------------

// All money is stored in cents (see gameRules.js).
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
  if (kind === "dishType") return dish.dishTypes.length ? dish.dishTypes.slice(0, 2).join(", ") : "Unknown";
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
      emoji: "🥕",
      price: ingredientCardPrice(ingredient.price, totalCents),
      text: ingredient.name,
      image: ingredient.image,
    };
  }
  const ingredientCards = [...ingredients]
    .sort(byPriceDescendingCB)
    .slice(0, MAX_INGREDIENT_CARDS)
    .map(toIngredientCardCB);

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

// Guess-box suggestions: names that contain EVERY typed word.
// names: [{ id, title }]. Returns at most "max" names, no duplicates.
export function suggestDishNames(names, typedText, max) {
  const words = normalizeTitle(typedText).split(" ").filter(Boolean);
  if (words.length === 0 || normalizeTitle(typedText).length < 2) return [];
  const seenTitles = {};
  function matchesCB(name) {
    const title = normalizeTitle(name.title);
    if (seenTitles[title]) return false;
    function inTitleCB(word) {
      return title.includes(word);
    }
    if (!words.every(inTitleCB)) return false;
    seenTitles[title] = true;
    return true;
  }
  function byTitleCB(a, b) {
    return a.title.localeCompare(b.title);
  }
  return names.filter(matchesCB).sort(byTitleCB).slice(0, max);
}

// A guess is { text, recipeId } (recipeId is set when picked from the
// autocomplete list). Correct if the id matches OR the names match.
export function isCorrectGuess(guess, dish) {
  if (guess.recipeId && guess.recipeId === dish.id) return true;
  return normalizeTitle(guess.text) === normalizeTitle(dish.title);
}

// Money left = start budget - prices of flipped cards - wrong guess penalties.
export function computeBalance(cards, flippedIds, guesses) {
  function isFlippedCB(card) {
    return flippedIds.includes(card.id);
  }
  function sumPriceCB(sum, card) {
    return sum + card.price;
  }
  function isWrongCB(guess) {
    return !guess.correct;
  }
  const spent = cards.filter(isFlippedCB).reduce(sumPriceCB, 0);
  const penalties = guesses.filter(isWrongCB).length * WRONG_GUESS_PENALTY;
  return START_BUDGET - spent - penalties;
}

// "playing" | "won" | "lost"
export function computeStatus(balance, guesses, gaveUp) {
  function isCorrectCB(guess) {
    return guess.correct;
  }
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

// How many days in a row (ending today, or yesterday if today isn't played
// yet) the player solved the daily dish.
export function computeStreak(history, today) {
  const wonDays = {};
  function rememberWinCB(entry) {
    if (entry.mode === "daily" && entry.won) wonDays[entry.dateKey] = true;
  }
  history.forEach(rememberWinCB);

  let day = wonDays[today] ? today : previousDateKey(today);
  let streak = 0;
  while (wonDays[day]) {
    streak++;
    day = previousDateKey(day);
  }
  return streak;
}

export function computeStats(history) {
  function isWonCB(entry) {
    return entry.won;
  }
  function sumScoreCB(sum, entry) {
    return sum + entry.score;
  }
  const played = history.length;
  const wonGames = history.filter(isWonCB);
  return {
    played,
    won: wonGames.length,
    winRate: played ? Math.round((wonGames.length / played) * 100) : 0,
    averageScore: wonGames.length ? Math.round(wonGames.reduce(sumScoreCB, 0) / wonGames.length) : 0,
    bestScore: wonGames.length
      ? Math.max(
          ...wonGames.map(function scoreCB(e) {
            return e.score;
          }),
        )
      : 0,
  };
}

// ---------------------------------------------------------------------------
// 5. Data for the charts on the Stats page (recharts wants arrays of objects)
// ---------------------------------------------------------------------------

// Last 14 daily games -> [{ day: "25 Nov", score: 64.5 }, ...] oldest first
// (score in DOLLARS here, because the chart shows it directly)
export function makeScoreChartData(history) {
  function isDailyCB(entry) {
    return entry.mode === "daily";
  }
  function byDateCB(a, b) {
    return a.dateKey < b.dateKey ? -1 : 1;
  }
  function toPointCB(entry) {
    return { day: formatDay(entry.dateKey), score: entry.score / 100 };
  }
  return history.filter(isDailyCB).sort(byDateCB).slice(-14).map(toPointCB);
}

export function makeResultChartData(stats) {
  return [
    { name: "Won", value: stats.won },
    { name: "Lost", value: stats.played - stats.won },
  ];
}

// Picks a random PLAYABLE dish from our database list (see dishCacheSource.js)
// that is not in excludeIds and matches the filters ({ cuisine, diet }, ""
// means any). Used for the daily dish (excludeIds = old daily dishes) and free
// play (excludeIds = dishes you played). randomNumber is Math.random(), passed
// in so tests can choose it. Returns null when nothing fits.
export function pickDish(list, excludeIds, filters, randomNumber) {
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
  return candidates[Math.floor(randomNumber * candidates.length)];
}
