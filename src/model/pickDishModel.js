// pickDishModel.js
// Main contributor: Arnav
// -----------------------------------------------------------------------------
// Picks the next dish from our own database. A pure function.
// -----------------------------------------------------------------------------
import { DISH_ANSWERS, DROPPED_DISHES } from "./dishAnswersModel.js";
import { dishAnswer, isSimpleDish } from "./dishNameModel.js";

// Picks a random PLAYABLE dish from our database list (see dishCacheService.js)
// that is not in excludeIds. Used for the daily dish (excludeIds = old daily
// dishes) and free play (excludeIds = dishes you played). randomNumber is
// Math.random(), passed in so tests can choose it. Returns null when nothing is left.
// usedAnswers: answers that were already played. Two different recipes can
// both be "Roast Chicken", so leaving out only the ids would let the same
// answer come back. (Ignored when nothing else is left.)
export function pickDish(list, excludeIds, randomNumber, usedAnswers = []) {
  function fitsCB(entry) {
    return entry.ready && !excludeIds.includes(entry.id);
  }
  const candidates = list.filter(fitsCB);
  if (candidates.length === 0) return null;
  // Hand-checked dishes first (dishAnswersModel.js), then dishes whose
  // automatic everyday name is easy, and the rest only when nothing else fits.
  // A dropped dish is only picked when the list has nothing else.
  function keptCB(entry) {
    return !DROPPED_DISHES.includes(entry.id);
  }
  function checkedCB(entry) {
    return Boolean(DISH_ANSWERS[entry.id]);
  }
  function simpleCB(entry) {
    return isSimpleDish(entry.title);
  }
  function newAnswerCB(entry) {
    return !usedAnswers.includes(dishAnswer(entry));
  }
  // Each step keeps the better dishes, unless that would leave none.
  function prefer(dishes, isBetterCB) {
    const better = dishes.filter(isBetterCB);
    return better.length > 0 ? better : dishes;
  }
  const kept = prefer(prefer(candidates, keptCB), newAnswerCB);
  const checked = kept.filter(checkedCB);
  const pool = checked.length > 0 ? checked : prefer(kept, simpleCB);
  return pool[Math.floor(randomNumber * pool.length)];
}
