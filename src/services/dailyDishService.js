// dailyDishService.js
// Main contributor: Jima Khadrou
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
import { dishAnswer } from "../model/dishNameModel.js";
import { pickDish } from "../model/pickDishModel.js";
import { playerError } from "../model/loadErrorModel.js";

// (async/await: see dishCacheService.js.)

// Every dish that has already been a daily dish.
async function getUsedDishes() {
  function toDishCB(docSnapshot) {
    return docSnapshot.data().dish;
  }
  const snapshot = await getDocs(collection(db, "dailyDishes"));
  return snapshot.docs.map(toDishCB);
}
function idCB(dish) {
  return dish.id;
}

// A dish that has never been a daily dish before, and whose answer hasn't either.
async function chooseNewDailyDish() {
  const [list, usedDishes] = await Promise.all([getDishList(), getUsedDishes()]); // both at the same time
  const usedIds = usedDishes.map(idCB);
  const usedAnswers = usedDishes.map(dishAnswer);
  function pickCB(rejectedIds) {
    const newDish = pickDish(list, [...usedIds, ...rejectedIds], Math.random(), usedAnswers);
    return newDish || pickDish(list, rejectedIds, Math.random()); // all used: repeats are allowed again
  }
  const dish = await findDishWithIngredients(pickCB);
  return dish || fetchFirstDish(list);
}

// Only for a brand-new database, where nothing is ready yet: fetch one dish
// from Spoonacular (2 requests).
async function fetchFirstDish(list) {
  if (list.length === 0) throw playerError("The dish database is empty. Try again in a minute!");
  const choice = list[Math.floor(Math.random() * list.length)];
  const dish = await fetchDishById(choice.id);
  rememberDish(dish).catch(console.error);
  return dish;
}

// The dish of this day: the saved one, or a new one if we are first (steps 1 to 3
// at the top of this file).
export async function getDailyDish(dateKey) {
  const dishRef = doc(db, "dailyDishes", dateKey);
  const snapshot = await getDoc(dishRef);
  let dish = null;
  if (snapshot.exists()) dish = snapshot.data().dish;
  else dish = await saveIfStillMissing(dishRef, await chooseNewDailyDish());

  // Runs in the background, AFTER today's dish is ready (no await), so it never
  // slows the game down. Only the first player of the day really builds.
  buildDishDatabase(dateKey).catch(console.error);
  return dish;
}

// If two players are "first" at the same moment, the transaction makes sure
// that only one dish is stored, and both get that one.
function saveIfStillMissing(dishRef, dish) {
  async function transactionCB(transaction) {
    const snapshot = await transaction.get(dishRef);
    if (snapshot.exists()) return snapshot.data().dish; // someone beat us to it
    transaction.set(dishRef, { dish, createdAt: serverTimestamp() });
    return dish;
  }
  return runTransaction(db, transactionCB);
}
