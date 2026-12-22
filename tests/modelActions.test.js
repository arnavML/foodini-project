// tests/modelActions.test.js
// -----------------------------------------------------------------------------
// Checks that the model only changes through MobX ACTIONS.
// We turn on MobX's strictest mode ("always") and record every warning MobX
// prints. Then we play a short game through the model's methods, the same way
// the presenters do. If any method changed the state outside an action, MobX
// would warn and this test would fail.
// (It also checks the new guess flow and that a finished daily game is marked
// as "score to post" for the persistence reaction.)
// -----------------------------------------------------------------------------
import { test } from "node:test";
import assert from "node:assert/strict";
import { configure, observable, reaction, runInAction } from "mobx";
import { model, modelActions } from "../src/model/FoodiniModel.js";
import { makeDish } from "../src/model/gameLogicModel.js";
import { START_BUDGET, WRONG_GUESS_PENALTY, SPIN_REWARDS, MIN_AFTER_SPIN } from "../src/model/gameRulesModel.js";

const dish = makeDish(
  { id: 42, title: "Spaghetti Carbonara", cuisines: ["Italian"], dishTypes: ["main course"], diets: [] },
  { ingredients: [{ name: "spaghetti", price: 100 }, { name: "guanciale", price: 300 }] },
);

test("a whole daily game changes the model only through actions", () => {
  configure({ enforceActions: "always" });
  const warnings = [];
  const realWarn = console.warn;
  console.warn = function recordWarningCB(...args) {
    warnings.push(args.join(" "));
  };
  try {
    const m = observable(model, modelActions);
    // something that observes the model, like a presenter or reaction would
    const posted = [];
    reaction(
      () => m.scoreToPost,
      (entry) => entry && posted.push(entry),
    );

    m.restoreSavedData({ history: [], friends: [], dailyGame: null, seenHowToPlay: true });
    // Test setup only: pretend the daily dish has arrived.
    runInAction(() => {
      m.dailyDishPromiseState = { dateKey: m.today, promise: Promise.resolve(dish), data: dish };
    });
    m.startDailyGame();
    m.flipCard(m.currentCards[0].id);
    assert.equal(m.currentBalance, START_BUDGET - m.currentCards[0].price);

    // A wrong guess typed by hand costs the penalty.
    m.setGuessText("lasagna");
    m.submitGuess();
    assert.equal(m.currentGame.guesses.length, 1);
    assert.equal(m.currentBalance, START_BUDGET - m.currentCards[0].price - WRONG_GUESS_PENALTY);

    // Clicking a suggestion only fills the box: no guess yet.
    m.pickSuggestion({ id: 42, title: "Spaghetti Carbonara" });
    assert.equal(m.guessText, "Spaghetti Carbonara");
    assert.equal(m.currentGame.guesses.length, 1);
    m.submitGuess();
    assert.equal(m.currentStatus, "won");
    assert.equal(m.history.length, 1);
    assert.equal(posted.length, 1, "the finished daily game is waiting to be posted");
    assert.equal(posted[0].score, m.currentBalance);

    assert.deepEqual(warnings, [], "MobX warned about a change outside an action");
  } finally {
    console.warn = realWarn;
    configure({ enforceActions: "observed" });
  }
});

// A fresh observable model with today's daily game started and the pizza spin
// unlocked (as if the drink challenge is solved).
function startedDailyModel() {
  const m = observable(model, modelActions);
  m.restoreSavedData({ history: [], friends: [], dailyGame: null, seenHowToPlay: true });
  runInAction(() => {
    m.dailyDishPromiseState = { dateKey: m.today, promise: Promise.resolve(dish), data: dish };
  });
  m.startDailyGame();
  m.devSolveDrink();
  return m;
}
function sliceStart(rewardId) {
  return SPIN_REWARDS.findIndex((r) => r.id === rewardId) / SPIN_REWARDS.length + 0.001;
}

test("daily spin: a money reward raises the budget, and you only get one spin", () => {
  configure({ enforceActions: "always" });
  try {
    const m = startedDailyModel();
    assert.equal(m.canSpin, true);
    m.spinDailyWheel(sliceStart("money10"));
    assert.equal(m.spinReward.id, "money10");
    assert.equal(m.currentBalance, START_BUDGET + 1000);
    assert.equal(m.canSpin, false);
    m.spinDailyWheel(sliceStart("jackpot")); // a second spin does nothing
    assert.equal(m.spinReward.id, "money10");
    assert.equal(m.currentBalance, START_BUDGET + 1000);
  } finally {
    configure({ enforceActions: "observed" });
  }
});

test("daily spin: a free card makes ONE card (picked by lottery) free until it is flipped", () => {
  configure({ enforceActions: "always" });
  try {
    const m = startedDailyModel();
    const [first, second, third] = m.currentCards;
    m.spinDailyWheel(sliceStart("freeCard"), 0.999); // the last face-down card wins
    const winner = m.currentCards[m.currentCards.length - 1];
    assert.equal(m.priceBonusList[0].cardId, winner.id);
    assert.equal(m.cardPrice(winner), 0);
    assert.equal(m.cardPrice(first), first.price, "other cards keep their price");
    m.flipCard(first.id);
    assert.equal(m.cardPrice(winner), 0, "flipping another card doesn't use it up");
    m.flipCard(winner.id);
    assert.equal(m.currentBalance, START_BUDGET - first.price);
    assert.equal(m.cardPrice(winner), 0, "a flipped card shows what was paid");
    assert.deepEqual(m.priceBonusList, [], "used up");
    m.devResetSpin();
    m.spinDailyWheel(sliceStart("halfPrice"), 0); // only face-down cards can win
    assert.equal(m.priceBonusList[0].cardId, second.id);
    assert.equal(m.cardPrice(second), Math.round(second.price / 2));
    assert.equal(m.cardPrice(third), third.price);
  } finally {
    configure({ enforceActions: "observed" });
  }
});

test("you can't flip a card that would leave you with $0, and can't spin in free play or after the game", () => {
  const m = startedDailyModel();
  // spend almost everything with wrong guesses, then look for a card costing ALL that is left
  for (let i = 0; i < 9; i++) {
    m.setGuessText("wrong " + i);
    m.submitGuess();
  }
  assert.equal(m.currentBalance, START_BUDGET - 9 * WRONG_GUESS_PENALTY);
  const exact = { id: "test", price: m.currentBalance };
  assert.equal(m.canFlip(exact), false, "you must keep some money to guess");
  m.giveUp();
  assert.equal(m.canSpin, false, "no spin once the game is over");
});

test("developer tools: start today over, spin again, add money, clear stats (all as actions)", () => {
  configure({ enforceActions: "always" });
  try {
    const m = startedDailyModel();
    m.spinDailyWheel(sliceStart("jackpot"));
    m.devAddMoney(5000);
    assert.equal(m.currentBalance, START_BUDGET + 2500 + 5000);
    m.devResetSpin();
    assert.equal(m.canSpin, true);
    assert.equal(m.currentBalance, START_BUDGET);
    m.flipCard(m.currentCards[0].id);
    m.giveUp();
    assert.equal(m.history.length, 1);
    m.devResetDailyGame();
    assert.equal(m.history.length, 0, "today's entry is gone, so it can be played again");
    assert.equal(m.currentStatus, "playing");
    assert.equal(m.currentGame.flippedIds.length, 0);
    m.giveUp();
    assert.equal(m.history.length, 1);
    m.devClearHistory();
    assert.equal(m.history.length, 0);
  } finally {
    configure({ enforceActions: "observed" });
  }
});

test("the wheel can hurt: money taken (never below $1) and a pricier next card", () => {
  const m = startedDailyModel();
  m.spinDailyWheel(sliceStart("lose10"));
  assert.equal(m.currentBalance, START_BUDGET - 1000);

  const poor = startedDailyModel();
  poor.devAddMoney(-(START_BUDGET - 500)); // only $5 left
  poor.spinDailyWheel(sliceStart("lose10"));
  assert.equal(poor.currentBalance, MIN_AFTER_SPIN, "a bad spin leaves you $1, it can't end the game");
  assert.equal(poor.currentStatus, "playing");

  const pricey = startedDailyModel();
  pricey.spinDailyWheel(sliceStart("double"), 0);
  const card = pricey.currentCards[0];
  assert.equal(pricey.cardPrice(card), card.price * 2);
  pricey.flipCard(card.id);
  assert.equal(pricey.currentBalance, START_BUDGET - card.price * 2);
  assert.equal(pricey.cardPrice(pricey.currentCards[1]), pricey.currentCards[1].price, "only one card costs more");
});

test("the wheel's shield and curse change only the NEXT wrong guess", () => {
  const shielded = startedDailyModel();
  shielded.setGuessText("wrong 1");
  shielded.submitGuess(); // before the spin: normal price
  shielded.spinDailyWheel(sliceStart("shield"));
  assert.equal(shielded.nextWrongGuessCost, 0);
  shielded.setGuessText("wrong 2");
  shielded.submitGuess(); // free
  assert.equal(shielded.currentBalance, START_BUDGET - WRONG_GUESS_PENALTY);
  assert.equal(shielded.nextWrongGuessCost, WRONG_GUESS_PENALTY);
  shielded.setGuessText("wrong 3");
  shielded.submitGuess(); // normal again
  assert.equal(shielded.currentBalance, START_BUDGET - 2 * WRONG_GUESS_PENALTY);

  const cursed = startedDailyModel();
  cursed.spinDailyWheel(sliceStart("curse"));
  assert.equal(cursed.nextWrongGuessCost, 2 * WRONG_GUESS_PENALTY);
  cursed.setGuessText("wrong");
  cursed.submitGuess();
  assert.equal(cursed.currentBalance, START_BUDGET - 2 * WRONG_GUESS_PENALTY);

  const blank = startedDailyModel();
  blank.spinDailyWheel(sliceStart("blank"));
  assert.equal(blank.currentBalance, START_BUDGET);
  assert.equal(blank.canSpin, false);
});

test("a 3-day streak earns a second daily-bonus draw", () => {
  const m = observable(model, modelActions);
  const today = m.today;
  const days = [1, 2, 3].map((n) => {
    const d = new Date(today + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() - n);
    return d.toISOString().slice(0, 10);
  });
  const won = days.map((dateKey) => ({ dateKey, mode: "daily", won: true, score: 5000, dishId: 1, title: "x", flips: 1, guesses: 1 }));
  m.restoreSavedData({ history: won, friends: [], dailyGame: null, seenHowToPlay: true });
  runInAction(() => {
    m.dailyDishPromiseState = { dateKey: m.today, promise: Promise.resolve(dish), data: dish };
  });
  m.startDailyGame();
  m.devSolveDrink();
  assert.equal(m.streak, 3);
  assert.equal(m.spinsLeft, 2);
  m.spinDailyWheel(sliceStart("money5"));
  m.spinDailyWheel(sliceStart("money10"));
  assert.equal(m.spinsLeft, 0);
  assert.equal(m.canSpin, false);
  assert.deepEqual(m.spinRewards.map((r) => r.id), ["money5", "money10"]);
  assert.equal(m.currentBalance, START_BUDGET + 1500, "effects add up");
});

test("mystery tile: flipping it lets you open ONE prize, saved with the game", () => {
  configure({ enforceActions: "always" });
  try {
    const m = startedDailyModel();
    const tile = m.mysteryTile;
    assert.ok(tile, "the daily board has a mystery tile");
    assert.equal(m.mysteryWaiting, false, "nothing to open before it is flipped");
    m.openMystery(sliceStart("jackpot")); // too early: does nothing
    assert.equal(m.mysteryReward, null);
    const card = m.currentCards.find((c) => c.id === tile.cardId);
    m.flipCard(tile.cardId);
    assert.equal(m.mysteryWaiting, true);
    m.openMystery(sliceStart("jackpot"));
    assert.equal(m.mysteryReward.id, "jackpot");
    assert.equal(m.currentBalance, START_BUDGET - card.price + 2500);
    assert.equal(m.mysteryWaiting, false);
    m.openMystery(sliceStart("money15")); // a second open does nothing
    assert.equal(m.mysteryReward.id, "jackpot");
    assert.equal(m.canSpin, true, "the wheel is a separate draw");
    m.devResetSpin();
    assert.equal(m.mysteryWaiting, true, "the developer reset gives the prize back");
  } finally {
    configure({ enforceActions: "observed" });
  }
});

test("mystery tile: none in free play", () => {
  const m = startedDailyModel();
  runInAction(() => {
    m.activeMode = "free";
  });
  assert.equal(m.mysteryTile, null);
});

test("developer menu: pick the next prize, run a card lottery, flip the mystery tile", () => {
  configure({ enforceActions: "always" });
  try {
    const m = startedDailyModel();
    m.devSetNextReward("double");
    m.spinDailyWheel(sliceStart("freeCard")); // the chosen prize wins over the slice
    assert.equal(m.spinRewards[0].id, "double");
    assert.equal(m.devNextRewardId, null, "only for one draw");
    assert.equal(m.priceBonusList[0].percent, -100);
    const n = m.priceBonusCount;
    m.devGivePriceBonus(100);
    assert.equal(m.priceBonusList[1].percent, 100);
    assert.equal(m.priceBonusList[1].n, n + 1, "a new prize, so the board runs the lottery again");
    assert.equal(m.spinRewards.length, 1, "no draw used up");
    const tile = m.mysteryTile;
    if (tile) {
      const before = m.currentBalance;
      m.devFlipMystery();
      assert.ok(m.dailyGame.flippedIds.includes(tile.cardId));
      assert.equal(m.currentBalance, before, "free");
      assert.ok(m.mysteryWaiting);
    }
  } finally {
    configure({ enforceActions: "observed" });
  }
});

test("several bonus prizes can be active at once", () => {
  configure({ enforceActions: "always" });
  try {
    const m = startedDailyModel();
    m.devSetNextReward("halfPrice");
    m.spinDailyWheel();
    m.devGivePriceBonus(100); // e.g. the mystery tile gives a free card too
    const [half, free] = m.priceBonusList;
    assert.notEqual(half.cardId, free.cardId, "each prize gets its own card");
    const cardOf = (id) => m.currentCards.find((c) => c.id === id);
    assert.equal(m.cardPrice(cardOf(half.cardId)), Math.round(cardOf(half.cardId).price / 2), "the first one still works");
    assert.equal(m.cardPrice(cardOf(free.cardId)), 0);
    m.flipCard(free.cardId);
    assert.equal(m.priceBonusList.length, 1, "only the flipped card's prize is used up");
    assert.equal(m.priceBonusList[0].cardId, half.cardId);
  } finally {
    configure({ enforceActions: "observed" });
  }
});

test("the developer menu's 'add a day to the streak' grows the streak by one each time", () => {
  configure({ enforceActions: "always" });
  const m = observable(model, modelActions);
  m.restoreSavedData({ history: [], friends: [], dailyGame: null, seenHowToPlay: true });
  assert.equal(m.streak, 0);
  m.devAddStreakDay();
  assert.equal(m.streak, 1);
  m.devAddStreakDay();
  m.devAddStreakDay();
  assert.equal(m.streak, 3);
  assert.equal(m.spinsAllowed, 2);
});

test("the Origin card can't be flipped (or win a prize) when the dish has no known origin", () => {
  const m = startedDailyModel();
  const card = m.currentCards.find((c) => c.kind === "cuisine");
  assert.equal(m.canFlip(card), true);
  runInAction(() => {
    m.dailyDishPromiseState.data = { ...m.dailyDishPromiseState.data, cuisines: [] };
  });
  m.flipCard(card.id);
  assert.equal(m.currentBalance, START_BUDGET, "nothing was paid");
  assert.equal(m.faceDownCardIds.includes(card.id), false);
});

test("a saved score is posted to Discord, unless the player turned that off", async () => {
  configure({ enforceActions: "always" });
  try {
    const m = startedDailyModel();
    m.setPostResults(false);
    m.giveUp();
    m.scorePosted();
    assert.equal(m.discordPromiseState.promise, null);

    const other = startedDailyModel();
    other.giveUp();
    other.scorePosted();
    assert.ok(other.discordPromiseState.promise);
    await other.discordPromiseState.promise.catch(() => {});
    assert.match(other.discordPromiseState.error.message, /Not logged in/); // (no Firebase login in tests)
    assert.equal(other.scoreToPost, null, "the score itself is saved anyway");
  } finally {
    configure({ enforceActions: "observed" });
  }
});

test("posting results is on for old accounts, and the choice is restored", () => {
  const m = startedDailyModel();
  m.syncSavedData({ history: [], friends: [], dailyGame: null, seenHowToPlay: true });
  assert.equal(m.postResults, true);
  m.restoreSavedData({ postResults: false });
  assert.equal(m.postResults, false);
});

test("a change from another tab shows up here, and today's game is never lost", () => {
  configure({ enforceActions: "always" });
  try {
    const m = startedDailyModel();
    m.syncSavedData({ history: [], friends: [{ uid: "a" }], dailyGame: { ...m.dailyGame, flippedIds: ["ing-0"] }, seenHowToPlay: true });
    assert.deepEqual([...m.currentGame.flippedIds], ["ing-0"]);
    assert.equal(m.friends.length, 1);
    m.syncSavedData({ history: [], friends: [], dailyGame: null, seenHowToPlay: true });
    assert.deepEqual([...m.currentGame.flippedIds], ["ing-0"]);
  } finally {
    configure({ enforceActions: "observed" });
  }
});

test("a new day: an old game in progress is left alone at midnight, but not when you come back", () => {
  configure({ enforceActions: "always" });
  try {
    const m = startedDailyModel();
    const today = m.today;
    m.flipCard(m.currentCards[0].id);
    runInAction(() => {
      m.ready = true;
      m.today = "2026-01-01";
      m.dailyGame.dateKey = "2026-01-01";
    });
    m.checkNewDay(false);
    assert.equal(m.today, "2026-01-01");
    m.checkNewDay(true);
    assert.equal(m.today, today);
    assert.equal(m.dailyGame.dateKey, today);
    assert.equal(m.dailyGame.flippedIds.length, 0);
  } finally {
    configure({ enforceActions: "observed" });
  }
});
