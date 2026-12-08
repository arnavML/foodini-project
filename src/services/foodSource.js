// foodSource.js
// -----------------------------------------------------------------------------
// Everything that talks to SPOONACULAR lives here (like dishSource.js in the
// Dinner Planner lab). Every exported function returns a PROMISE.
//
// We never call api.spoonacular.com from the browser. We call OUR OWN proxy
// at /api/spoonacular/... (same website, so no CORS problem), and the proxy
// adds the secret key on the server:
//   - deployed: a Cloudflare Pages Function, functions/api/spoonacular/[[path]].js
//   - npm run dev: Vite's dev proxy, see vite.config.js
//
// OUR API BUDGET IS SMALL (free key: 50 points/day, 1 request/second).
// So this file is careful:
//   - every request goes through a QUEUE that starts at most one request per
//     ~1.1 seconds (see throttle() below)
//   - a new dish costs only 2 requests: complexSearch with
//     addRecipeInformation=true (gives title, image, cuisines, diets, ...)
//     plus the price breakdown
//   - autocomplete does NOT use the API at all (see dishCacheSource.js)
//
// "Fetch in 2 stages" (from the lectures):
//   stage 1: fetch() gives us a Response (status code + headers)
//   stage 2: response.json() reads the body and turns it into JS objects
// -----------------------------------------------------------------------------
import { makeDish } from "../model/gameLogic.js";
import { hashString } from "../model/dateUtils.js";

// How many popular main courses the daily dish is chosen among.
const DAILY_DISH_POOL = 300;
// Milliseconds between two requests (the free plan allows 1 per second).
const MIN_TIME_BETWEEN_REQUESTS = 1100;

// ---------------------------------------------------------------------------
// The request queue
// ---------------------------------------------------------------------------
// "queueEnd" is a promise that resolves when the previous request is done AND
// the waiting time has passed. Each new request is chained after it, so
// requests run one by one, never faster than the API allows.
let queueEnd = Promise.resolve();

function waitMs(ms) {
  function executorCB(resolve) {
    setTimeout(resolve, ms);
  }
  return new Promise(executorCB);
}

function throttle(makeRequestCB) {
  const requestPromise = queueEnd.then(makeRequestCB);
  function ignoreErrorACB() {} // a failed request must not block the queue
  function pauseACB() {
    return waitMs(MIN_TIME_BETWEEN_REQUESTS);
  }
  queueEnd = requestPromise.catch(ignoreErrorACB).then(pauseACB);
  return requestPromise;
}

// ---------------------------------------------------------------------------
// The one place that calls fetch()
// ---------------------------------------------------------------------------

// Removes empty filters, e.g. { cuisine: "" } -> {}, so the URL stays clean.
function withoutEmptyValues(params) {
  const clean = {};
  function copyIfFilledCB(key) {
    if (params[key] !== "" && params[key] !== null && params[key] !== undefined) clean[key] = params[key];
  }
  Object.keys(params).forEach(copyIfFilledCB);
  return clean;
}

// Stage 2 of fetch. Throwing here makes the promise REJECT, so the error
// ends up in promiseState.error and the SuspenseView shows it.
function gotResponseACB(response) {
  if (response.status === 402) throw new Error("Today's Spoonacular quota is used up. Try again tomorrow!");
  if (response.status !== 200) throw new Error("Spoonacular problem: HTTP " + response.status);
  return response.json();
}

// Our proxy (same website as the app).
const API_BASE = "/api/spoonacular/";

// path is e.g. "recipes/complexSearch"
function spoonacularFetch(path, params) {
  const query = params ? "?" + new URLSearchParams(withoutEmptyValues(params)) : "";
  function doFetchACB() {
    return fetch(API_BASE + path + query, { method: "GET" }).then(gotResponseACB);
  }
  return throttle(doFetchACB);
}

// ---------------------------------------------------------------------------
// Small building blocks (one Spoonacular endpoint each)
// ---------------------------------------------------------------------------

// GET /recipes/complexSearch -> array of results
// (≈ 1 point + 0.01 per result, + 0.025 per result with addRecipeInformation)
export function searchRecipes(params) {
  function keepResultsACB(body) {
    return body.results;
  }
  return spoonacularFetch("recipes/complexSearch", params).then(keepResultsACB);
}

// GET /recipes/{id}/priceBreakdownWidget.json -> { ingredients: [{ name, price, ...}] }  (1 point)
export function getPriceBreakdown(id) {
  return spoonacularFetch("recipes/" + id + "/priceBreakdownWidget.json");
}

// ---------------------------------------------------------------------------
// Bigger helpers the rest of the app uses
// ---------------------------------------------------------------------------

// The search options every "give me a dish" request shares.
// addRecipeInformation gives us title, image, cuisines, diets, ... in the SAME
// request, and fillIngredients gives the ingredient list as a backup.
const DISH_SEARCH_OPTIONS = {
  type: "main course",
  instructionsRequired: true,
  addRecipeInformation: true,
  fillIngredients: true,
  number: 1,
};

// A search result (with recipe information) -> our small "dish" object.
// One extra request: the price breakdown.
function resultToDish(info) {
  function priceFallbackACB() {
    // A few recipes have no price breakdown. Then we still play, using the
    // recipe's ingredient list with equal prices.
    function equalPriceCB(ingredient) {
      return { name: ingredient.name, image: ingredient.image, price: 100 };
    }
    return { ingredients: (info.extendedIngredients || []).map(equalPriceCB) };
  }
  function combineACB(prices) {
    return makeDish(info, prices);
  }
  return getPriceBreakdown(info.id).catch(priceFallbackACB).then(combineACB);
}

function firstResultToDishACB(results) {
  if (!results || results.length === 0) throw new Error("No dish matches these filters. Try other ones!");
  return resultToDish(results[0]);
}

// The dish of the day (2 requests). Same date -> same "offset" in the popular
// list -> same dish for everyone. It is cached in Firestore, so normally only
// the FIRST player of the day triggers this (see dailyDishSource.js).
export function findDailyDish(dateKey) {
  return searchRecipes({
    ...DISH_SEARCH_OPTIONS,
    sort: "popularity",
    offset: hashString(dateKey) % DAILY_DISH_POOL,
  }).then(firstResultToDishACB);
}

// A random dish for Free play (2 requests), optionally filtered.
export function findRandomDish(filters) {
  return searchRecipes({
    ...DISH_SEARCH_OPTIONS,
    sort: "random",
    cuisine: filters.cuisine,
    diet: filters.diet,
  }).then(firstResultToDishACB);
}

// Names of popular main courses for the guess box (1 request, ≈ 2 points).
// Called only when Firestore has no name list yet (see dishCacheSource.js).
export function fetchPopularDishNames() {
  function toNameCB(result) {
    return { id: result.id, title: result.title };
  }
  function toNamesACB(results) {
    return results.map(toNameCB);
  }
  return searchRecipes({ type: "main course", sort: "popularity", number: 100 }).then(toNamesACB);
}
