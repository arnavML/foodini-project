// tests/drink.test.js
// Main contributor: Radoa Ahmed
// -----------------------------------------------------------------------------
// The drink challenge: its rules, the drinks API (with a fake answer) and how
// it unlocks the pizza spin in the model.
// -----------------------------------------------------------------------------
import { test } from "node:test";
import assert from "node:assert/strict";
import { configure, observable, runInAction } from "mobx";
import { model, modelActions } from "../src/model/FoodiniModel.js";
import { makeDish } from "../src/model/gameLogicModel.js";
import { START_BUDGET, WRONG_GUESS_PENALTY } from "../src/model/gameRulesModel.js";
import { DRINKS } from "../src/model/drinkListModel.js";
import { drinkOfDay, buildDrinkCards, isCorrectDrink, suggestDrinks } from "../src/model/drinkLogicModel.js";
import { getDrink, toDrink } from "../src/services/drinkService.js";
import { modelToPersistence, persistenceToModel } from "../src/services/firebasePersistence.js";

const MOJITO = {
  strDrink: "Mojito",
  strGlass: "Highball glass",
  strAlcoholic: "Alcoholic",
  strDrinkThumb: "https://example.com/mojito.jpg",
  strInstructions: "Muddle.",
  strIngredient1: "Light rum",
  strIngredient2: "Lime",
  strIngredient3: "lime ",
  strIngredient4: "Soda water",
  strIngredient5: null,
};
const mojito = toDrink(MOJITO, { id: 11000, name: "Mojito" });
const byName = (name) => ({ id: DRINKS.find((d) => d.name === name).id, title: name });

test("every day has a drink, and none comes back before all had their day", () => {
  const seen = new Set();
  for (let i = 0; i < DRINKS.length; i++) seen.add(drinkOfDay(new Date(Date.UTC(2026, 11, 22 + i)).toISOString().slice(0, 10)).id);
  assert.equal(seen.size, DRINKS.length);
  assert.equal(new Set(DRINKS.map((d) => d.id)).size, DRINKS.length);
  assert.equal(drinkOfDay("2026-12-22"), drinkOfDay("2026-12-22"));
});

test("the API's answer becomes a small drink object and cards", () => {
  assert.deepEqual(mojito.ingredients.map((i) => i.name), ["Light rum", "Lime", "Soda water"]);
  assert.ok(mojito.ingredients[0].image.endsWith("/Light%20rum-small.png"));
  const cards = buildDrinkCards(mojito, "2026-12-22");
  assert.equal(cards.length, 3 + 4);
  assert.deepEqual(cards, buildDrinkCards(mojito, "2026-12-22"), "same places for everyone");
  const text = (id) => cards.find((c) => c.id === id).text;
  assert.equal(text("clue-glass"), "Highball glass");
  assert.equal(text("clue-letters"), "M… · 1 word");
  const price = (id) => cards.find((c) => c.id === id).price;
  assert.ok(price("ing-0") > price("ing-1"));
});

test("guesses: accents, typos and other names are fine, other drinks are not", () => {
  const right = (text, name) => isCorrectDrink({ text }, byName(name));
  assert.ok(right("pina colada", "Piña Colada"));
  assert.ok(right("mojitto", "Mojito"));
  assert.ok(right("Gin & Tonic", "Gin and Tonic"));
  assert.ok(right("martini", "Dry Martini"));
  assert.ok(right("b52", "B-52"));
  assert.ok(!right("espresso martini", "Dry Martini"));
  assert.ok(!right("white russian", "Black Russian"));
  assert.ok(!right("daiquiri", "Strawberry Daiquiri"));
  assert.ok(!right("", "Mojito"));
  for (const drink of DRINKS) {
    const title = byName(drink.name);
    assert.deepEqual(DRINKS.filter((d) => isCorrectDrink({ text: d.name }, title)).map((d) => d.name), [drink.name]);
  }
});

test("suggestions from the first letter", () => {
  const titles = (text) => suggestDrinks(text).map((d) => d.title);
  assert.ok(titles("m").includes("Mojito"));
  assert.equal(titles("m")[0], "Mai Tai");
  assert.deepEqual(titles("pina"), ["Piña Colada"]);
  assert.deepEqual(titles(""), []);
});

test("the drinks API: asks for the right drink, and explains a failure", async () => {
  const realFetch = globalThis.fetch;
  try {
    let url = "";
    globalThis.fetch = async (u) => ((url = u), Response.json({ drinks: [MOJITO] }));
    assert.equal((await getDrink({ id: 11000, name: "Mojito" })).title, "Mojito");
    assert.ok(url.endsWith("/lookup.php?i=11000"));
    globalThis.fetch = async () => new Response("", { status: 429 });
    await assert.rejects(getDrink({ id: 1, name: "x" }), /429/);
    globalThis.fetch = async () => Response.json({ drinks: null });
    await assert.rejects(getDrink({ id: 1, name: "x" }), /could not be found/);
  } finally {
    globalThis.fetch = realFetch;
  }
});

const dish = makeDish({ id: 42, title: "Spaghetti Carbonara", cuisines: ["Italian"] }, { ingredients: [{ name: "spaghetti", price: 100 }] });
// A model on the daily board, with the drink already "loaded".
function dailyModel() {
  const m = observable(model, modelActions);
  m.restoreSavedData({ seenHowToPlay: true });
  runInAction(() => {
    m.dailyDishPromiseState = { dateKey: m.today, promise: Promise.resolve(dish), data: dish };
    m.drinkPromiseState = { dateKey: m.today, promise: Promise.resolve(mojito), data: mojito };
  });
  m.startDailyGame();
  return m;
}

test("solving the drink unlocks the spin and changes nothing else", () => {
  configure({ enforceActions: "always" });
  try {
    const m = dailyModel();
    assert.equal(m.spinLocked, true);
    m.spinDailyWheel(0);
    assert.equal(m.spinRewards.length, 0, "locked: no spin");

    m.startDrinkGame();
    assert.equal(m.currentDish.title, "Mojito");
    m.flipCard("ing-0");
    m.setGuessText("negroni");
    m.submitGuess();
    assert.equal(m.currentBalance, START_BUDGET - 2400 - WRONG_GUESS_PENALTY);
    m.setGuessText("mojito");
    m.submitGuess();
    assert.equal(m.drinkResult, "won");
    assert.equal(m.history.length, 0);
    assert.equal(m.scoreToPost, null);

    m.startDailyGame();
    assert.equal(m.currentBalance, START_BUDGET, "the dish still has all its money");
    assert.equal(m.canSpin, true);
    m.spinDailyWheel(0);
    assert.equal(m.spinRewards.length, 1);
  } finally {
    configure({ enforceActions: "observed" });
  }
});

test("losing the drink means no spin today, also after a reload", () => {
  const m = dailyModel();
  m.startDrinkGame();
  m.giveUp();
  m.startDailyGame();
  assert.equal(m.drinkResult, "lost");
  assert.equal(m.canSpin, false);
  assert.equal(m.spinLocked, false, "and no second try");
  m.startDrinkGame();
  assert.equal(m.activeMode, "daily");

  const saved = JSON.parse(JSON.stringify({ drinkGame: m.drinkGame }));
  const later = observable(model, modelActions);
  later.restoreSavedData(saved);
  assert.equal(later.drinkResult, "lost");
  runInAction(() => {
    later.drinkGame.dateKey = "2020-01-01";
  });
  assert.equal(later.drinkResult, null, "a new day, a new drink");
});

// A daily board with a full streak: the three days before today were won.
function streakModel() {
  const m = dailyModel();
  m.devAddStreakDay();
  m.devAddStreakDay();
  m.devAddStreakDay();
  assert.equal(m.streak, 3);
  return m;
}

test("a full streak gives a free spin, and losing the drink only loses the other one", () => {
  const m = streakModel();
  assert.equal(m.spinsLeft, 1, "free, before the drink is played");
  assert.equal(m.canSpin, true);
  assert.equal(m.spinLocked, true, "the drink can unlock one more");
  m.startDrinkGame();
  m.giveUp();
  m.startDailyGame();
  assert.equal(m.spinsLeft, 1, "the free spin is still there");
  assert.equal(m.spinLocked, false);
  m.spinDailyWheel(0);
  m.spinDailyWheel(0); // does nothing
  assert.equal(m.spinRewards.length, 1);
  assert.equal(m.canSpin, false);
});

test("with a full streak, the free spin and the drink's spin work in any order, never more than two", () => {
  const first = streakModel();
  first.spinDailyWheel(0); // the free spin first
  assert.equal(first.canSpin, false);
  assert.equal(first.spinLocked, true, "the drink still has a spin");
  first.startDrinkGame();
  first.setGuessText("mojito");
  first.submitGuess();
  first.startDailyGame();
  assert.equal(first.spinsLeft, 1);

  const second = streakModel();
  second.devSolveDrink(); // the drink first
  assert.equal(second.spinsLeft, 2);

  for (const m of [first, second]) {
    for (let i = 0; i < 4; i++) m.spinDailyWheel(0);
    assert.equal(m.spinRewards.length, 2);
    assert.equal(m.spinLocked, false);
    m.devResetDrink();
    assert.equal(m.spinRewards.length, 0, "the developer menu gives both back");
    assert.equal(m.spinsLeft, 1);
  }
});

test("the developer menu can start the drink over, without touching the dish", () => {
  const m = dailyModel();
  m.flipCard(m.currentCards[0].id);
  m.startDrinkGame();
  m.setGuessText("mojito");
  m.submitGuess();
  m.startDailyGame();
  assert.equal(m.canSpin, true);
  m.devResetDrink();
  assert.equal(m.spinLocked, true, "locked again");
  assert.equal(m.dailyGame.flippedIds.length, 1);

  // on the drink board itself: a fresh board
  m.startDrinkGame();
  m.flipCard("ing-0");
  m.devResetDrink();
  assert.equal(m.activeMode, "drink");
  assert.equal(m.currentGame.flippedIds.length, 0);
  assert.equal(m.currentBalance, START_BUDGET);
});

test("resetting the drink brings it back after the spin was used, or the day was finished", () => {
  const m = dailyModel();
  m.devSolveDrink();
  m.spinDailyWheel(0);
  assert.equal(m.spinsLeft, 0);
  m.devResetDrink();
  assert.equal(m.spinLocked, true);
  m.startDrinkGame();
  assert.equal(m.activeMode, "drink");

  m.startDailyGame();
  m.giveUp();
  assert.equal(m.history.length, 1);
  m.devResetDrink();
  assert.equal(m.currentStatus, "playing");
  assert.equal(m.history.length, 0);
  assert.equal(m.spinLocked, true);
});

// Two open copies of the app (tabs, or phone and laptop) with a fake Firestore
// between them, wired like firebasePersistence.js: a change in one copy is
// saved, and arrives in the other one, which may save again.
function twoCopies() {
  let server = {};
  const copies = [dailyModel(), dailyModel()];
  const known = copies.map(() => ({}));
  function saveCB(copy, i) {
    const data = modelToPersistence(copy);
    const changed = Object.keys(data).filter((name) => JSON.stringify(data[name]) !== JSON.stringify(known[i][name]));
    if (!changed.length) return;
    known[i] = data;
    for (const name of changed) server = { ...server, [name]: data[name] };
    copies.forEach((other, j) => {
      if (j === i) return;
      known[j] = structuredClone(server);
      persistenceToModel(structuredClone(server), other);
      saveCB(other, j);
    });
  }
  copies.forEach((copy) => runInAction(() => (copy.ready = true)));
  saveCB(copies[0], 0);
  return {
    copies,
    act(i, change) {
      change(copies[i]);
      saveCB(copies[i], i);
    },
  };
}

test("a drink reset in one open copy isn't undone by another copy", () => {
  const { copies, act } = twoCopies();
  const [a, b] = copies;
  for (const reset of ["devResetDrink", "devResetDailyGame"]) {
    act(0, (m) => m.devSolveDrink());
    assert.equal(b.drinkResult, "won", "the unlock arrives in the other copy");
    act(1, (m) => m[reset]());
    assert.equal(b.spinLocked, true, reset);
    assert.equal(a.spinLocked, true, reset);
  }
  // a copy that had the drink open goes back to the daily board
  act(0, (m) => m.startDrinkGame());
  a.syncSavedData({ ...modelToPersistence(a), drinkGame: null });
  assert.equal(a.activeMode, "daily");
  assert.equal(a.drinkGame, null);
});

test("a used free spin is used in every open copy", () => {
  const { copies, act } = twoCopies();
  const [a, b] = copies;
  for (let i = 0; i < 3; i++) act(0, (m) => m.devAddStreakDay());
  assert.equal(b.spinsLeft, 1);
  act(0, (m) => m.spinDailyWheel(0));
  assert.equal(b.spinsLeft, 0);
  assert.equal(b.spinLocked, true);
  act(1, (m) => m.devSolveDrink());
  assert.equal(a.spinsLeft, 1);
  act(1, (m) => m.spinDailyWheel(0));
  assert.equal(a.spinsLeft, 0);
  assert.equal(a.spinRewards.length, 2);
});
