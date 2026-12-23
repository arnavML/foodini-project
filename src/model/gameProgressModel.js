// gameProgressModel.js
// Main contributor: Arnav
// -----------------------------------------------------------------------------
// The PROGRESS of one game (daily dish, free play or drink challenge): the plain
// object that FoodiniModel.js keeps and Firestore saves, and the two things that
// change it in more than one place: getting a bonus prize, and using up the
// price prizes of a card.
// (Every change makes a list longer, shorter or new. MobX notices that, and so
// does the saving reaction in firebasePersistence.js.)
// -----------------------------------------------------------------------------
import { MIN_AFTER_SPIN } from "./gameRulesModel.js";
import { isWrongCB } from "./gameLogicModel.js";

// A fresh, empty game. "mode" is "daily", "free" or "drink".
export function newGameProgress(mode, dateKey) {
  return {
    mode,
    dateKey,
    startedAt: Date.now(), // also used as the card-shuffle seed in free play
    flippedIds: [], // ids of the cards the player has paid for, in order
    guesses: [], // { text, recipeId, correct }
    gaveUp: false,
    paidPrices: {}, // cardId -> cents really paid for it (after a discount)
    // Only used in the daily game:
    spinRewardIds: [], // today's wheel prizes (ids from SPIN_REWARDS), oldest first
    mysteryRewardId: null, // the prize of the mystery tile
    bonusMoney: 0, // cents the prizes added to the budget
    // Price prizes: [{ cardId, percent, n }] = this card costs percent % less
    // until it is flipped (negative = more). n numbers them (1, 2, ...), so the
    // card lottery knows which ones it hasn't shown yet.
    priceBonuses: [],
    priceBonusCount: 0, // the last n
    guessEffects: [], // shields and curses, oldest first: { kind, after } (see guessEffectsState)
  };
}

// The card a price prize lands on. Cards without a prize go first, so prizes
// don't cancel each other out. pickNumber (0 up to 1) is a random number.
function pickPriceCard(bonuses, faceDownIds, pickNumber) {
  function hasNoPrizeCB(id) {
    function isOnCardCB(bonus) {
      return bonus.cardId === id;
    }
    return !bonuses.some(isOnCardCB);
  }
  const withoutPrize = faceDownIds.filter(hasNoPrizeCB);
  const choices = withoutPrize.length > 0 ? withoutPrize : faceDownIds;
  return choices[Math.floor(pickNumber * choices.length)];
}

// Gives a prize (an entry of SPIN_REWARDS) to a game. "balance" is the money
// left right now and "faceDownIds" are the cards that aren't flipped yet.
export function applyBonusReward(game, reward, balance, faceDownIds, pickNumber) {
  if (reward.type === "money") {
    // a loss never takes you below MIN_AFTER_SPIN (a bonus can't end the game)
    const mostItMayTake = Math.min(0, MIN_AFTER_SPIN - balance);
    game.bonusMoney += Math.max(reward.amount, mostItMayTake);
  }
  if (reward.type === "price" && faceDownIds.length > 0) {
    const cardId = pickPriceCard(game.priceBonuses, faceDownIds, pickNumber);
    game.priceBonusCount += 1;
    game.priceBonuses = [...game.priceBonuses, { cardId, percent: reward.percent, n: game.priceBonusCount }];
  }
  if (reward.type === "shield" || reward.type === "curse") {
    const wrongSoFar = game.guesses.filter(isWrongCB).length;
    game.guessEffects = [...game.guessEffects, { kind: reward.type, after: wrongSoFar }];
  }
}

// Turns a card over: remembers what was paid, and its price prizes are used up.
export function turnCard(game, cardId, paid) {
  function otherCardCB(bonus) {
    return bonus.cardId !== cardId;
  }
  game.paidPrices = { ...game.paidPrices, [cardId]: paid };
  game.priceBonuses = game.priceBonuses.filter(otherCardCB);
  game.flippedIds.push(cardId);
}
