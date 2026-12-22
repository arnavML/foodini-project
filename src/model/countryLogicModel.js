// countryLogicModel.js
// -----------------------------------------------------------------------------
// COUNTRIES as pure functions (no fetching here, that is
// services/countryService.js). This is where our two APIs meet: Spoonacular
// gives the dish and its kitchen, the countries API gives the flag, the facts
// and the position on the map.
//
//   countryCodeOf(dish)      -> "HU", the dish's home country
//   guessCountryCode(...)    -> the home country of what somebody typed
//   guessHint(...)           -> "1,340 km ↗": how far a wrong guess is off
//   makeFlagCollection(...)  -> the flags on the Stats page
//
// "countries" is always what countryService gives: { HU: { code, name, flag,
// capital, population, languages, lat, lng }, ... }
// -----------------------------------------------------------------------------
import { dishAnswer, findDishFamily, coreTitle, editDistance } from "./gameLogicModel.js";
import { DISH_COUNTRIES, CUISINE_COUNTRIES, COMMON_GUESSES } from "./dishCountriesModel.js";

// { HU: ["Goulash"], ... } -> { "goulash": "HU", ... } (names without filler words)
function toCodesByName(list) {
  const codes = {};
  Object.keys(list).forEach(function countryCB(code) {
    list[code].forEach(function nameCB(name) {
      codes[coreTitle(name)] = code;
    });
  });
  return codes;
}
const CODE_OF_ANSWER = toCodesByName(DISH_COUNTRIES);
const CODE_OF_GUESS = { ...toCodesByName(COMMON_GUESSES), ...CODE_OF_ANSWER };

// Every country you can collect a flag of.
export const COLLECTIBLE_CODES = [...new Set([...Object.keys(DISH_COUNTRIES), ...Object.values(CUISINE_COUNTRIES)])];

// The home country of a dish ({ id, title, cuisines }), or null if it has none:
// first our checked list, then the first kitchen Spoonacular names that is a country.
export function countryCodeOf(dish) {
  const checked = CODE_OF_ANSWER[coreTitle(dishAnswer(dish))];
  if (checked) return checked;
  function isCountryCB(cuisine) {
    return Boolean(CUISINE_COUNTRIES[cuisine]);
  }
  const cuisine = (dish.cuisines || []).find(isCountryCB);
  return cuisine ? CUISINE_COUNTRIES[cuisine] : null;
}

// The home country of a guess ({ text, recipeId }), or null. names = the dish
// list. A clicked suggestion has an id; typed text is looked up by name, and
// "beef lasagna" still counts as lasagna.
export function guessCountryCode(guess, names) {
  function sameIdCB(entry) {
    return entry.id === guess.recipeId;
  }
  const picked = guess.recipeId ? names.find(sameIdCB) : null;
  if (picked) return countryCodeOf(picked);
  const core = coreTitle(guess.text);
  if (CODE_OF_GUESS[core]) return CODE_OF_GUESS[core];
  function sameNameCB(entry) {
    return coreTitle(dishAnswer(entry)) === core;
  }
  const typed = names.find(sameNameCB);
  if (typed) return countryCodeOf(typed);
  // one typo is fine in longer names: "spagetti"
  function almostSameCB(name) {
    return core.length >= 6 && editDistance(name, core) <= 1;
  }
  const almost = Object.keys(CODE_OF_GUESS).find(almostSameCB);
  if (almost) return CODE_OF_GUESS[almost];
  const family = findDishFamily(guess.text);
  return (family && CODE_OF_GUESS[coreTitle(family.phrase)]) || null;
}

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

// Kilometres between two countries' centres, along the globe (the "haversine" formula).
export function distanceKm(from, to) {
  const dLat = toRadians(to.lat - from.lat);
  const dLng = toRadians(to.lng - from.lng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(from.lat)) * Math.cos(toRadians(to.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(a)));
}

// Which way to go on a map, as one of 8 arrows.
const ARROWS = ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"];
export function directionArrow(from, to) {
  let dLng = to.lng - from.lng;
  if (dLng > 180) dLng -= 360; // the short way around the globe
  if (dLng < -180) dLng += 360;
  const x = dLng * Math.cos(toRadians((from.lat + to.lat) / 2)); // degrees are narrower near the poles
  const degrees = (Math.atan2(x, to.lat - from.lat) * 180) / Math.PI; // 0 = north, 90 = east
  return ARROWS[Math.round((degrees + 360) / 45) % 8];
}

// What a wrong guess teaches you: { flag, country, text, same }, or null while
// the countries load.
export function guessHint(guessCode, dishCode, countries) {
  if (!countries) return null;
  const from = countries[guessCode];
  const to = countries[dishCode];
  const base = { flag: from ? from.flag : null, country: from ? from.name : "", same: false };
  if (!to) return { ...base, text: "Dish has no home country" };
  if (!from) return { ...base, text: "No country for this guess" };
  if (from.code === to.code) return { ...base, text: "Right country!", same: true };
  return { ...base, text: distanceKm(from, to).toLocaleString("en-US") + " km " + directionArrow(from, to) };
}

// The home country of a finished game (older games didn't save it).
export function historyCountryCode(entry) {
  return entry.country || countryCodeOf({ id: entry.dishId, title: entry.title });
}

// The flags on the Stats page: [{ code, name, flag, count }], the ones you
// have first (count = dishes you solved from there, 0 = not collected yet).
export function makeFlagCollection(history, countries) {
  const counts = {};
  history.forEach(function countCB(entry) {
    const code = entry.won ? historyCountryCode(entry) : null;
    if (code) counts[code] = (counts[code] || 0) + 1;
  });
  function knownCB(code) {
    return Boolean(countries[code]);
  }
  function toFlagCB(code) {
    return { code, name: countries[code].name, flag: countries[code].flag, count: counts[code] || 0 };
  }
  function byCountCB(a, b) {
    return b.count - a.count || a.name.localeCompare(b.name);
  }
  return COLLECTIBLE_CODES.filter(knownCB).map(toFlagCB).sort(byCountCB);
}
