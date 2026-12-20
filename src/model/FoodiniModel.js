// FoodiniModel.js
// -----------------------------------------------------------------------------
// THE MODEL: the single place where the app's STATE lives (the "M" in MVP).
//
// - main.jsx turns this plain object into a MobX observable. After that,
//   every presenter wrapped in observer() re-renders by itself when a value it
//   reads here changes. No manual "refresh" needed.
// - The model knows NOTHING about React, HTML or CSS.
// - Methods that CHANGE the state are MobX ACTIONS (listed in modelActions at
//   the bottom). main.jsx turns on enforceActions, so MobX warns if anything
//   changes the state any other way. Even Firebase (services/firebaseModel.js)
//   goes through these methods.
// - Methods called "...Effect" start network requests (side effects). They are
//   triggered by MobX reactions in main.jsx, not by the views.
// - The model never writes to Firestore itself. It only changes state
//   (history, dailyGame, scoreToPost...). Reactions in firebaseModel.js watch
//   that state and save it (persistence as a side effect of the model).
// - Getters ("get something()") become MobX "computed" values: calculated
//   from the state and cached until the state they use changes.
//
// IMPORTANT: inside methods use "this", never the name "model". main.jsx makes
// an observable COPY, and only the copy updates the screen.
// -----------------------------------------------------------------------------
import { action } from "mobx";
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
  pickDish,
  isReadyCB,
} from "./gameLogic.js";
import { START_BUDGET } from "./gameRules.js";
import { getDailyDish } from "../services/dailyDishSource.js";
import { getDishList, getSavedDish } from "../services/dishCacheSource.js";
import { getDailyLeaderboard, findProfile } from "../services/leaderboardSource.js";

// A fresh, empty game. "mode" is "daily" or "free".
function newGameProgress(mode, dateKey) {
  return {
    mode,
    dateKey,
    startedAt: Date.now(),
    flippedIds: [],
    guesses: [],
    gaveUp: false,

    spinUsed: false,
    spinReward: null,
    bonusMoney: 0,
    freeHintAvailable: false,
    nextCardDiscountPercent: 0,
    paidCardCosts: {},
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
  scoreToPost: null, // a finished daily game whose score must go to the leaderboard (firebaseModel.js posts it)
  dailyDishPromiseState: {},
  freeGame: null, // progress of the current free-play game (not saved)
  freeDishPromiseState: {},
  freePlayFilters: { cuisine: "", diet: "" },

  // ===== Guess box ===========================================================
  guessText: "",
  // The suggestion the player clicked ({ id, title }). Clicking only FILLS the
  // box; the guess counts when they press "Guess" (so a misclick costs nothing).
  pickedSuggestion: null,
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

  return computeBalance(
    this.currentCards,
    this.currentGame.flippedIds,
    this.currentGame.guesses,
    this.currentGame.bonusMoney || 0,
    this.currentGame.paidCardCosts || {}
  );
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
    if (this.pickedSuggestion && this.pickedSuggestion.title === this.guessText) return []; // already chosen
    const names = [...this.dishNamesPromiseState.data];
    if (this.currentDish) names.push({ id: this.currentDish.id, title: this.currentDish.title });
    return suggestDishNames(names, this.guessText, 6);
  },
  // How many dishes in our database are ready to play (shown on Free play).
  get readyDishCount() {
    return (this.dishNamesPromiseState.data || []).filter(isReadyCB).length;
  },
  get streak() {
    return computeStreak(this.history, this.today);
  },
  get stats() {
    return computeStats(this.history);
  },

  // ===== Login and saved data (called by services/firebaseModel.js) =========
  // Firebase told us who is logged in (user = { uid, displayName, photoURL })
  // or that nobody is (user = null).
  loginChanged(user) {
    this.authChecked = true;
    this.user = user;
    this.ready = false; // the saved data must be read (again) first
    if (!user) this.restoreSavedData(null); // forget the previous player's data
  },
  // Puts a player's saved data (already plain JS, see firebaseModel.js) into
  // the model. null = nothing saved yet.
  restoreSavedData(saved) {
    const data = saved || {};
    this.history = data.history || [];
    this.friends = data.friends || [];
    this.dailyGame = data.dailyGame || null;
    this.seenHowToPlay = Boolean(data.seenHowToPlay);
    this.scoreToPost = null;
  },
  // The saved data is in the model: from now on changes may be saved, and the
  // game can start.
  savedDataReady() {
    this.ready = true;
    if (!this.seenHowToPlay) this.openHowToPlay(); // first visit: explain the game
    this.startDailyGame(); // now we know if today's game was already started
    this.loadDishNames(); // names for the guess box (from Firestore, no API cost)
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
    resolvePromise(getDishList(), this.dishNamesPromiseState);
  },

  // Free play never uses the API: it picks a random dish from our own database
  // that you haven't played (and that isn't today's daily dish) and that
  // matches the filters. The database grows every day (dishCacheSource.js).
  startFreeGame() {
    const filters = { ...this.freePlayFilters };
    function playedIdCB(entry) {
      return entry.dishId;
    }
    const excludeIds = this.history.map(playedIdCB);
    if (this.dailyDishPromiseState.data) excludeIds.push(this.dailyDishPromiseState.data.id);

    function pickACB(list) {
      const choice = pickDish(list, excludeIds, filters, Math.random());
      if (!choice) {
        throw new Error(
          "No dish in our database fits these filters yet (or you played them all). The database grows every day, so try other filters or come back tomorrow!",
        );
      }
      return getSavedDish(choice.id);
    }

    this.activeMode = "free";
    this.freeGame = newGameProgress("free", todayKey());
    resolvePromise(getDishList().then(pickACB), this.freeDishPromiseState);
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
  effectiveCardCost(card) {
  const discount = this.currentGame?.nextCardDiscountPercent || 0;

  return Math.round(card.price * (100 - discount) / 100);
},
  canFlip(card) {
  return (
    this.currentStatus === "playing" &&
    !this.currentGame.flippedIds.includes(card.id) &&
    this.effectiveCardCost(card) <= this.currentBalance
  );
},
  flipCard(cardId) {
  const card = this.currentCards.find(function sameIdCB(c) {
    return c.id === cardId;
  });

  if (!card || !this.canFlip(card)) return;

  const game = this.currentGame;
  const paidCost = this.effectiveCardCost(card);

  game.flippedIds.push(cardId);

  game.paidCardCosts = {
    ...(game.paidCardCosts || {}),
    [cardId]: paidCost,
  };

  // The discount applies to only one card.
  game.nextCardDiscountPercent = 0;
},
spinDailyWheel() {
  const game = this.dailyGame;

  if (
  !game ||
  game.dateKey !== this.today ||
  game.spinUsed ||
  this.currentStatus !== "playing"
) {
  return;
}

  const rewards = [
    {
      type: "money",
      amount: 500,
      label: "+$5",
      description: "$5 added to your budget!",
    },
    {
      type: "hint",
      label: "FREE HINT",
      description: "You unlocked a free hint!",
    },
    {
      type: "money",
      amount: 1000,
      label: "+$10",
      description: "$10 added to your budget!",
    },
    {
      type: "discount",
      percent: 50,
      label: "50% OFF",
      description: "Your next card costs 50% less!",
    },
    {
      type: "money",
      amount: 1500,
      label: "+$15",
      description: "$15 added to your budget!",
    },
    {
      type: "money",
      amount: 2000,
      label: "+$20",
      description: "$20 added to your budget!",
    },
  ];
const index = Math.floor(Math.random() * rewards.length);
const reward = {
  ...rewards[index],
  segmentIndex: index,
};

game.spinUsed = true;
game.spinReward = reward;

  if (reward.type === "money") {
    game.bonusMoney = (game.bonusMoney || 0) + reward.amount;
  }

  if (reward.type === "hint") {
    game.freeHintAvailable = true;
  }

  if (reward.type === "discount") {
    game.nextCardDiscountPercent = reward.percent;
  }
  return index;
},

  setGuessText(text) {
    this.guessText = text;
  },

  // Clicking a suggestion only fills in the box (no money is at stake yet).
  pickSuggestion(suggestion) {
    this.pickedSuggestion = { id: suggestion.id, title: suggestion.title };
    this.guessText = suggestion.title;
  },

  clearGuessBox() {
    this.guessText = "";
    this.pickedSuggestion = null;
  },

  // Guesses what is in the box. If that text is still the clicked suggestion,
  // its recipe id is sent too (so dishes with the same name can't be mixed up).
  submitGuess() {
    if (this.currentStatus !== "playing" || !this.currentDish) return;
    const text = this.guessText.trim();
    if (!text) return;
    const picked = this.pickedSuggestion;
    const recipeId = picked && picked.title === this.guessText ? picked.id : null;
    const guess = { text, recipeId };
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

  // Runs exactly once, when a game ends: add it to the history and, for the
  // daily game, mark its score as "to post". The model does NOT talk to
  // Firestore: reactions in firebaseModel.js notice these changes and save
  // the history and post the score.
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
    if (game.mode === "daily") this.scoreToPost = entry;
  },

  // firebaseModel.js calls this once the score is on the leaderboard.
  scorePosted() {
    this.scoreToPost = null;
    this.leaderboardEffect(); // show the new score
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
      if (!theModel.friends.some(sameUidCB)) theModel.addFriendToList(profile);
      return profile;
    }
    resolvePromise(cleanCode ? findProfile(cleanCode).then(checkProfileACB) : null, this.friendPromiseState);
  },

  // (a separate action, because checkProfileACB above runs later, when
  // Firestore answers, which is outside the addFriend action)
  addFriendToList(profile) {
    this.friends.push(profile);
  },

  removeFriend(uid) {
    function otherUidCB(f) {
      return f.uid !== uid;
    }
    this.friends = this.friends.filter(otherUidCB);
  },
};

// =============================================================================
// MobX annotations for main.jsx: observable(model, modelActions).
// Every method that CHANGES the state is an action. (Getters become computed
// values by themselves. canFlip is left out on purpose: it only READS state,
// and the views call it while rendering.)
// =============================================================================
export const modelActions = {
  loginChanged: action,
  restoreSavedData: action,
  savedDataReady: action,
  setLoginError: action,
  openHowToPlay: action,
  closeHowToPlay: action,
  startDailyGame: action,
  loadDishNames: action,
  startFreeGame: action,
  setActiveMode: action,
  setFreePlayFilter: action,
  flipCard: action,
  spinDailyWheel: action,
  setGuessText: action,
  pickSuggestion: action,
  clearGuessBox: action,
  submitGuess: action,
  giveUp: action,
  finishGame: action,
  scorePosted: action,
  setLeaderboardScope: action,
  leaderboardEffect: action,
  addFriend: action,
  addFriendToList: action,
  removeFriend: action,
  
};
