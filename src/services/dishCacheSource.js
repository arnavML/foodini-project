// dishCacheSource.js
// -----------------------------------------------------------------------------
// SAVING API POINTS by remembering things in Firestore.
//
// Firestore layout:
//   meta/dishNames  -> { names: [{ id, title }, ...],    names for the guess box
//                        nextOffset, lastCollectDay }   + the daily collector
//   dishes/{id}     -> { dish, savedAt }                  every dish we ever fetched
//
// 1. Guess-box suggestions come from meta/dishNames, filtered IN THE BROWSER.
//    So typing costs 0 API points. The first 100 names are fetched once
//    (≈ 2 points). After that, the first player of each day collects a few
//    more pages (see collectMoreDishNames), and every new dish we fetch is
//    added too. The daily dish is picked from this list.
// 2. Free play first picks a dish from "dishes" that you haven't played yet.
//    Only if none fits do we ask Spoonacular for a new one.
// -----------------------------------------------------------------------------
import {
  doc,
  getDoc,
  setDoc,
  getDocs,
  collection,
  query,
  where,
  limit,
  arrayUnion,
  serverTimestamp,
  runTransaction,
} from "firebase/firestore";
import { db } from "./firebaseApp.js";
import { fetchPopularDishNames } from "./foodSource.js";
import { NAME_PAGES_PER_DAY, MAX_DISH_NAMES } from "../model/gameRules.js";

const PAGE_SIZE = 100;

const namesRef = doc(db, "meta", "dishNames");

// Resolves to [{ id, title }, ...]
export function getDishNames() {
  function saveNamesACB(names) {
    function returnNamesACB() {
      return names;
    }
    return setDoc(namesRef, { names, nextOffset: PAGE_SIZE }, { merge: true }).then(returnNamesACB);
  }
  function gotSnapshotACB(snapshot) {
    const names = snapshot.exists() ? snapshot.data().names : null;
    if (names && names.length > 0) return names;
    return fetchPopularDishNames(0).then(saveNamesACB);
  }
  return getDoc(namesRef).then(gotSnapshotACB);
}

// The daily collector: makes the name list grow by a few pages each day,
// without going over our API quota. Only the FIRST player of a day does it:
// a transaction writes lastCollectDay, so a second player sees it and stops.
// If a fetch fails (e.g. quota used up), nothing is saved and tomorrow's first
// player simply tries the same pages again.
export function collectMoreDishNames(dateKey) {
  function claimTodayCB(transaction) {
    function decideACB(snapshot) {
      const data = snapshot.exists() ? snapshot.data() : {};
      const offset = data.nextOffset || PAGE_SIZE; // older lists had only the first page
      if (data.lastCollectDay === dateKey) return null; // someone already did it today
      if (offset >= MAX_DISH_NAMES) return null; // the list is full
      transaction.set(namesRef, { lastCollectDay: dateKey }, { merge: true });
      return offset;
    }
    return transaction.get(namesRef).then(decideACB);
  }
  function fetchPagesACB(offset) {
    if (offset === null) return null;
    const offsets = [];
    for (let page = 0; page < NAME_PAGES_PER_DAY && offset + page * PAGE_SIZE < MAX_DISH_NAMES; page++) {
      offsets.push(offset + page * PAGE_SIZE);
    }
    function saveACB(pages) {
      const newNames = pages.flat();
      const nextOffset = offset + offsets.length * PAGE_SIZE;
      return setDoc(namesRef, { names: arrayUnion(...newNames), nextOffset }, { merge: true });
    }
    // The request queue in foodSource.js still sends these one per second.
    return Promise.all(offsets.map(fetchPopularDishNames)).then(saveACB);
  }
  return runTransaction(db, claimTodayCB).then(fetchPagesACB);
}

// Saves a freshly fetched dish so nobody needs to fetch it again,
// and adds its name to the guess-box list.
export function rememberDish(dish) {
  return Promise.all([
    setDoc(doc(db, "dishes", String(dish.id)), { dish, savedAt: serverTimestamp() }),
    setDoc(namesRef, { names: arrayUnion({ id: dish.id, title: dish.title }) }, { merge: true }),
  ]);
}

// Picks a random saved dish that matches the filters and is not in excludeIds.
// Resolves to a dish, or null if no saved dish fits.
export function findCachedDish(filters, excludeIds) {
  const dishes = collection(db, "dishes");
  const q = filters.cuisine
    ? query(dishes, where("dish.cuisines", "array-contains", filters.cuisine), limit(100))
    : query(dishes, limit(100));

  function pickACB(snapshot) {
    function toDishCB(docSnapshot) {
      return docSnapshot.data().dish;
    }
    function fitsCB(dish) {
      if (excludeIds.includes(dish.id)) return false;
      if (!filters.diet) return true;
      function matchesDietCB(diet) {
        return diet.includes(filters.diet); // "lacto ovo vegetarian" matches "vegetarian"
      }
      return dish.diets.some(matchesDietCB);
    }
    const candidates = snapshot.docs.map(toDishCB).filter(fitsCB);
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  return getDocs(q).then(pickACB);
}
