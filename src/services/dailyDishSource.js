// dailyDishSource.js
// -----------------------------------------------------------------------------
// "Same dish for everyone today", cached in Firestore.
//
// Firestore layout:   dailyDishes/{dateKey}  ->  { dish, createdAt }
//
// 1. Look in Firestore. If someone already played today, the dish is there:
//    no Spoonacular calls needed (saves our API quota, and is faster).
// 2. If not, we are the first player today. Pick a random name from our dish
//    list that has never been a daily dish (all old daily dishes are in
//    dailyDishes), fetch it from Spoonacular (2 requests) and save it.
//    The save uses a TRANSACTION: if two players are "first" at the same
//    moment, only one dish is stored and both end up with that one.
// 3. Then, in the background, collect more names for the list (see
//    dishCacheSource.collectMoreDishNames), so the list keeps growing.
// -----------------------------------------------------------------------------
import { collection, doc, getDoc, getDocs, runTransaction, serverTimestamp } from "firebase/firestore";
import { db } from "./firebaseApp.js";
import { fetchDishById } from "./foodSource.js";
import { rememberDish, getDishNames, collectMoreDishNames } from "./dishCacheSource.js";
import { pickUnusedDish } from "../model/gameLogic.js";

// Ids of every dish that has already been a daily dish.
function getUsedDishIds() {
  function toIdCB(docSnapshot) {
    return docSnapshot.data().dish.id;
  }
  function toIdsACB(snapshot) {
    return snapshot.docs.map(toIdCB);
  }
  return getDocs(collection(db, "dailyDishes")).then(toIdsACB);
}

// A dish that has never been a daily dish before.
function chooseNewDailyDish() {
  function pickACB(results) {
    const names = results[0];
    const usedIds = results[1];
    const choice = pickUnusedDish(names, usedIds, Math.random()) || pickUnusedDish(names, [], Math.random());
    return fetchDishById(choice.id);
  }
  return Promise.all([getDishNames(), getUsedDishIds()]).then(pickACB);
}

export function getDailyDish(dateKey) {
  const dishRef = doc(db, "dailyDishes", dateKey);

  function saveIfStillMissing(dish) {
    function transactionCB(transaction) {
      function decideACB(snapshot) {
        if (snapshot.exists()) return snapshot.data().dish; // someone beat us to it
        transaction.set(dishRef, { dish, createdAt: serverTimestamp() });
        return dish;
      }
      return transaction.get(dishRef).then(decideACB);
    }
    function alsoRememberACB(savedDish) {
      // also add it to the free-play pool and the guess-box names
      rememberDish(savedDish).catch(console.error);
      collectMoreDishNames(dateKey).catch(console.error);
      return savedDish;
    }
    return runTransaction(db, transactionCB).then(alsoRememberACB);
  }

  function gotSnapshotACB(snapshot) {
    if (snapshot.exists()) return snapshot.data().dish;
    return chooseNewDailyDish().then(saveIfStillMissing);
  }

  return getDoc(dishRef).then(gotSnapshotACB);
}
