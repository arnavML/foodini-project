// bonusLogicModel.js
// Main contributor: Radoa Ahmed
// -----------------------------------------------------------------------------
// The rules of the DAILY BONUS as pure functions: the wheel's prizes, shields
// and curses, the mystery tile and the card lottery.
// -----------------------------------------------------------------------------
import { hashString } from "./dateModel.js";
import { isWrongCB, seededShuffle } from "./gameLogicModel.js";
import { MYSTERY_KINDS, SPIN_REWARDS, STREAK_FOR_EXTRA_SPIN, WRONG_GUESS_PENALTY } from "./gameRulesModel.js";

// A price with a discount in percent, in whole cents: (1000, 50) -> 500
export function discountedPrice(price, percent) {
  return Math.round((price * (100 - percent)) / 100);
}

// The daily spin: which slice of SPIN_REWARDS a random number from 0 up to 1
// (Math.random()) lands on. The number is a parameter so tests can choose it.
export function pickSpinReward(randomNumber) {
  const index = Math.floor(randomNumber * SPIN_REWARDS.length);
  return SPIN_REWARDS[Math.min(index, SPIN_REWARDS.length - 1)];
}

// Shields and curses from the daily bonus. effects = [{ kind: "shield" |
// "curse", after: wrong guesses made before it was drawn }], oldest first.
// They queue up: each one takes the next wrong guess after it was drawn that
// an earlier one hasn't taken. A shield gives that guess's penalty back (+),
// a curse charges it twice (-). So shield + curse = the next wrong guess is
// free and the one after costs double.
// Returns { change: cents to add to the balance, used: [true/false per
//           effect], next: the kind waiting for the next wrong guess or null }
export function guessEffectsState(guesses, effects) {
  const wrong = guesses.filter(isWrongCB).length;
  let taken = 0; // the last wrong guess (1, 2, ...) an effect has taken
  let change = 0;
  let next = null;
  const used = effects.map(function useCB(effect) {
    const target = Math.max(effect.after, taken) + 1;
    taken = target;
    if (target <= wrong) {
      change += effect.kind === "shield" ? WRONG_GUESS_PENALTY : -WRONG_GUESS_PENALTY;
      return true;
    }
    if (!next && target === wrong + 1) next = effect.kind;
    return false;
  });
  return { change, used, next };
}

// The card lottery for a price prize (free / half / double): a light hops over
// the face-down cards and stops on the card the model already picked.
// Returns the card ids it visits, in order; the last one is always targetId.
// No card is lit twice in a row, and the hop just before the end is never the
// target (so it "almost" stops one card early).
export const LOTTERY_HOPS = 22;
export function lotteryPath(cardIds, targetId, random = Math.random) {
  if (cardIds.length < 2) return [targetId, targetId, targetId]; // nothing to choose: just blink it
  const path = [];
  let previous = null;
  for (let hop = 0; hop < LOTTERY_HOPS - 1; hop++) {
    const nearEnd = hop === LOTTERY_HOPS - 2;
    function allowedCB(id) {
      return id !== previous && !(nearEnd && id === targetId);
    }
    const choices = cardIds.filter(allowedCB);
    const pick = choices.length ? choices[Math.floor(random() * choices.length)] : targetId;
    path.push(pick);
    previous = pick;
  }
  path.push(targetId);
  return path;
}
// How long (ms) the light stays on hop number "hop" of "hops": fast at first,
// then slowing down towards the end (progress goes from 0 to 1, and its cube
// stays small for a long time).
export function lotteryHopMs(hop, hops) {
  const progress = hop / (hops - 1);
  return 45 + 470 * progress * progress * progress;
}

// Today's mystery tile: { cardId, kind: "scratch" | "cookie" }, or null with
// no cards. The same seed text (the day) always gives the same tile, so a
// reload can't move it. Never the blurred photo (its back is the photo, with
// no room for the bonus mark) or the Origin card (some dishes have none).
export function pickMysteryTile(cards, seedText) {
  function allowedCB(card) {
    return card.kind !== "photo" && card.kind !== "cuisine";
  }
  const candidates = cards.filter(allowedCB);
  if (!candidates.length) return null;
  const card = seededShuffle(candidates, seedText + "/mystery")[0];
  const kind = MYSTERY_KINDS[hashString(seedText + "/mystery-kind") % MYSTERY_KINDS.length];
  return { cardId: card.id, kind };
}

// The most spins a player can get today: 1 for the drink, and 1 more that is
// free with a streak of STREAK_FOR_EXTRA_SPIN days.
export function spinsPerDay(streak) {
  return streak >= STREAK_FOR_EXTRA_SPIN ? 2 : 1;
}

// The reward with this id, or null (no spin yet).
export function findSpinReward(rewardId) {
  function sameIdCB(reward) {
    return reward.id === rewardId;
  }
  return SPIN_REWARDS.find(sameIdCB) || null;
}

// "help" / "hurt" / "blank": decides the colours and the sound of a prize.
export function moodOf(reward) {
  if (reward.good === null) return "blank";
  return reward.good ? "help" : "hurt";
}
// What the views need to know about a prize.
export function toPrize(reward) {
  return { title: reward.title, text: reward.text, mood: moodOf(reward) };
}
