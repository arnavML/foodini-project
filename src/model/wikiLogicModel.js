// wikiLogicModel.js
// -----------------------------------------------------------------------------
// The WIKIPEDIA CLUE as pure functions (no fetching here, that is
// services/wikipediaService.js). This is where our two APIs meet: Spoonacular
// gives the dish and its ingredients, Wikipedia gives the text about it.
//
//   articleTitlesFor(dish)       -> which pages to ask for, best one first
//   looksLikeFood(article)       -> is the page we got really about food?
//   articleClue(dish, article)   -> the first sentences, with the answer hidden
// -----------------------------------------------------------------------------
import { dishAnswer, findDishFamily, editDistance } from "./gameLogicModel.js";
import { DISH_ARTICLES } from "./dishArticlesModel.js";

const CLUE_MIN_LENGTH = 130; // stop at the first sentence that ends after this many letters ...
const CLUE_MAX_LENGTH = 300; // ... and never show more than this
const HIDDEN = "•••"; // always 3 dots, so the length gives nothing away

// Words of an answer or page title that are fine to show.
const HARMLESS_WORDS = ["and", "with", "the", "food", "dish", "cuisine", "cooking", "con", "all", "alle"];

// The page made for an answer in the hand-checked list, else the answer itself.
function checkedTitle(answer) {
  function hasAnswerCB(title) {
    return DISH_ARTICLES[title].includes(answer);
  }
  return Object.keys(DISH_ARTICLES).find(hasAnswerCB) || answer;
}

// "Turkey Goulash" -> ["Goulash", "goulash"]. The second title (the kind of
// dish) is only used when the first page doesn't exist, which can happen for
// new dishes that nobody has checked by hand yet.
export function articleTitlesFor(dish) {
  const answer = dishAnswer(dish);
  const family = findDishFamily(answer);
  const titles = [checkedTitle(answer)];
  if (family) titles.push(family.phrase);
  return titles;
}

// Guards against pages that only share the name (a film called "Tortilla Soup").
export function looksLikeFood(article) {
  if (/\b(film|album|song|band|series|novel|video game)\b/i.test(article.description)) return false;
  const text = article.description + " " + article.text.slice(0, 600);
  return /\b(dish|food|cuisine|cook|soup|stew|sauce|meat|fish|vegetable|fruit|plant|bread|pasta|cheese|ingredient|culinary|eat|eaten|edible|beef|pork|sausage|poultry|rice|noodle|spice|herb|curry|squash|chil[ie]|pepper|sandwich|salad|seafood|recipe)/i.test(text);
}

// "Crêpes" -> "crepes": lower case without accents, so words can be compared.
function plainWord(word) {
  return word
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}
// "grilled", "grilling", "grills" -> "grill"
function stem(word) {
  const one = word.replace(/s$/, "");
  return one.length > 5 ? one.replace(/(ing|ed)$/, "") : one;
}

// Replaces every word of the answer and of the page title with dots.
export function hideWords(text, names) {
  function toWordsCB(name) {
    return plainWord(name).split(/[^a-z]+/);
  }
  function worthHidingCB(word) {
    return word.length >= 3 && !HARMLESS_WORDS.includes(word);
  }
  const secrets = names.flatMap(toWordsCB).filter(worthHidingCB).map(stem);
  function hideCB(word) {
    const plain = stem(plainWord(word));
    function sameCB(secret) {
      if (plain === secret) return true;
      // "cheeseburger" gives "burger" away; "paneer"/"panir" are one word
      if (secret.length >= 5 && plain.includes(secret)) return true;
      return secret.length >= 6 && editDistance(plain, secret) <= 1;
    }
    return secrets.some(sameCB) ? HIDDEN : word;
  }
  return text.replace(/\p{L}+/gu, hideCB).replace(/•••(?:[ -]•••)+/g, HIDDEN);
}

// Drops "(...)" (mostly pronunciation), also brackets inside brackets.
function withoutBrackets(text) {
  let before = "";
  let after = text;
  while (before !== after) {
    before = after;
    after = after.replace(/\s*\([^()]*\)/g, "");
  }
  return after;
}

// Other spellings give the answer away (", sometimes romanised as bi bim bap,"),
// and so does how to pronounce it ("English: /ˌroʊɡən ˈdʒɒʃ/").
function withoutOtherSpellings(text) {
  return text
    .replace(/;?\s*(English:\s*)?\/[^/]*[ˈˌəɪʊɔ][^/]*\/\)?/g, "")
    .replace(/,? (also|sometimes|alternatively) (known|spelled|spelt|called|romani[sz]ed|transcribed|anglici[sz]ed|written)[^,;.]*(?:,(?= (?:is|are|was|were|consists|refers)\b)|(?=[,;.]))/g, "")
    .replace(/,,/g, ",");
}

// The first sentence or two of a text, at most CLUE_MAX_LENGTH letters.
export function firstSentences(text) {
  const clean = withoutOtherSpellings(withoutBrackets(text))
    .replace(/\s+/g, " ")
    .replace(/ ([,.;])/g, "$1")
    .trim();
  const sentences = clean.split(/(?<=[a-z0-9”"')][.!?]) (?=[A-Z])/);
  let result = "";
  for (const sentence of sentences) {
    if (result && (result.length >= CLUE_MIN_LENGTH || result.length + sentence.length > CLUE_MAX_LENGTH)) break;
    result = (result + " " + sentence).trim();
  }
  if (result.length <= CLUE_MAX_LENGTH) return result;
  return result.slice(0, result.lastIndexOf(" ", CLUE_MAX_LENGTH)) + " …";
}

// What the Wikipedia card reveals.
export function articleClue(dish, article) {
  return hideWords(firstSentences(article.text), [dishAnswer(dish), article.title, ...article.lookedUp]);
}
