// dishNameModel.js
// Main contributor: Arnav
// -----------------------------------------------------------------------------
// The NAMES of dishes: the short everyday name of a recipe, the suggestions
// under the guess box, and when a guess is right. Pure functions.
// -----------------------------------------------------------------------------
import { DISH_ANSWERS } from "./dishAnswersModel.js";
import { plural } from "./formatModel.js";
import {
  DESCRIBING_WORDS,
  DISH_FAMILIES,
  KEEP_BEFORE_APOSTROPHE,
  MAIN_INGREDIENT_GROUPS,
  METHOD_PHRASES,
  SIMPLE_NAME_MAX_WORDS,
} from "./gameRulesModel.js";

// "Tacos" and "taco" are the same word for us.
function singularCB(word) {
  return word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
}

// The part of a recipe title that names the dish: no brackets, nothing after
// "Tikka Masala:", and no "with Coconut Rice" (unless only one word would be
// left: "Pasta with Tuna" stays).
function mainPartOf(title) {
  const withoutBrackets = title.replace(/\(.*?\)/g, " ");
  const main = withoutBrackets.split(/:| - | – | \| /)[0];
  const beforeWith = main.split(/\b(?:with|over|served|topped|on a bed)\b/i)[0];
  return normalizeTitle(beforeWith).includes(" ") ? beforeWith : main;
}
// "Jean's Seafood Gumbo" -> "Seafood Gumbo", but "Shepherd's Pie" stays
function withoutOwner(text) {
  function ownerCB(whole, owner) {
    return KEEP_BEFORE_APOSTROPHE.includes(owner.toLowerCase()) ? owner : " ";
  }
  return text.replace(/\b([a-z]+)['’]s\b/gi, ownerCB);
}
const JOINING_WORDS = ["and", "or", "in", "of", "on"]; // these can't start or end a name

// "Slow Cooker Thai Red Chicken Curry with Coconut Rice!" -> "Thai Red Chicken Curry"
export function simpleDishName(title) {
  if (!title) return "";
  let text = " " + normalizeTitle(withoutOwner(mainPartOf(title))) + " ";
  function dropPhraseCB(phrase) {
    text = text.replaceAll(" " + phrase + " ", " "); // "slow cooker", "one pot"...
  }
  METHOD_PHRASES.forEach(dropPhraseCB);
  function keepWordCB(word) {
    return word && !DESCRIBING_WORDS.includes(word); // "easy", "creamy"...
  }
  const words = text.split(" ").filter(keepWordCB);
  while (JOINING_WORDS.includes(words[0])) words.shift();
  while (JOINING_WORDS.includes(words[words.length - 1])) words.pop();
  if (words.length === 0) return title;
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
  for (const group of Object.keys(DISH_FAMILIES)) {
    for (const phrase of DISH_FAMILIES[group]) {
      const singular = phrase.split(" ").map(singularCB).join(" ");
      const found = joined.includes(" " + singular + " ");
      if (found && (!best || singular.length > best.phrase.length)) best = { group, phrase: singular };
    }
  }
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
  function isInNameCB(ingredient) {
    return words.includes(singularCB(ingredient));
  }
  function groupInNameCB(group) {
    return MAIN_INGREDIENT_GROUPS[group].some(isInNameCB);
  }
  return Object.keys(MAIN_INGREDIENT_GROUPS).find(groupInNameCB) || null;
}

// The "First letter" clue: "Chicken Tikka Masala" -> "C… · 3 words"
export function firstLetterClue(name) {
  return name[0].toUpperCase() + "… · " + plural(name.split(" ").length, "word");
}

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

// Is every one of these words in the list? (A typo is fine in long words.)
function allWordsIn(words, list) {
  function isInListCB(word) {
    function sameCB(other) {
      return other === word || (word.length >= 5 && editDistance(other, word) <= 1);
    }
    return list.some(sameCB);
  }
  return words.every(isInListCB);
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
  return allWordsIn(guessWords, nameWords) && allWordsIn(familyWords, guessWords);
}
