// dishCacheSource.js
// -----------------------------------------------------------------------------
// SAVING API POINTS by remembering things in Firestore.
//
// Firestore layout:
//   meta/dishNames  -> { names: [{ id, title }, ...] }   names for the guess box
//   dishes/{id}     -> { dish, savedAt }                  every dish we ever fetched
//
// 1. Guess-box suggestions come from meta/dishNames, filtered IN THE BROWSER.
//    So typing costs 0 API points. The list is fetched from Spoonacular only
//    once ever (≈ 2 points), and every new dish we fetch is added to it.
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
} from "firebase/firestore";
import { db } from "./firebaseApp.js";
import { fetchPopularDishNames } from "./foodSource.js";

const namesRef = doc(db, "meta", "dishNames");

// Resolves to [{ id, title }, ...]
export function getDishNames() {
  function saveNamesACB(names) {
    function returnNamesACB() {
      return names;
    }
    return setDoc(namesRef, { names }, { merge: true }).then(returnNamesACB);
  }
  function gotSnapshotACB(snapshot) {
    const names = snapshot.exists() ? snapshot.data().names : null;
    if (names && names.length > 0) return names;
    return fetchPopularDishNames().then(saveNamesACB);
  }
  return getDoc(namesRef).then(gotSnapshotACB);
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
