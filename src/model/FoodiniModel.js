// FoodiniModel.js
// -----------------------------------------------------------------------------
// THE MODEL: the single place where the app's STATE lives (the "M" in MVP).
//
// - main.jsx turns this plain object into a MobX observable. After that,
//   every presenter wrapped in observer() re-renders by itself when a value it
//   reads here changes. No manual "refresh" needed.
// - The model knows NOTHING about React, HTML or CSS.
// - Methods called "...Effect" start network requests (side effects). They are
//   triggered by MobX reactions in main.jsx, not by the views.
// - Getters ("get something()") become MobX "computed" values: calculated
//   from the state and cached until the state they use changes.
//
// IMPORTANT: inside methods use "this", never the name "model". main.jsx makes
// an observable COPY, and only the copy updates the screen.
// -----------------------------------------------------------------------------
import { resolvePromise } from "./resolvePromise.js";
import { todayKey } from "./dateUtils.js";
import {
  buildCards,
  computeBalance,
  computeStatus,
  isCorrectGuess,
  makeShareText,
  computeStreak,
  computeStats,
  suggestDishNames,
  pickUnusedDish,
} from "./gameLogic.js";
import { START_BUDGET, FREE_PLAY_NEW_DISHES_PER_DAY } from "./gameRules.js";
import { findRandomDish, fetchDishById } from "../services/foodSource.js";
import { getDailyDish } from "../services/dailyDishSource.js";
import { getDishNames, findCachedDish, rememberDish } from "../services/dishCacheSource.js";
import { saveDailyScore, getDailyLeaderboard, findProfile } from "../services/leaderboardSource.js";

// A fresh, empty game. "mode" is "daily" or "free".
function newGameProgress(mode, dateKey) {
  return {
    mode,
    dateKey,
    startedAt: Date.now(), // also used as the card-shuffle seed in free play
    flippedIds: [], // ids of the cards the player has paid for, in order
    guesses: [], // { text, recipeId, correct }
    gaveUp: false,
  };
}

export const model = {
  // ===== Who is playing (set by firebaseModel.js) ===========================
  user: null, // { uid, displayName, photoURL } or null when logged out
  authChecked: false, // false until Firebase told us if someone is logged in
  ready: false, // true once this user's saved data has been read from Firestore
  loginError: "", // shown on the login screen if signing in failed

  // ===== "How to play" pop-up =================================================
  seenHowToPlay: false, // saved in Firestore: has this player seen it once?
  showHowToPlay: false, // is the pop-up open right now?

  // ===== Saved in Firestore per user ========================================
  history: [], // finished games, see gameLogic.js "history entry"
  friends: [], // { uid, name, photoURL }

  // ===== The games ==========================================================
  today: todayKey(),
  activeMode: "daily", // which game the board shows: "daily" or "free"
  dailyGame: null, // progress of today's daily game (saved, so a reload can't cheat)
  dailyDishPromiseState: {},
  freeGame: null, // progress of the current free-play game (not saved)
  freeDishPromiseState: {},
  freePlayFilters: { cuisine: "", diet: "" },
  // How many NEW dishes (= API requests) this player fetched for free play today.
  // Saved in Firestore, so reloading doesn't reset it. Protects our API quota.
  freeFetches: { dateKey: "", count: 0 },

  // ===== Guess box ===========================================================
  guessText: "",
  // Dish names for the suggestions, loaded ONCE from Firestore (not per letter!)
  dishNamesPromiseState: {},

  // ===== Leaderboard & friends ===============================================
  leaderboardScope: "everyone", // "everyone" or "friends"
  leaderboardPromiseState: {},
  friendPromiseState: {},

  // ===== Computed values (read-only, calculated from the state above) =======
  get currentGame() {
    return this.activeMode === "daily" ? this.dailyGame : this.freeGame;
  },
  get currentDishPromiseState() {
    return this.activeMode === "daily" ? this.dailyDishPromiseState : this.freeDishPromiseState;
  },
  get currentDish() {
    return this.currentDishPromiseState.data;
  },
  get currentCards() {
    if (!this.currentDish || !this.currentGame) return [];
    const seed = this.currentGame.mode === "daily" ? this.currentGame.dateKey : String(this.currentGame.startedAt);
    return buildCards(this.currentDish, seed);
  },
  get currentBalance() {
    if (!this.currentGame) return START_BUDGET;
    return computeBalance(this.currentCards, this.currentGame.flippedIds, this.currentGame.guesses);
  },
  get currentStatus() {
    if (!this.currentGame) return "playing";
    return computeStatus(this.currentBalance, this.currentGame.guesses, this.currentGame.gaveUp);
  },
  get currentShareText() {
    if (!this.currentGame) return "";
    return makeShareText(this.currentGame, this.currentBalance, this.currentStatus);
  },
  // Suggestions under the guess box. Filtered right here in the browser from
  // the name list, so typing costs NO API calls. The current dish is always
  // added to the list (otherwise you could never pick the right answer).
  // (If the list failed to load we show nothing: a list holding ONLY the
  // answer would give it away!)
  get guessSuggestions() {
    if (!this.dishNamesPromiseState.data) return [];
    const names = [...this.dishNamesPromiseState.data];
    if (this.currentDish) names.push({ id: this.currentDish.id, title: this.currentDish.title });
    return suggestDishNames(names, this.guessText, 6);
  },
  get freePlayNewDishesLeft() {
    const usedToday = this.freeFetches.dateKey === todayKey() ? this.freeFetches.count : 0;
    return Math.max(0, FREE_PLAY_NEW_DISHES_PER_DAY - usedToday);
  },
  get streak() {
    return computeStreak(this.history, this.today);
  },
  get stats() {
    return computeStats(this.history);
  },

  // ===== Small UI actions ====================================================
  setLoginError(text) {
    this.loginError = text;
  },
  openHowToPlay() {
    this.showHowToPlay = true;
  },
  closeHowToPlay() {
    this.showHowToPlay = false;
    this.seenHowToPlay = true; // saved, so it doesn't pop up again next visit
  },

  // ===== Starting games ======================================================
  startDailyGame() {
    this.today = todayKey();
    this.activeMode = "daily";
    // Keep saved progress if it is from today, otherwise start fresh.
    if (!this.dailyGame || this.dailyGame.dateKey !== this.today) {
      this.dailyGame = newGameProgress("daily", this.today);
    }
    // Only fetch if we don't already have (or are fetching) today's dish.
    if (this.dailyDishPromiseState.dateKey !== this.today) {
      this.dailyDishPromiseState.dateKey = this.today;
      resolvePromise(getDailyDish(this.today), this.dailyDishPromiseState);
    }
    this.clearGuessBox();
  },

  // Loads the guess-box names once per visit (from Firestore, see dishCacheSource.js).
  loadDishNames() {
    if (this.dishNamesPromiseState.promise) return;
    resolvePromise(getDishNames(), this.dishNamesPromiseState);
  },

  // Free play saves API points: first we look for a dish that is already saved
  // in Firestore (and that you haven't played, and isn't today's daily dish).
  // Only if there is none do we fetch a new one, max a few times per day:
  // a random unplayed dish from our stored name list (the same list the daily
  // dish comes from), or, when filters are set, a Spoonacular search (the
  // name list doesn't know cuisines or diets).
  startFreeGame() {
    const theModel = this;
    const filters = { ...this.freePlayFilters };
    function playedIdCB(entry) {
      return entry.dishId;
    }
    const excludeIds = this.history.map(playedIdCB);
    if (this.dailyDishPromiseState.data) excludeIds.push(this.dailyDishPromiseState.data.id);

    function fetchNewDishIfNeededACB(cachedDish) {
      if (cachedDish) return cachedDish;
      if (theModel.freePlayNewDishesLeft <= 0) {
        throw new Error(
          "You have played every saved dish with these filters, and today's new dishes are used up. Try other filters, or come back tomorrow!",
        );
      }
      const today = todayKey();
      const usedToday = theModel.freeFetches.dateKey === today ? theModel.freeFetches.count : 0;
      theModel.freeFetches = { dateKey: today, count: usedToday + 1 };
      function rememberACB(newDish) {
        rememberDish(newDish).catch(console.error); // next players can reuse it
        return newDish;
      }
      function pickFromNameListACB(names) {
        const choice = pickUnusedDish(names, excludeIds, Math.random());
        if (!choice) return findRandomDish(filters); // played them all!
        return fetchDishById(choice.id);
      }
      const hasFilters = filters.cuisine || filters.diet;
      const newDish = hasFilters ? findRandomDish(filters) : getDishNames().then(pickFromNameListACB);
      return newDish.then(rememberACB);
    }

    this.activeMode = "free";
    this.freeGame = newGameProgress("free", todayKey());
    resolvePromise(findCachedDish(filters, excludeIds).then(fetchNewDishIfNeededACB), this.freeDishPromiseState);
    this.clearGuessBox();
  },

  setActiveMode(mode) {
    if (mode === "free" && !this.freeGame) return; // nothing to show yet
    this.activeMode = mode;
  },

  setFreePlayFilter(name, value) {
    this.freePlayFilters[name] = value;
  },

  // ===== Playing =============================================================
  // Can the player pay for this card right now?
  canFlip(card) {
    return (
      this.currentStatus === "playing" &&
      !this.currentGame.flippedIds.includes(card.id) &&
      card.price < this.currentBalance // you must keep some money left to guess
    );
  },

  flipCard(cardId) {
    const card = this.currentCards.find(function sameIdCB(c) {
      return c.id === cardId;
    });
    if (!card || !this.canFlip(card)) return;
    this.currentGame.flippedIds.push(cardId);
  },

  setGuessText(text) {
    this.guessText = text;
  },

  clearGuessBox() {
    this.guessText = "";
  },

  // recipeId is given when the player clicked an autocomplete suggestion.
  submitGuess(text, recipeId) {
    if (this.currentStatus !== "playing" || !this.currentDish) return;
    if (!text || !text.trim()) return;
    const guess = { text: text.trim(), recipeId: recipeId || null };
    guess.correct = isCorrectGuess(guess, this.currentDish);
    this.currentGame.guesses.push(guess);
    this.clearGuessBox();
    if (this.currentStatus !== "playing") this.finishGame();
  },

  giveUp() {
    if (this.currentStatus !== "playing") return;
    this.currentGame.gaveUp = true;
    this.finishGame();
  },

  // Runs exactly once, when a game ends: save it in the history and, for the
  // daily game, post the score to today's leaderboard.
  finishGame() {
    const game = this.currentGame;
    const won = this.currentStatus === "won";
    const entry = {
      dateKey: game.dateKey,
      mode: game.mode,
      dishId: this.currentDish.id,
      title: this.currentDish.title,
      image: this.currentDish.image,
      score: won ? this.currentBalance : 0,
      won,
      flips: game.flippedIds.length,
      guesses: game.guesses.length,
    };
    function sameDailyCB(e) {
      return e.mode === "daily" && e.dateKey === game.dateKey;
    }
    if (game.mode === "daily" && this.history.some(sameDailyCB)) return; // already saved
    this.history.push(entry);

    if (game.mode === "daily" && this.user) {
      const theModel = this;
      function reloadLeaderboardACB() {
        theModel.leaderboardEffect();
      }
      saveDailyScore(game.dateKey, this.user, entry).then(reloadLeaderboardACB).catch(console.error);
    }
  },

  // ===== Side effects (called from reactions in main.jsx) ===================
  setLeaderboardScope(scope) {
    this.leaderboardScope = scope;
  },

  leaderboardEffect() {
    if (!this.user) return;
    function uidCB(friend) {
      return friend.uid;
    }
    const onlyUids = this.leaderboardScope === "friends" ? [this.user.uid, ...this.friends.map(uidCB)] : null;
    resolvePromise(getDailyLeaderboard(this.today, onlyUids), this.leaderboardPromiseState);
  },

  // ===== Friends ==============================================================
  addFriend(code) {
    const theModel = this;
    const cleanCode = (code || "").trim();
    function checkProfileACB(profile) {
      if (!profile) throw new Error("No player has that friend code.");
      if (profile.uid === theModel.user.uid) throw new Error("That is your own code!");
      function sameUidCB(f) {
        return f.uid === profile.uid;
      }
      if (!theModel.friends.some(sameUidCB)) theModel.friends.push(profile);
      return profile;
    }
    resolvePromise(cleanCode ? findProfile(cleanCode).then(checkProfileACB) : null, this.friendPromiseState);
  },

  removeFriend(uid) {
    function otherUidCB(f) {
      return f.uid !== uid;
    }
    this.friends = this.friends.filter(otherUidCB);
  },
};
