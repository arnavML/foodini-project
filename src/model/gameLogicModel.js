// gameLogicModel.js
// Main contributor: Arnav
// -----------------------------------------------------------------------------
// The RULES of Foodini as small "pure" functions: the cards, the money and when
// a game ends. Pure = they only use their parameters and return a result. They
// never fetch, never touch the model, never touch the screen. That makes them easy
// to test (tests/gameLogic.test.js) and easy to explain.
//
// More rules, one subject per file: dishNameModel.js (names and guesses),
// bonusLogicModel.js (wheel, mystery tile), statsLogicModel.js (stats, charts),
// pickDishModel.js (which dish comes next), formatModel.js (writing money and dates).
// -----------------------------------------------------------------------------
import { hashString } from "./dateModel.js";
import { dishAnswer, dishGroup, firstLetterClue } from "./dishNameModel.js";
import { formatMoney } from "./formatModel.js";
import {
  CLUE_CARDS,
  INGREDIENT_PRICE_POOL,
  MAX_INGREDIENT_CARDS,
  MAX_INGREDIENT_PRICE,
  MIN_INGREDIENT_PRICE,
  PRICE_STEPS,
  START_BUDGET,
  WRONG_GUESS_PENALTY,
} from "./gameRulesModel.js";

const INGREDIENT_IMAGE_URL = "https://spoonacular.com/cdn/ingredients_100x100/";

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
      emoji: "📝", // the same for all: what it is stays a secret until it is flipped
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
// 3. Money, guesses and the end of a game
// ---------------------------------------------------------------------------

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
