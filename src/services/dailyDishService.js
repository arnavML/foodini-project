// dailyDishService.js
// -----------------------------------------------------------------------------
// "Same dish for everyone today", cached in Firestore.
//
// Firestore layout:   dailyDishes/{dateKey}  ->  { dish, createdAt }
//
// 1. Look in Firestore. If someone already played today, the dish is there:
//    no Spoonacular calls needed (saves our API quota, and is faster).
// 2. If not, we are the first player today. Pick a random dish from our own
//    database that has never been a daily dish (all old daily dishes are in
//    dailyDishes). No API call. (Only if NO dish is ready yet, e.g. on a
//    brand-new database, we fetch one from Spoonacular.)
//    The save uses a TRANSACTION: if two players are "first" at the same
//    moment, only one dish is stored and both end up with that one.
// 3. Then, in the background, the daily database builder runs (see
//    dishCacheService.buildDishDatabase). It only really works for the first
//    player of the day.
// -----------------------------------------------------------------------------
import { collection, doc, getDoc, getDocs, runTransaction, serverTimestamp } from "firebase/firestore";
import { db } from "./firebaseService.js";
import { fetchDishById } from "./foodService.js";
import { rememberDish, getDishList, findDishWithIngredients, buildDishDatabase } from "./dishCacheService.js";
import { pickDish, dishAnswer } from "../model/gameLogicModel.js";
import { playerError } from "../model/loadErrorModel.js";

// Every dish that has already been a daily dish.
function getUsedDishes() {
  function toDishCB(docSnapshot) {
    return docSnapshot.data().dish;
  }
  function toDishesACB(snapshot) {
    return snapshot.docs.map(toDishCB);
  }
  return getDocs(collection(db, "dailyDishes")).then(toDishesACB);
}
function idCB(dish) {
  return dish.id;
}

// A dish that has never been a daily dish before, and whose answer hasn't either.
function chooseNewDailyDish() {
  const anyDish = { cuisine: "", diet: "" };
  function pickACB(results) {
    const list = results[0];
    const usedIds = results[1].map(idCB);
    const usedAnswers = results[1].map(dishAnswer);
    function pickCB(rejectedIds) {
      // if every dish has been used, repeats are allowed again
      return pickDish(list, [...usedIds, ...rejectedIds], anyDish, Math.random(), usedAnswers) || pickDish(list, rejectedIds, anyDish, Math.random());
    }
    function foundACB(dish) {
      return dish || fetchFirstDish(list);
    }
    return findDishWithIngredients(pickCB).then(foundACB);
  }
  function fetchFirstDish(list) {
    // Brand-new database: nothing is ready yet, so fetch one dish (2 requests).
    if (list.length === 0) throw playerError("The dish database is empty. Try again in a minute!");
    const fallback = list[Math.floor(Math.random() * list.length)];
    return fetchDishById(fallback.id).then(function saveACB(dish) {
      rememberDish(dish).catch(console.error);
      return dish;
    });
  }
  return Promise.all([getDishList(), getUsedDishes()]).then(pickACB);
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
    return runTransaction(db, transactionCB);
  }

  function gotSnapshotACB(snapshot) {
    if (snapshot.exists()) return snapshot.data().dish;
    return chooseNewDailyDish().then(saveIfStillMissing);
  }
  function thenBuildACB(dish) {
    // Runs in the background AFTER today's dish is ready, so it never slows
    // the game down. Only the first player of the day really builds.
    buildDishDatabase(dateKey).catch(console.error);
    return dish;
  }

  return getDoc(dishRef).then(gotSnapshotACB).then(thenBuildACB);
}
