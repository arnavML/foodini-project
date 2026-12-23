// drinkLogicModel.js
// Main contributor: Radoa Ahmed
// -----------------------------------------------------------------------------
// The rules of the DRINK CHALLENGE as pure functions. It is the same game as
// the daily dish (same board, money and guess box, see FoodiniModel.js) with a
// drink instead. Only what is different is here: which drink it is today, its
// cards, and when a guess is right. Solving it unlocks the free pizza spin.
// -----------------------------------------------------------------------------
import { DRINKS } from "./drinkListModel.js";
import { DRINK_CLUE_CARDS, DRINK_INGREDIENT_PRICES } from "./gameRulesModel.js";
import { closeEnough, coreTitle, firstLetterClue, plainLetters, suggestNames } from "./dishNameModel.js";
import { seededShuffle } from "./gameLogicModel.js";

// All drinks in a mixed order. The seed is a fixed text, so the order is the same
// for every player and never changes.
const DRINK_ORDER = seededShuffle(DRINKS, "foodini drinks");

// Today's drink, the same for everyone: the days walk through the shuffled
// list, so no drink comes back before all the others have had their day.
export function drinkOfDay(dateKey) {
  const dayNumber = Math.round(Date.parse(dateKey + "T00:00:00Z") / 86400000);
  return DRINK_ORDER[dayNumber % DRINK_ORDER.length];
}

// What a clue card says once it is flipped.
function clueText(kind, drink) {
  if (kind === "glass") return drink.glass;
  if (kind === "alcohol") return drink.alcoholic ? "With alcohol" : "No alcohol";
  if (kind === "letters") return firstLetterClue(drink.title);
  return ""; // the photo is its own clue
}

// The cards of a drink, in the same form as buildCards makes them for a dish.
// The API has no prices, but it lists the ingredient that matters most first,
// so the first ones cost the most.
export function buildDrinkCards(drink, seedText) {
  function toIngredientCardCB(ingredient, index) {
    return {
      id: "ing-" + index,
      type: "ingredient",
      kind: "ingredient",
      label: "Ingredient",
      emoji: "📝",
      price: DRINK_INGREDIENT_PRICES[index],
      text: ingredient.name,
      image: ingredient.image,
    };
  }
  function toClueCardCB(clue) {
    return { ...clue, id: "clue-" + clue.kind, type: "clue", text: clueText(clue.kind, drink), image: clue.kind === "photo" ? drink.image : null };
  }
  const ingredientCards = drink.ingredients.slice(0, DRINK_INGREDIENT_PRICES.length).map(toIngredientCardCB);
  return seededShuffle([...ingredientCards, ...DRINK_CLUE_CARDS.map(toClueCardCB)], seedText + "-" + drink.id);
}

// Right if it is the drink's name or one of its other names. Small typos are
// fine, as long as it isn't exactly another drink of the list.
export function isCorrectDrink(guess, drink) {
  if (guess.recipeId) return guess.recipeId === drink.id;
  const typed = coreTitle(plainLetters(guess.text));
  function namesOf(entry) {
    return [entry.name, ...(entry.also || [])].map(plainLetters).map(coreTitle);
  }
  function sameIdCB(entry) {
    return entry.id === drink.id;
  }
  function isExactlyCB(entry) {
    return namesOf(entry).includes(typed);
  }
  function closeCB(name) {
    return closeEnough(typed, name);
  }
  const exact = DRINKS.find(isExactlyCB);
  if (exact) return exact.id === drink.id;
  return namesOf(DRINKS.find(sameIdCB) || { name: drink.title }).some(closeCB);
}

// Names for the guess box: [{ id, title }]
export function suggestDrinks(typedText) {
  function toNameCB(entry) {
    return { id: entry.id, title: entry.name };
  }
  return suggestNames(DRINKS.map(toNameCB), typedText);
}
