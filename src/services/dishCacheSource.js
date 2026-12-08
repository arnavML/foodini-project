// dishCacheSource.js
// -----------------------------------------------------------------------------
// OUR OWN DISH DATABASE in Firestore. Playing NEVER calls Spoonacular: the
// daily dish and free play are picked from here. All our API points go into
// making this database bigger, once per day (see buildDishDatabase).
//
// Firestore layout:
//   meta/dishNames -> { names: [entry, ...], infoOffset, lastCollectDay }
//       entry = { id, title, cuisines, diets, ready }
//       One small document with EVERY dish we know. The guess box filters it,
//       and free play / the daily dish pick from it (ready = playable).
//   drafts/{id}    -> { info }          recipe info, waiting for its prices
//   dishes/{id}    -> { dish, savedAt } a finished, playable dish
//
// Building happens in 2 steps, so each step uses the API as little as possible:
//   1. Info: one search gives 100 dishes WITH their info (≈ 4.5 points).
//      They become drafts, and their names go into the list.
//   2. Prices: each draft needs its price breakdown (1 point each). Then it
//      is saved in dishes/{id} and marked ready.
// -----------------------------------------------------------------------------
import { doc, getDoc, setDoc, runTransaction, serverTimestamp } from "firebase/firestore";
import { db } from "./firebaseApp.js";
import { fetchDishInfoPage, priceDish } from "./foodSource.js";
import { MAX_DISH_NAMES, PRICED_DISHES_PER_DAY } from "../model/gameRules.js";

const PAGE_SIZE = 100;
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

// Saves a dish that was fetched some other way (the daily dish fallback).
export function rememberDish(dish) {
  return setDoc(doc(db, "dishes", String(dish.id)), { dish, savedAt: serverTimestamp() });
}

function saveList(list, extra) {
  return setDoc(listRef, { names: list, ...extra }, { merge: true });
}

// Step 1: 100 more dishes with info. Adds them to the list (or fills in the
// cuisines/diets of names we already had) and saves each as a draft.
function addInfoPage(list, offset) {
  function entryForCB(info) {
    return { id: info.id, title: info.title, cuisines: info.cuisines || [], diets: info.diets || [], ready: false };
  }
  function mergeACB(infos) {
    function mergeOneCB(info) {
      const newEntry = entryForCB(info);
      const index = list.findIndex(function sameIdCB(entry) {
        return entry.id === info.id;
      });
      if (index === -1) list.push(newEntry);
      else list[index] = { ...newEntry, ready: Boolean(list[index].ready) };
      return setDoc(doc(db, "drafts", String(info.id)), { info });
    }
    return Promise.all(infos.map(mergeOneCB)).then(function saveACB() {
      return saveList(list, { infoOffset: offset + PAGE_SIZE });
    });
  }
  return fetchDishInfoPage(offset).then(mergeACB);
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
  let infoOffset = 0;
  function claimTodayCB(transaction) {
    function decideACB(snapshot) {
      const data = snapshot.exists() ? snapshot.data() : {};
      if (data.lastCollectDay === dateKey) return false; // someone already did it today
      list = data.names || [];
      infoOffset = data.infoOffset || 0;
      transaction.set(listRef, { lastCollectDay: dateKey }, { merge: true });
      return true;
    }
    return transaction.get(listRef).then(decideACB);
  }
  function step1ACB(claimed) {
    if (!claimed) return false;
    if (infoOffset >= MAX_DISH_NAMES) return true;
    return addInfoPage(list, infoOffset).then(function doneACB() {
      return true;
    });
  }
  function step2ACB(claimed) {
    if (!claimed) return;
    const waiting = list.filter(function notReadyCB(entry) {
      return !entry.ready;
    });
    let apiCalls = 0;
    // One dish after the other, until the day's budget is used.
    function nextACB(index) {
      if (index >= waiting.length || apiCalls >= PRICED_DISHES_PER_DAY) return;
      return makeReady(list, waiting[index]).then(function countACB(usedApi) {
        if (usedApi) apiCalls++;
        return nextACB(index + 1);
      });
    }
    return nextACB(0);
  }
  return runTransaction(db, claimTodayCB).then(step1ACB).then(step2ACB);
}
