// dishCacheService.js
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
//      the searches in gameRules.DISH_SEARCHES; searchIndex + infoOffset
//      remember where we are.
//   2. Prices: each draft needs its price breakdown (1 point each). Then it
//      is saved in dishes/{id} and marked ready.
// -----------------------------------------------------------------------------
import { doc, getDoc, setDoc, runTransaction, serverTimestamp } from "firebase/firestore";
import { db } from "./firebaseService.js";
import { fetchDishInfoPage, priceDish } from "./foodService.js";
import { PRICED_DISHES_PER_DAY, INFO_PAGES_PER_DAY, DISH_SEARCHES } from "../model/gameRulesModel.js";

const PAGE_SIZE = 100;
const MAX_OFFSET = 900; // Spoonacular's limit for one search
const listRef = doc(db, "meta", "dishNames");

// Resolves to the list of every dish we know: [{ id, title, cuisines, diets, ready }]
export function getDishList() {
  function toListACB(snapshot) {
    return snapshot.exists() ? snapshot.data().names || [] : [];
  }
  return getDoc(listRef).then(toListACB);
}

// Resolves to a playable dish from the database.
export function getSavedDish(id) {
  function toDishACB(snapshot) {
    if (!snapshot.exists()) throw new Error("Dish " + id + " is missing from the database.");
    return snapshot.data().dish;
  }
  return getDoc(doc(db, "dishes", String(id))).then(toDishACB);
}

// Some saved dishes have no ingredients (Spoonacular gave none), so their board
// would only have clue cards. This picks a dish, reads it, and picks again
// until it has ingredients. pickCB(rejectedIds) chooses from the list, or
// returns null when nothing is left; then this resolves to null too.
export function findDishWithIngredients(pickCB, getDishCB = getSavedDish, rejectedIds = []) {
  const choice = pickCB(rejectedIds);
  if (!choice) return Promise.resolve(null);
  function checkACB(dish) {
    if (dish.ingredients && dish.ingredients.length > 0) return dish;
    return findDishWithIngredients(pickCB, getDishCB, [...rejectedIds, choice.id]);
  }
  return getDishCB(choice.id).then(checkACB);
}

// Saves a dish that was fetched some other way (the daily dish fallback).
export function rememberDish(dish) {
  return setDoc(doc(db, "dishes", String(dish.id)), { dish, savedAt: serverTimestamp() });
}

function saveList(list, extra) {
  return setDoc(listRef, { names: list, ...extra }, { merge: true });
}

// Step 1: 100 more dishes with info, from search number searchIndex at
// offset. Adds them to the list (or fills in the cuisines/diets of names we
// already had) and saves each as a draft. Resolves to where the NEXT page is.
function addInfoPage(list, searchIndex, offset) {
  function entryForCB(info) {
    return { id: info.id, title: info.title, cuisines: info.cuisines || [], diets: info.diets || [], ready: false };
  }
  function mergeOneCB(info) {
    const index = list.findIndex(function sameIdCB(entry) {
      return entry.id === info.id;
    });
    if (index === -1) list.push(entryForCB(info));
    else list[index] = { ...entryForCB(info), ready: Boolean(list[index].ready) };
    return setDoc(doc(db, "drafts", String(info.id)), { info });
  }
  function mergeACB(infos) {
    // This search is used up when it gives less than a full page, or at the
    // offset limit. Then the next page comes from the next search.
    const searchDone = infos.length < PAGE_SIZE || offset >= MAX_OFFSET;
    const next = searchDone ? { searchIndex: searchIndex + 1, infoOffset: 0 } : { searchIndex, infoOffset: offset + PAGE_SIZE };
    return Promise.all(infos.map(mergeOneCB))
      .then(function saveACB() {
        return saveList(list, next);
      })
      .then(function nextACB() {
        return next;
      });
  }
  return fetchDishInfoPage(DISH_SEARCHES[searchIndex], offset).then(mergeACB);
}

// Step 2: prices for one entry. Uses no API if the dish is already saved.
// Resolves to true if it used an API call.
function makeReady(list, entry) {
  function fromDraftACB(draftSnapshot) {
    if (!draftSnapshot.exists()) return false; // an old name without info: wait for step 1
    function saveACB(dish) {
      return setDoc(doc(db, "dishes", String(dish.id)), { dish, savedAt: serverTimestamp() }).then(markACB);
    }
    return priceDish(draftSnapshot.data().info).then(saveACB).then(function usedApiACB() {
      return true;
    });
  }
  function markACB() {
    entry.ready = true;
    return saveList(list);
  }
  function checkSavedACB(dishSnapshot) {
    if (dishSnapshot.exists()) {
      const dish = dishSnapshot.data().dish;
      entry.cuisines = dish.cuisines || [];
      entry.diets = dish.diets || [];
      return markACB().then(function noApiACB() {
        return false;
      });
    }
    return getDoc(doc(db, "drafts", String(entry.id))).then(fromDraftACB);
  }
  return getDoc(doc(db, "dishes", String(entry.id))).then(checkSavedACB);
}

// The daily builder. Called on every visit, but only the FIRST player of a
// day gets past the transaction (it writes lastCollectDay). If the tab is
// closed halfway, everything finished so far is already saved, and the next
// day simply continues.
export function buildDishDatabase(dateKey) {
  let list = [];
  let where = { searchIndex: 0, infoOffset: 0 };
  function claimTodayCB(transaction) {
    function decideACB(snapshot) {
      const data = snapshot.exists() ? snapshot.data() : {};
      if (data.lastCollectDay === dateKey) return false; // someone already did it today
      list = data.names || [];
      where = { searchIndex: data.searchIndex || 0, infoOffset: data.infoOffset || 0 };
      transaction.set(listRef, { lastCollectDay: dateKey }, { merge: true });
      return true;
    }
    return transaction.get(listRef).then(decideACB);
  }
  // Step 1, page after page, until today's pages are done or every search is used up.
  function step1ACB(claimed) {
    if (!claimed) return;
    function nextPageACB(pagesDone) {
      if (pagesDone >= INFO_PAGES_PER_DAY || where.searchIndex >= DISH_SEARCHES.length) return true;
      return addInfoPage(list, where.searchIndex, where.infoOffset).then(function movedACB(next) {
        where = next;
        return nextPageACB(pagesDone + 1);
      });
    }
    return nextPageACB(0);
  }
  // Step 2 runs FIRST, so today's few playable dishes always fit in the quota.
  function step2ACB(claimed) {
    if (!claimed) return false;
    const waiting = list.filter(function notReadyCB(entry) {
      return !entry.ready;
    });
    let apiCalls = 0;
    // One dish after the other, until the day's budget is used.
    function nextACB(index) {
      if (index >= waiting.length || apiCalls >= PRICED_DISHES_PER_DAY) return true;
      return makeReady(list, waiting[index]).then(function countACB(usedApi) {
        if (usedApi) apiCalls++;
        return nextACB(index + 1);
      });
    }
    return nextACB(0);
  }
  // If something fails (e.g. the quota is still used up just after midnight),
  // we give today's turn back, so a later visit today can try again. All
  // finished work is already saved, so it continues where this one stopped.
  function giveTurnBackACB(error) {
    setDoc(listRef, { lastCollectDay: "" }, { merge: true }).catch(console.error);
    throw error;
  }
  return runTransaction(db, claimTodayCB).then(step2ACB).then(step1ACB).catch(giveTurnBackACB);
}
