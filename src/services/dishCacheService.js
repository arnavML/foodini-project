// dishCacheService.js
// Main contributor: Jima Khadrou
// -----------------------------------------------------------------------------
// OUR OWN DISH DATABASE in Firestore. Playing NEVER calls Spoonacular: the
// daily dish and free play are picked from here. All our API points go into
// making this database bigger, once per day (see buildDishDatabase).
//
// Firestore layout:
//   meta/dishNames -> { names: [entry, ...], searchIndex, infoOffset, lastCollectDay }
//       entry = { id, title, cuisines, diets, ready }
//       One small document with EVERY dish we know. The guess box filters it,
//       and free play / the daily dish pick from it (ready = playable).
//   drafts/{id}    -> { info }          recipe info, waiting for its prices
//   dishes/{id}    -> { dish, savedAt } a finished, playable dish
//
// Building happens in 2 steps, so each step uses the API as little as possible:
//   1. Info: one search gives 100 dishes WITH their info (≈ 4.5 points).
//      They become drafts, and their names go into the list. We work through
//      the searches in DISH_SEARCHES (gameRulesModel.js); searchIndex + infoOffset
//      remember where we are.
//   2. Prices: each draft needs its price breakdown (1 point each). Then it
//      is saved in dishes/{id} and marked ready.
// -----------------------------------------------------------------------------
import { doc, getDoc, setDoc, runTransaction, serverTimestamp } from "firebase/firestore";
import { db } from "./firebaseService.js";
import { fetchDishInfoPage, priceDish } from "./foodService.js";
import { PRICED_DISHES_PER_DAY, INFO_PAGES_PER_DAY, DISH_SEARCHES } from "../model/gameRulesModel.js";

const PAGE_SIZE = 100; // dishes per search page
const MAX_OFFSET = 900; // Spoonacular's limit for one search
const listRef = doc(db, "meta", "dishNames");

// (These functions use async/await: "await" waits for a promise, so the steps
// can be read from top to bottom. An async function returns a promise itself.)

// The list of every dish we know: [{ id, title, cuisines, diets, ready }]
export async function getDishList() {
  const snapshot = await getDoc(listRef);
  return snapshot.exists() ? snapshot.data().names || [] : [];
}

// A playable dish from the database.
export async function getSavedDish(id) {
  const snapshot = await getDoc(doc(db, "dishes", String(id)));
  if (!snapshot.exists()) throw new Error("Dish " + id + " is missing from the database.");
  return snapshot.data().dish;
}

// Some saved dishes have no ingredients (Spoonacular gave none), so their board
// would only have clue cards. This picks a dish, reads it, and picks again
// until it has ingredients. pickCB(rejectedIds) chooses from the list, or
// returns null when nothing is left; then this gives null too.
export async function findDishWithIngredients(pickCB, getDishCB = getSavedDish) {
  const rejectedIds = [];
  let choice = pickCB(rejectedIds);
  while (choice) {
    const dish = await getDishCB(choice.id);
    if (dish.ingredients && dish.ingredients.length > 0) return dish;
    rejectedIds.push(choice.id);
    choice = pickCB(rejectedIds);
  }
  return null;
}

// Saves a finished dish.
export function rememberDish(dish) {
  return setDoc(doc(db, "dishes", String(dish.id)), { dish, savedAt: serverTimestamp() });
}

// Saves the list. extra = other fields of the same document to save with it (where
// the next page is). merge: fields we don't mention stay as they are.
function saveList(list, extra) {
  return setDoc(listRef, { names: list, ...extra }, { merge: true });
}

// Step 1: 100 more dishes with info, from search number searchIndex at offset
// infoOffset. Adds them to the list (or fills in the cuisines/diets of names we
// already had) and saves each as a draft. Gives back where the NEXT page is.
async function addInfoPage(list, where) {
  const infos = await fetchDishInfoPage(DISH_SEARCHES[where.searchIndex], where.infoOffset);
  for (const info of infos) {
    function sameIdCB(entry) {
      return entry.id === info.id;
    }
    const known = list.find(sameIdCB);
    if (known) {
      known.title = info.title;
      known.cuisines = info.cuisines || [];
      known.diets = info.diets || [];
    } else {
      list.push({ id: info.id, title: info.title, cuisines: info.cuisines || [], diets: info.diets || [], ready: false });
    }
  }
  function saveDraftCB(info) {
    return setDoc(doc(db, "drafts", String(info.id)), { info });
  }
  await Promise.all(infos.map(saveDraftCB));

  // This search is used up when it gives less than a full page, or at the
  // offset limit. Then the next page comes from the next search.
  const searchDone = infos.length < PAGE_SIZE || where.infoOffset >= MAX_OFFSET;
  const next = searchDone
    ? { searchIndex: where.searchIndex + 1, infoOffset: 0 }
    : { searchIndex: where.searchIndex, infoOffset: where.infoOffset + PAGE_SIZE };
  await saveList(list, next);
  return next;
}

// Step 2: prices for one entry of the list. Uses no API if the dish is already
// saved. Gives true if it used an API call.
async function makeReady(list, entry) {
  let usedApi = false;
  const saved = await getDoc(doc(db, "dishes", String(entry.id)));
  if (saved.exists()) {
    entry.cuisines = saved.data().dish.cuisines || [];
    entry.diets = saved.data().dish.diets || [];
  } else {
    const draft = await getDoc(doc(db, "drafts", String(entry.id)));
    if (!draft.exists()) return false; // an old name without info: wait for step 1
    const dish = await priceDish(draft.data().info);
    await rememberDish(dish);
    usedApi = true;
  }
  entry.ready = true;
  await saveList(list);
  return usedApi;
}

// Only ONE player a day may build. The first one writes today's date in a
// TRANSACTION (Firestore repeats it if someone else wrote at the same moment),
// and gets the list. Everyone after that gets null.
function claimToday(dateKey) {
  async function transactionCB(transaction) {
    const snapshot = await transaction.get(listRef);
    const data = snapshot.exists() ? snapshot.data() : {};
    if (data.lastCollectDay === dateKey) return null; // someone already did it today
    transaction.set(listRef, { lastCollectDay: dateKey }, { merge: true });
    return data;
  }
  return runTransaction(db, transactionCB);
}

// The daily builder. Called on every visit. If the tab is closed halfway,
// everything finished so far is already saved, and the next day continues.
export async function buildDishDatabase(dateKey) {
  try {
    const data = await claimToday(dateKey);
    if (!data) return;
    const list = data.names || [];

    // Step 2 runs FIRST, so the dishes that become playable today always fit in the quota.
    let apiCalls = 0;
    for (const entry of list) {
      if (apiCalls >= PRICED_DISHES_PER_DAY) break;
      if (entry.ready) continue;
      const usedApi = await makeReady(list, entry);
      if (usedApi) apiCalls++;
    }

    // Step 1, page after page, until today's pages are done or every search is used up.
    let where = { searchIndex: data.searchIndex || 0, infoOffset: data.infoOffset || 0 };
    for (let page = 0; page < INFO_PAGES_PER_DAY; page++) {
      if (where.searchIndex >= DISH_SEARCHES.length) break;
      where = await addInfoPage(list, where);
    }
  } catch (error) {
    // Something failed (e.g. the quota is still used up just after midnight):
    // give today's turn back, so a later visit today can try again.
    setDoc(listRef, { lastCollectDay: "" }, { merge: true }).catch(console.error);
    throw error;
  }
}
