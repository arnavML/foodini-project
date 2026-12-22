// loadingService.js
// -----------------------------------------------------------------------------
// LOADING: every request the app makes because the model's STATE changed.
//
// The model never fetches anything. It only says what the game needs (which
// game is open, which day, which friend code...). The MobX reactions below
// watch that state, call the right service, and put the promise in the matching
// promise state with resolvePromise (so the views show loading, data or error).
//
//   when this changes in the model             we load
//   (loadTry: "Try again" was tapped            whatever failed, once more)
//   ready                                      the dish names for the guess box
//   dailyGame.dateKey                          that day's dish
//   the drink challenge is opened              today's drink (TheCocktailDB)
//   freeGame (a new free-play game)            a random saved dish
//   leaderboard scope, day, friends, login     the live leaderboard and friends' scores
//   login                                      the players who added or removed you (live)
//   friendRequest                              that player's profile
//
// Saving works the same way, see firebasePersistence.js.
// -----------------------------------------------------------------------------
import { resolvePromise } from "../model/resolvePromiseModel.js";
import { pickDish } from "../model/gameLogicModel.js";
import { playerError } from "../model/loadErrorModel.js";
import { drinkOfDay } from "../model/drinkLogicModel.js";
import { getDailyDish } from "./dailyDishService.js";
import { getDishList, getSavedDish, findDishWithIngredients } from "./dishCacheService.js";
import { getDrink } from "./drinkService.js";
import { watchDailyLeaderboard, watchFriendLinks, findProfile } from "./leaderboardService.js";

const realServices = { getDailyDish, getDishList, getSavedDish, getDrink, watchDailyLeaderboard, watchFriendLinks, findProfile };

// Called ONCE from main.jsx. watchFunction is MobX's reaction(check, effect).
// (The tests pass their own "services", so they need no network.)
export function connectLoading(model, watchFunction, services = realServices) {
  // ----- Names for the guess box: once per visit ------------------------------
  // (Each check below also reads model.loadTry, so "Try again" runs its effect.
  // The effect then only repeats what failed.)
  function readyCB() {
    return [model.ready, model.loadTry];
  }
  function loadDishNamesACB([ready]) {
    const state = model.dishNamesPromiseState;
    if (!ready || (state.promise && !state.error)) return;
    resolvePromise(services.getDishList(), model.dishNamesPromiseState);
  }
  watchFunction(readyCB, loadDishNamesACB);

  // ----- The daily dish -------------------------------------------------------
  function dailyDateCB() {
    return [model.ready && model.dailyGame ? model.dailyGame.dateKey : null, model.loadTry];
  }
  function loadDailyDishACB([dateKey]) {
    const state = model.dailyDishPromiseState;
    if (!dateKey || (state.dateKey === dateKey && !state.error)) return; // we already have (or are fetching) it
    state.dateKey = dateKey;
    resolvePromise(services.getDailyDish(dateKey), state);
  }
  watchFunction(dailyDateCB, loadDailyDishACB);

  // ----- The drink challenge --------------------------------------------------
  function openDrinkDateCB() {
    return [model.ready && model.activeMode === "drink" && model.drinkGame ? model.drinkGame.dateKey : null, model.loadTry];
  }
  function loadDrinkACB([dateKey]) {
    const state = model.drinkPromiseState;
    if (!dateKey || (state.dateKey === dateKey && !state.error)) return; // (after an error, opening it again tries again)
    state.dateKey = dateKey;
    resolvePromise(services.getDrink(drinkOfDay(dateKey)), state);
  }
  watchFunction(openDrinkDateCB, loadDrinkACB);

  // ----- Free play ------------------------------------------------------------
  // Never uses the recipe API: it picks a random dish from our own database,
  // which grows every day (dishCacheService.js).
  let loadedGame = null; // the free game we already asked a dish for
  function freeGameCB() {
    return [model.freeGame, model.loadTry]; // (freeGame is a new object for every new game)
  }
  function loadFreeDishACB([game]) {
    if (!game || (game === loadedGame && !model.freeDishPromiseState.error)) return;
    loadedGame = game;
    const { filters, excludeIds, playedAnswers } = model.freeDishWishes; // as they are NOW, not when the list arrives
    function pickACB(list) {
      function pickCB(rejectedIds) {
        return pickDish(list, [...excludeIds, ...rejectedIds], filters, Math.random(), playedAnswers);
      }
      return findDishWithIngredients(pickCB, services.getSavedDish).then(foundACB);
    }
    function foundACB(dish) {
      if (!dish) {
        throw playerError(
          "No dish in our database fits these filters yet (or you played them all). The database grows every day, so try other filters or come back tomorrow!",
          false,
        );
      }
      return dish;
    }
    resolvePromise(services.getDishList().then(pickACB), model.freeDishPromiseState);
  }
  watchFunction(freeGameCB, loadFreeDishACB);

  // ----- Leaderboard and friends' scores (LIVE) -------------------------------
  // Firestore listeners: today's leaderboard for the chosen scope, and today's
  // scores of all friends (for the friends list). The first answer resolves
  // the promise like a normal request; every later change in Firestore calls
  // leaderboardChanged / friendScoresChanged.
  let stopLeaderboard = null;
  let stopFriendScores = null;
  function leaderboardInputsCB() {
    return [model.leaderboardScope, model.today, model.friends.length, model.ready, model.loadTry];
  }
  function watchLeaderboardACB() {
    if (stopLeaderboard) stopLeaderboard();
    if (stopFriendScores) stopFriendScores();
    stopLeaderboard = null;
    stopFriendScores = null;
    if (!model.ready || !model.user) return; // logged out: stop listening

    function uidCB(friend) {
      return friend.uid;
    }
    const friendUids = model.friends.map(uidCB);
    const onlyUids = model.leaderboardScope === "friends" ? [model.user.uid, ...friendUids] : null;
    let firstAnswer = null;
    let failed = null;
    const promise = new Promise(function waitACB(resolve, reject) {
      firstAnswer = resolve;
      failed = reject;
    });
    function entriesACB(entries) {
      if (firstAnswer) {
        firstAnswer(entries); // the first answer resolves the promise
        firstAnswer = null;
      } else model.leaderboardChanged(promise, entries); // later ones arrive here
    }
    function errorACB(error) {
      failed(error);
    }
    resolvePromise(promise, model.leaderboardPromiseState);
    stopLeaderboard = services.watchDailyLeaderboard(model.today, onlyUids, entriesACB, errorACB);

    model.friendScoresChanged([]);
    if (!friendUids.length) return;
    function friendEntriesACB(entries) {
      model.friendScoresChanged(entries);
    }
    function ignoreErrorACB() {} // the friends list then just shows no scores
    stopFriendScores = services.watchDailyLeaderboard(model.today, friendUids, friendEntriesACB, ignoreErrorACB);
  }
  watchFunction(leaderboardInputsCB, watchLeaderboardACB);

  // ----- Who added or removed me (LIVE) ---------------------------------------
  let stopFriendLinks = null;
  function myUidCB() {
    return model.ready && model.user ? model.user.uid : null;
  }
  function watchFriendLinksACB(uid) {
    if (stopFriendLinks) stopFriendLinks();
    stopFriendLinks = null;
    if (!uid) return; // logged out: stop listening
    function profilesACB(profiles) {
      if (myUidCB() === uid) model.friendLinksChanged(profiles);
    }
    stopFriendLinks = services.watchFriendLinks(uid, profilesACB, console.error);
  }
  watchFunction(myUidCB, watchFriendLinksACB);

  // ----- Adding a friend by code ----------------------------------------------
  function friendRequestCB() {
    return model.friendRequest;
  }
  function findFriendACB(request) {
    function foundACB(profile) {
      return model.friendFound(profile); // adds the friend, or throws the reason why not
    }
    resolvePromise(request ? services.findProfile(request.code).then(foundACB) : null, model.friendPromiseState);
  }
  watchFunction(friendRequestCB, findFriendACB);
}
