// dailyDishSource.js
// -----------------------------------------------------------------------------
// "Same dish for everyone today", cached in Firestore.
//
// Firestore layout:   dailyDishes/{dateKey}  ->  { dish, createdAt }
//
// 1. Look in Firestore. If someone already played today, the dish is there:
//    no Spoonacular calls needed (saves our API quota, and is faster).
// 2. If not, ask Spoonacular (foodSource.findDailyDish, 2 requests) and save it.
//    The save uses a TRANSACTION: if two players are "first" at the same
//    moment, only one dish is stored and both end up with that one.
// -----------------------------------------------------------------------------
import { doc, getDoc, runTransaction, serverTimestamp } from "firebase/firestore";
import { db } from "./firebaseApp.js";
import { findDailyDish } from "./foodSource.js";
import { rememberDish } from "./dishCacheSource.js";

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
      return savedDish;
    }
    return runTransaction(db, transactionCB).then(alsoRememberACB);
  }

  function gotSnapshotACB(snapshot) {
    if (snapshot.exists()) return snapshot.data().dish;
    return findDailyDish(dateKey).then(saveIfStillMissing);
  }

  return getDoc(dishRef).then(gotSnapshotACB);
}
