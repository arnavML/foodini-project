// tests/loading.test.js
// -----------------------------------------------------------------------------
// Checks the reactions in loadingService.js: changing the model's state is
// enough to load the right thing. The services are fakes that write down every
// call, so no network is needed. MobX's strictest mode is on, and any state
// change outside an action fails the test.
// -----------------------------------------------------------------------------
import { test } from "node:test";
import assert from "node:assert/strict";
import { configure, observable, reaction } from "mobx";
import { model, modelActions } from "../src/model/FoodiniModel.js";
import { makeDish } from "../src/model/gameLogicModel.js";
import { loadErrorTexts } from "../src/model/loadErrorModel.js";
import { drinkOfDay } from "../src/model/drinkLogicModel.js";
import { connectLoading } from "../src/services/loadingService.js";
import { findDishWithIngredients } from "../src/services/dishCacheService.js";

const dish = makeDish({ id: 42, title: "Spaghetti Carbonara", cuisines: ["Italian"] }, { ingredients: [{ name: "spaghetti", price: 100 }] });
const soup = makeDish({ id: 7, title: "Tomato Soup", cuisines: [] }, { ingredients: [{ name: "tomato", price: 100 }] });
const me = { uid: "me", displayName: "Me", photoURL: null };

// Lets all waiting promises finish.
function settle() {
  return new Promise((resolve) => setTimeout(resolve, 5));
}

// Runs "play" with a connected model, the list of calls, and the listeners.
async function withConnectedModel(play, changes = {}) {
  const calls = [];
  const listeners = [];
  function fake(name, answer) {
    return function fakeCB(...args) {
      calls.push([name, ...args]);
      return Promise.resolve(answer);
    };
  }
  const services = {
    getDailyDish: fake("dailyDish", dish),
    getDishList: fake("dishList", [
      { id: 42, title: dish.title, cuisines: [], diets: [], ready: true },
      { id: 7, title: soup.title, cuisines: [], diets: [], ready: true },
    ]),
    getSavedDish: fake("savedDish", soup),
    getDrink: fake("drink", { id: 1, title: "Mojito", ingredients: [] }),
    findProfile: fake("profile", { uid: "friend", name: "Friend" }),
    watchDailyLeaderboard(dateKey, onlyUids, onEntries, onError) {
      const listener = { dateKey, onlyUids, onEntries, onError, stopped: false };
      listeners.push(listener);
      return function stopCB() {
        listener.stopped = true;
      };
    },
    watchFriendLinks(uid, onProfiles) {
      listeners.friendLinks = { uid, onProfiles, stopped: false };
      return function stopCB() {
        listeners.friendLinks.stopped = true;
      };
    },
    ...changes,
  };
  const warnings = [];
  const realWarn = console.warn;
  console.warn = (...args) => warnings.push(args.join(" "));
  configure({ enforceActions: "always" });
  try {
    const m = observable(model, modelActions);
    connectLoading(m, reaction, services);
    m.loginChanged(me);
    m.restoreSavedData({ seenHowToPlay: true });
    assert.equal(calls.length, 0, "nothing loads before the saved data is there");
    m.savedDataReady();
    await settle();
    await play(m, calls, listeners);
    assert.deepEqual(warnings, []);
  } finally {
    console.warn = realWarn;
    configure({ enforceActions: "observed" });
  }
}
function namesOf(calls) {
  return calls.map((call) => call[0]);
}

test("logging in loads the names and today's dish, once", () =>
  withConnectedModel(async (m, calls) => {
    assert.deepEqual(namesOf(calls).sort(), ["dailyDish", "dishList"]);
    assert.equal(m.currentDish.title, dish.title);
    m.startDailyGame();
    m.devResetDailyGame();
    await settle();
    assert.equal(calls.length, 2, "the same day's dish isn't loaded again");
  }));

test("opening the drink challenge loads the drink, and again only after an error", () => {
  let broken = true;
  let tries = 0;
  function getDrink(entry) {
    tries++;
    assert.ok(entry.id);
    return broken ? Promise.reject(new Error("no answer")) : Promise.resolve({ ...entry, title: entry.name, ingredients: [] });
  }
  return withConnectedModel(
    async (m) => {
      m.startDrinkGame();
      await settle();
      assert.match(m.currentDishPromiseState.error.message, /no answer/);
      broken = false;
      m.startDailyGame();
      m.startDrinkGame();
      await settle();
      assert.equal(m.currentDish.title, drinkOfDay(m.today).name);
      m.startDailyGame();
      m.startDrinkGame();
      await settle();
      assert.equal(tries, 2);
    },
    { getDrink },
  );
});

test("Try again repeats what failed, and only that", () => {
  let broken = true;
  let dishTries = 0;
  let listTries = 0;
  const changes = {
    getDailyDish() {
      dishTries++;
      return broken ? Promise.reject(new TypeError("Failed to fetch")) : Promise.resolve(dish);
    },
    getDishList() {
      listTries++;
      return Promise.resolve([]);
    },
  };
  const realError = console.error;
  console.error = () => {}; // the real error is printed for developers
  return withConnectedModel(async (m) => {
    const texts = loadErrorTexts(m.currentDishPromiseState.error);
    assert.doesNotMatch(texts.text, /fetch/);
    assert.equal(texts.canRetry, true);
    broken = false;
    m.retryLoading();
    await settle();
    assert.equal(m.currentDish.title, dish.title);
    assert.equal(m.currentDishPromiseState.error, null);
    m.retryLoading();
    await settle();
    assert.equal(dishTries, 2);
    assert.equal(listTries, 1);
  }, changes).finally(() => {
    console.error = realError;
  });
});

test("every free-play game loads a dish that isn't today's", () =>
  withConnectedModel(async (m, calls) => {
    m.startFreeGame();
    await settle();
    m.startFreeGame();
    await settle();
    const saved = calls.filter((call) => call[0] === "savedDish");
    assert.deepEqual(saved, [["savedDish", 7], ["savedDish", 7]]);
    assert.equal(m.currentDish.title, soup.title);

    m.setFreePlayFilter("cuisine", "Italian"); // nothing in the list is Italian
    m.startFreeGame();
    await settle();
    assert.match(m.currentDishPromiseState.error.message, /No dish in our database/);
    assert.equal(loadErrorTexts(m.currentDishPromiseState.error).canRetry, false);
  }));

test("the leaderboard is live and follows the scope, the friends and the login", () =>
  withConnectedModel(async (m, calls, listeners) => {
    assert.equal(listeners.length, 1);
    listeners[0].onEntries([{ uid: "a", score: 1 }]);
    await settle();
    listeners[0].onEntries([{ uid: "a", score: 1 }, { uid: "b", score: 2 }]);
    assert.equal(m.leaderboardPromiseState.data.length, 2);

    m.addFriend(" friend ");
    await settle();
    assert.deepEqual(calls.at(-1), ["profile", "friend"]);
    assert.equal(m.friendPromiseState.data.name, "Friend");
    assert.equal(m.friends.length, 1);
    assert.equal(listeners[0].stopped, true);
    listeners.at(-1).onEntries([{ uid: "friend", score: 5 }]);
    assert.equal(m.friendScores.friend.score, 5);

    m.setLeaderboardScope("friends");
    assert.deepEqual(listeners.at(-2).onlyUids, ["me", "friend"]);
    m.loginChanged(null);
    assert.ok(listeners.every((listener) => listener.stopped), "logged out: nothing listens any more");
  }));

test("a player who adds you becomes your friend, and removing works both ways", () =>
  withConnectedModel(async (m, calls, listeners) => {
    const links = listeners.friendLinks;
    assert.equal(links.uid, "me");
    function annaSays(friend, at) {
      links.onProfiles([{ uid: "anna", name: "Anna", photoURL: null, friendLinks: { me: { friend, at } } }]);
    }
    annaSays(true, 1000);
    assert.deepEqual(m.friends.map((f) => f.name), ["Anna"]);
    assert.deepEqual(m.publicFriendLinks.anna, { friend: true, at: 1000 }, "both profiles agree now");

    m.removeFriend("anna");
    annaSays(true, 1000); // her profile still has the old decision
    assert.equal(m.friends.length, 0, "a removed friend doesn't come back by itself");
    assert.equal(m.publicFriendLinks.anna.friend, false, "she can see that I removed her");

    const later = m.publicFriendLinks.anna.at + 1;
    annaSays(true, later); // she adds me again
    assert.equal(m.friends.length, 1);
    annaSays(false, later + 1); // and removes me
    assert.equal(m.friends.length, 0);
    m.loginChanged(null);
    assert.equal(links.stopped, true);
  }));

test("a wrong friend code shows why", () =>
  withConnectedModel(
    async (m) => {
      m.addFriend("nobody");
      await settle();
      assert.match(m.friendPromiseState.error.message, /No player has that friend code/);
      m.addFriend("");
      assert.equal(m.friendPromiseState.promise, null);
    },
    { findProfile: () => Promise.resolve(null) },
  ));

test("dishes without ingredients are skipped", async () => {
  const empty = { ...soup, id: 8, title: "Empty Pie", ingredients: [] };
  const read = [];
  function getSavedDish(id) {
    read.push(id);
    return Promise.resolve(id === 8 ? empty : soup);
  }
  // The picker offers the empty dish first, then the soup, then nothing.
  function pickFrom(ids) {
    return (rejectedIds) => ids.filter((id) => !rejectedIds.includes(id)).map((id) => ({ id }))[0] || null;
  }
  assert.equal((await findDishWithIngredients(pickFrom([8, 7]), getSavedDish)).title, soup.title);
  assert.deepEqual(read, [8, 7]);
  assert.equal(await findDishWithIngredients(pickFrom([8]), getSavedDish), null, "nothing playable is left");

  // and in free play: only the empty dish is left, so the player gets the message
  const getDishList = () => Promise.resolve([{ id: 8, title: "Empty Pie", cuisines: [], diets: [], ready: true }]);
  await withConnectedModel(
    async (m) => {
      m.startFreeGame();
      await settle();
      assert.match(m.currentDishPromiseState.error.message, /No dish in our database/);
    },
    { getDishList, getSavedDish },
  );
});

test("free play: the dish count follows the filters, and only an unfinished game can be resumed", () =>
  withConnectedModel(async (m) => {
    await settle();
    const all = m.matchingDishCount;
    assert.ok(all > 0);
    m.setFreePlayFilter("cuisine", "Italian"); // nothing in the list is Italian
    assert.equal(m.matchingDishCount, 0);
    m.setFreePlayFilter("cuisine", "");
    assert.equal(m.matchingDishCount, all);

    m.startFreeGame();
    await settle();
    assert.equal(m.freeGameOver, false);
    m.giveUp();
    assert.equal(m.freeGameOver, true);
    m.startFreeGame();
    assert.equal(m.freeGameOver, false);
  }));
