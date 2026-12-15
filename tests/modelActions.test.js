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
import { makeDish } from "../src/model/gameLogic.js";
import { START_BUDGET, WRONG_GUESS_PENALTY } from "../src/model/gameRules.js";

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
