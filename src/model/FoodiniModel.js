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
//   changes the state any other way. Even Firebase (services/firebasePersistence.js)
//   goes through these methods.
// - Methods called "...Effect" start network requests (side effects). They are
//   triggered by MobX reactions in main.jsx, not by the views.
// - The model never writes to Firestore itself. It only changes state
//   (history, dailyGame, scoreToPost...). Reactions in firebasePersistence.js watch
//   that state and save it (persistence as a side effect of the model).
// - Getters ("get something()") become MobX "computed" values: calculated
//   from the state and cached until the state they use changes.
//
// IMPORTANT: inside methods use "this", never the name "model". main.jsx makes
// an observable COPY, and only the copy updates the screen.
// -----------------------------------------------------------------------------
import { action } from "mobx";
import { resolvePromise } from "./resolvePromiseModel.js";
import { todayKey, previousDateKey } from "./dateModel.js";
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
  discountedPrice,
  pickSpinReward,
  findSpinReward,
  guessEffectsState,
  spinsPerDay,
  pickMysteryTile,
  isWrongCB,
  dishAnswer,
  historyAnswer,
} from "./gameLogicModel.js";
import { drinkOfDay, buildDrinkCards, isCorrectDrink, suggestDrinks } from "./drinkLogicModel.js";
import { START_BUDGET, MIN_AFTER_SPIN, WRONG_GUESS_PENALTY } from "./gameRulesModel.js";
import { getDrink } from "../services/drinkService.js";
import { getDailyDish } from "../services/dailyDishService.js";
import { getDishList, getSavedDish } from "../services/dishCacheService.js";
import { postToDiscord } from "../services/discordService.js";
import { watchDailyLeaderboard, findProfile } from "../services/leaderboardService.js";

// The live leaderboard listeners (Firestore onSnapshot) that are running, so
// they can be stopped before new ones start. Not part of the observable state.
let stopLeaderboard = null;
let stopFriendScores = null;

// A fresh, empty game. "mode" is "daily", "free" or "drink" (the drink challenge).
// Ids of the daily-bonus draws of a game. (Games saved before draws became a
// list have a single spinRewardId.)
function spinIdsOf(game) {
  if (!game) return [];
  if (game.spinRewardIds) return game.spinRewardIds;
  return game.spinRewardId ? [game.spinRewardId] : [];
}

function newGameProgress(mode, dateKey) {
  return {
    mode,
    dateKey,
    startedAt: Date.now(), // also used as the card-shuffle seed in free play
    flippedIds: [], // ids of the cards the player has paid for, in order
    guesses: [], // { text, recipeId, correct }
    gaveUp: false,
    // Daily spin (only used in the daily game, see spinDailyWheel):
    spinRewardIds: [], // today's draws (ids from SPIN_REWARDS), oldest first
    bonusMoney: 0, // cents the spin added to the budget
    // Price prizes on the board: [{ cardId, percent, n }] = this card costs
    // percent % less until it is flipped (negative = more). Several can be on
    // the board at once, each on its own card. n numbers them (1, 2, ...), so
    // the board's lottery animation knows which ones it hasn't shown yet.
    priceBonuses: [],
    priceBonusCount: 0, // how many price prizes there have been today (the last n)
    paidPrices: {}, // cardId -> cents really paid for it (after a discount)
    guessEffects: [], // shields and curses, oldest first: { kind, after } (see guessEffectsState)
    // Mystery tile (daily game only, see openMystery):
    mysteryRewardId: null, // what the mystery tile gave (an id from SPIN_REWARDS)
  };
}

// Games saved before several prizes could be active kept ONE price prize
// (priceBonus) and ONE shield/curse (guessEffect). These read both kinds.
function priceBonusesOf(game) {
  if (game.priceBonuses) return game.priceBonuses;
  return game.priceBonus ? [game.priceBonus] : [];
}
function priceBonusCountOf(game) {
  if (game.priceBonusCount !== undefined) return game.priceBonusCount;
  return game.priceBonus ? game.priceBonus.n : 0;
}
// A card was flipped: its price prizes are used up.
function removePriceBonuses(game, cardId) {
  function otherCardCB(bonus) {
    return bonus.cardId !== cardId;
  }
  const left = priceBonusesOf(game).filter(otherCardCB);
  if (left.length === priceBonusesOf(game).length) return;
  game.priceBonusCount = priceBonusCountOf(game);
  game.priceBonuses = left;
  game.priceBonus = null; // (old saves)
}
function guessEffectsOf(game) {
  if (game.guessEffects) return game.guessEffects;
  return game.guessEffect ? [game.guessEffect] : [];
}

// Gives a daily-bonus prize (an entry of SPIN_REWARDS) to a game. Used by both
// the pizza wheel and the mystery tile. "balance" is the money left right now,
// "faceDownIds" the cards not flipped yet, and pickNumber (0 up to 1) picks
// the card a price prize lands on: a card that has no price prize yet if
// there is one, so prizes don't cancel each other out.
function applyBonusReward(game, reward, balance, faceDownIds, pickNumber) {
  if (reward.type === "money") {
    // a loss never takes you below MIN_AFTER_SPIN (a bonus can't end the game)
    const mostItMayTake = Math.min(0, MIN_AFTER_SPIN - balance);
    const amount = reward.amount < 0 ? Math.max(reward.amount, mostItMayTake) : reward.amount;
    game.bonusMoney = (game.bonusMoney || 0) + amount;
  }
  if (reward.type === "price" && faceDownIds.length) {
    const bonuses = priceBonusesOf(game);
    function freeCB(id) {
      return !bonuses.some(function onCardCB(bonus) {
        return bonus.cardId === id;
      });
    }
    const free = faceDownIds.filter(freeCB);
    const choices = free.length ? free : faceDownIds; // every card has one: it stacks
    const index = Math.min(choices.length - 1, Math.floor(pickNumber * choices.length));
    const n = priceBonusCountOf(game) + 1;
    // new arrays/objects (not changes inside the old ones), so MobX and the save reaction see them
    game.priceBonuses = [...bonuses, { cardId: choices[index], percent: reward.percent, n }];
    game.priceBonusCount = n;
    game.priceBonus = null; // (old saves)
  }
  if (reward.type === "shield" || reward.type === "curse") {
    const effect = { kind: reward.type, after: game.guesses.filter(isWrongCB).length };
    game.guessEffects = [...guessEffectsOf(game), effect];
    game.guessEffect = null; // (old saves)
  }
}

export const model = {
  // ===== Who is playing (set by firebasePersistence.js) ===========================
  user: null, // { uid, displayName, photoURL } or null when logged out
  authChecked: false, // false until Firebase told us if someone is logged in
  ready: false, // true once this user's saved data has been read from Firestore
  loginError: "", // shown on the login screen if signing in failed

  // ===== "How to play" pop-up =================================================
  seenHowToPlay: false, // saved in Firestore: has this player seen it once?
  showHowToPlay: false, // is the pop-up open right now?

  // ===== Saved in Firestore per user ========================================
  history: [], // finished games, see gameLogicModel.js "history entry"
  friends: [], // { uid, name, photoURL }
  postResults: true, // post my finished daily games to our Discord channel? (a choice in "How to play")

  // ===== The games ==========================================================
  today: todayKey(),
  activeMode: "daily", // which game the board shows: "daily", "free" or "drink"
  dailyGame: null, // progress of today's daily game (saved, so a reload can't cheat)
  scoreToPost: null, // a finished daily game whose score must go to the leaderboard (firebasePersistence.js posts it)
  dailyDishPromiseState: {},
  discordPromiseState: { promise: null, data: null, error: null }, // posting today's result, see discordEffect
  // The drink challenge: the same game with a drink. Solving it unlocks today's
  // pizza spin. Saved like the daily game. When it ends it gets a "result".
  drinkGame: null,
  drinkPromiseState: {},
  freeGame: null, // progress of the current free-play game (not saved)
  freeDishPromiseState: {},
  freePlayFilters: { cuisine: "", diet: "" },
  // Developer menu only (not saved): the prize the next draw (wheel or mystery
  // tile) gives instead of a random one, an id from SPIN_REWARDS, or null.
  devNextRewardId: null,
  // Developer menu only (not saved): show the mystery tile as this kind
  // ("scratch" / "cookie") instead of the day's pick, or null. devMysteryOpens
  // counts the menu's "open it now" clicks, so the pop-up opens every time.
  devMysteryKind: null,
  devMysteryOpens: 0,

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
  friendScores: {}, // uid -> today's leaderboard entry of each friend who has played (live)
  friendPromiseState: {},

  // ===== Computed values (read-only, calculated from the state above) =======
  get currentGame() {
    if (this.activeMode === "drink") return this.drinkGame;
    return this.activeMode === "daily" ? this.dailyGame : this.freeGame;
  },
  get currentDishPromiseState() {
    if (this.activeMode === "drink") return this.drinkPromiseState;
    return this.activeMode === "daily" ? this.dailyDishPromiseState : this.freeDishPromiseState;
  },
  get currentDish() {
    return this.currentDishPromiseState.data;
  },
  get currentCards() {
    if (!this.currentDish || !this.currentGame) return [];
    if (this.currentGame.mode === "drink") return buildDrinkCards(this.currentDish, this.currentGame.dateKey);
    const seed = this.currentGame.mode === "daily" ? this.currentGame.dateKey : String(this.currentGame.startedAt);
    return buildCards(this.currentDish, seed);
  },
  get currentBalance() {
    if (!this.currentGame) return START_BUDGET;
    const game = this.currentGame;
    // (|| for games saved before the daily spin existed)
    const bonus = (game.bonusMoney || 0) + guessEffectsState(game.guesses, guessEffectsOf(game)).change;
    return computeBalance(this.currentCards, game.flippedIds, game.guesses, bonus, game.paidPrices || {});
  },
  get currentStatus() {
    if (!this.currentGame) return "playing";
    return computeStatus(this.currentBalance, this.currentGame.guesses, this.currentGame.gaveUp);
  },
  get currentShareText() {
    if (!this.currentGame) return "";
    return makeShareText(this.currentGame, this.currentBalance, this.currentStatus);
  },
  // Today's daily-bonus results (entries of SPIN_REWARDS), oldest first,
  // and the latest one (or null).
  get spinRewards() {
    return spinIdsOf(this.dailyGame).map(findSpinReward).filter(Boolean);
  },
  get spinReward() {
    const rewards = this.spinRewards;
    return rewards.length ? rewards[rewards.length - 1] : null;
  },
  // Draws allowed today (a streak earns an extra one) and how many are left.
  get spinsAllowed() {
    return spinsPerDay(this.streak);
  },
  get spinsLeft() {
    return Math.max(0, this.spinsAllowed - spinIdsOf(this.dailyGame).length);
  },
  // What the NEXT wrong guess costs ($0 if a shield is waiting for it,
  // double if a curse is). Shown next to the guess box.
  get nextWrongGuessCost() {
    const game = this.currentGame;
    if (!game) return WRONG_GUESS_PENALTY;
    const next = guessEffectsState(game.guesses, guessEffectsOf(game)).next;
    if (next === "shield") return 0;
    if (next === "curse") return 2 * WRONG_GUESS_PENALTY;
    return WRONG_GUESS_PENALTY;
  },
  // Today's shields and curses with whether each one was used yet:
  // [{ kind, used }], oldest first.
  get guessEffectList() {
    const game = this.currentGame;
    if (!game) return [];
    const effects = guessEffectsOf(game);
    const used = guessEffectsState(game.guesses, effects).used;
    return effects.map(function withUseCB(effect, index) {
      return { kind: effect.kind, used: used[index] };
    });
  },
  // How many price prizes there have been today (the newest one's n).
  get priceBonusCount() {
    return this.currentGame ? priceBonusCountOf(this.currentGame) : 0;
  },
  // The price prizes still on the board: [{ cardId, percent, n }], oldest first.
  get priceBonusList() {
    return this.currentGame ? priceBonusesOf(this.currentGame) : [];
  },
  // Ids of the cards on the board that are still face down.
  get faceDownCardIds() {
    const game = this.currentGame;
    if (!game) return [];
    function faceDownCB(card) {
      return !game.flippedIds.includes(card.id);
    }
    function idCB(card) {
      return card.id;
    }
    // (an Origin card that can't be flipped must not win a price prize)
    return this.currentCards.filter(faceDownCB).filter(this.cardAvailable, this).map(idCB);
  },
  // Today's mystery tile { cardId, kind } on the daily board (null elsewhere).
  get mysteryTile() {
    const game = this.currentGame;
    if (!game || game.mode !== "daily") return null;
    const tile = pickMysteryTile(this.currentCards, game.dateKey);
    if (tile && this.devMysteryKind) return { ...tile, kind: this.devMysteryKind };
    return tile;
  },
  // What the mystery tile gave (an entry of SPIN_REWARDS), or null.
  get mysteryReward() {
    return findSpinReward((this.dailyGame && this.dailyGame.mysteryRewardId) || null);
  },
  // The mystery tile is flipped but its prize isn't opened yet (and the game
  // is still going, so the prize can still matter).
  get mysteryWaiting() {
    const tile = this.mysteryTile;
    return (
      Boolean(tile) &&
      this.currentGame.flippedIds.includes(tile.cardId) &&
      !this.currentGame.mysteryRewardId &&
      this.currentStatus === "playing"
    );
  },
  // How today's drink challenge ended: "won", "lost", or null (not finished).
  get drinkResult() {
    const game = this.drinkGame;
    return (game && game.dateKey === this.today && game.result) || null;
  },
  // Is there a spin on this board that the drink challenge can still unlock?
  get spinLocked() {
    return this.spinPossible && !this.drinkResult;
  },
  // Can the player draw right now? Only once today's drink is solved.
  get canSpin() {
    return this.spinPossible && this.drinkResult === "won";
  },
  // A draw makes sense: we are on the daily board, that game is still going,
  // and draws are left today.
  get spinPossible() {
    return (
      this.activeMode === "daily" &&
      Boolean(this.dailyGame) &&
      this.dailyGame.dateKey === this.today &&
      this.spinsLeft > 0 &&
      this.currentStatus === "playing"
    );
  },
  // Suggestions under the guess box. Filtered right here in the browser from
  // the name list, so typing costs NO API calls. The current dish is always
  // added to the list (otherwise you could never pick the right answer).
  // (If the list failed to load we show nothing: a list holding ONLY the
  // answer would give it away!)
  get guessSuggestions() {
    if (this.activeMode === "drink") {
      const chosen = this.pickedSuggestion && this.pickedSuggestion.title === this.guessText;
      return chosen ? [] : suggestDrinks(this.guessText);
    }
    if (!this.dishNamesPromiseState.data) return [];
    if (this.pickedSuggestion && this.pickedSuggestion.title === this.guessText) return []; // already chosen
    const names = [...this.dishNamesPromiseState.data];
    if (this.currentDish) names.push({ id: this.currentDish.id, title: this.currentDish.title });
    return suggestDishNames(names, this.guessText);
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

  // ===== Login and saved data (called by services/firebasePersistence.js) =========
  // Firebase told us who is logged in (user = { uid, displayName, photoURL })
  // or that nobody is (user = null).
  loginChanged(user) {
    this.authChecked = true;
    this.user = user;
    this.ready = false; // the saved data must be read (again) first
    if (!user) this.restoreSavedData(null); // forget the previous player's data
  },
  // Puts a player's saved data (already plain JS, see firebasePersistence.js) into
  // the model. null = nothing saved yet.
  restoreSavedData(saved) {
    const data = saved || {};
    this.history = data.history || [];
    this.friends = data.friends || [];
    this.dailyGame = data.dailyGame || null;
    this.drinkGame = data.drinkGame || null;
    this.seenHowToPlay = Boolean(data.seenHowToPlay);
    this.postResults = data.postResults !== false; // (on, unless the player turned it off)
    this.scoreToPost = null;
    resolvePromise(null, this.discordPromiseState);
  },
  // The player's data changed somewhere else (Foodini is open in another tab
  // or on their phone): show the same here. Today's game stays if the new data
  // has none for today.
  syncSavedData(saved) {
    this.history = saved.history;
    this.friends = saved.friends;
    this.seenHowToPlay = saved.seenHowToPlay;
    this.postResults = saved.postResults !== false;
    if (saved.drinkGame) this.drinkGame = saved.drinkGame;
    if (saved.dailyGame) {
      this.dailyGame = saved.dailyGame;
      this.checkNewDay(true); // the other copy may already be playing a new day's dish
    }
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

  setPostResults(yes) {
    this.postResults = yes;
  },

  // ===== Starting games ======================================================
  startDailyGame() {
    this.today = todayKey();
    this.activeMode = "daily";
    // Keep saved progress if it is from today, otherwise start fresh.
    if (!this.dailyGame || this.dailyGame.dateKey !== this.today) {
      this.dailyGame = newGameProgress("daily", this.today);
      resolvePromise(null, this.discordPromiseState); // (yesterday's post)
    }
    // Only fetch if we don't already have (or are fetching) today's dish.
    if (this.dailyDishPromiseState.dateKey !== this.today) {
      this.dailyDishPromiseState.dateKey = this.today;
      resolvePromise(getDailyDish(this.today), this.dailyDishPromiseState);
    }
    this.clearGuessBox();
  },

  // Opens the drink challenge (from the locked pizza). One drink a day, the
  // same for everyone; its progress is saved, so a reload can't start it over.
  startDrinkGame() {
    if (!this.spinLocked) return;
    if (!this.drinkGame || this.drinkGame.dateKey !== this.today) this.drinkGame = newGameProgress("drink", this.today);
    const state = this.drinkPromiseState;
    if (state.dateKey !== this.today || state.error) {
      state.dateKey = this.today;
      resolvePromise(getDrink(drinkOfDay(this.today)), state);
    }
    this.activeMode = "drink";
    this.clearGuessBox();
  },

  // Loads the guess-box names once per visit (from Firestore, see dishCacheService.js).
  loadDishNames() {
    if (this.dishNamesPromiseState.promise) return;
    resolvePromise(getDishList(), this.dishNamesPromiseState);
  },

  // Free play never uses the recipe API: it picks a random dish from our own database
  // that you haven't played (and that isn't today's daily dish) and that
  // matches the filters. The database grows every day (dishCacheService.js).
  startFreeGame() {
    const filters = { ...this.freePlayFilters };
    function playedIdCB(entry) {
      return entry.dishId;
    }
    const excludeIds = this.history.map(playedIdCB);
    const playedAnswers = this.history.map(historyAnswer);
    if (this.dailyDishPromiseState.data) {
      excludeIds.push(this.dailyDishPromiseState.data.id);
      playedAnswers.push(dishAnswer(this.dailyDishPromiseState.data));
    }

    function pickACB(list) {
      const choice = pickDish(list, excludeIds, filters, Math.random(), playedAnswers);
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

  // Called at midnight and every time the player comes back to the tab
  // (main.jsx), so a tab that stays open doesn't show yesterday's dish.
  // At midnight itself a game you are in the middle of is left alone: it
  // still counts for its own day.
  checkNewDay(cameBack) {
    if (!this.ready || this.today === todayKey()) return;
    const game = this.currentGame;
    const busy = Boolean(game) && game.mode !== "free" && this.currentStatus === "playing" && game.flippedIds.length + game.guesses.length > 0;
    if (busy && !cameBack) return;
    if (this.activeMode !== "free") this.startDailyGame();
    else this.today = todayKey(); // free play goes on; the Daily tab starts the new game
  },

  setActiveMode(mode) {
    if (mode === "free" && !this.freeGame) return; // nothing to show yet
    this.activeMode = mode;
  },

  setFreePlayFilter(name, value) {
    this.freePlayFilters[name] = value;
  },

  // ===== Playing =============================================================
  // What this card costs (or cost): what was paid if it is flipped, otherwise
  // its price after today's spin discount, if there is one.
  cardPrice(card) {
    const game = this.currentGame;
    if (!game) return card.price;
    if (game.flippedIds.includes(card.id)) return (game.paidPrices || {})[card.id] ?? card.price;
    // (two prizes on one card only happen when every card has one: both apply)
    function applyCB(price, bonus) {
      return bonus.cardId === card.id ? discountedPrice(price, bonus.percent) : price;
    }
    return priceBonusesOf(game).reduce(applyCB, card.price);
  },
  // Every card can be flipped, except the Origin card of a dish without a
  // known origin: nobody should pay for an empty card.
  cardAvailable(card) {
    return card.kind !== "cuisine" || this.currentDish.cuisines.length > 0;
  },
  // Can the player pay for this card right now?
  canFlip(card) {
    return (
      this.cardAvailable(card) &&
      this.currentStatus === "playing" &&
      !this.currentGame.flippedIds.includes(card.id) &&
      this.cardPrice(card) < this.currentBalance // you must keep some money left to guess
    );
  },

  flipCard(cardId) {
    const card = this.currentCards.find(function sameIdCB(c) {
      return c.id === cardId;
    });
    if (!card || !this.canFlip(card)) return;
    const game = this.currentGame;
    // A new object (not a new key on the old one), so MobX and the save
    // reaction both see the change.
    game.paidPrices = { ...(game.paidPrices || {}), [cardId]: this.cardPrice(card) };
    removePriceBonuses(game, cardId); // used up
    game.flippedIds.push(cardId);
  },

  // The daily spin ("The wheel"). randomNumber (0 up to 1) picks the slice; tests pass
  // their own. The reward is saved with the daily game, so reloading the page
  // can't give a second spin.
  spinDailyWheel(randomNumber = Math.random(), cardNumber = Math.random()) {
    if (!this.canSpin) return;
    const game = this.dailyGame;
    const reward = this.takeDevReward() || pickSpinReward(randomNumber);
    game.spinRewardIds = [...spinIdsOf(game), reward.id]; // a new array, so the save reaction sees it
    applyBonusReward(game, reward, this.currentBalance, this.faceDownCardIds, cardNumber);
  },
  // Opens the prize of the flipped mystery tile (once). Like the wheel, the
  // prize is saved with the daily game, so reloading can't draw it again.
  openMystery(randomNumber = Math.random(), cardNumber = Math.random()) {
    if (!this.mysteryWaiting) return;
    const game = this.dailyGame;
    const reward = this.takeDevReward() || pickSpinReward(randomNumber);
    game.mysteryRewardId = reward.id;
    applyBonusReward(game, reward, this.currentBalance, this.faceDownCardIds, cardNumber);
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
    guess.correct = this.currentGame.mode === "drink" ? isCorrectDrink(guess, this.currentDish) : isCorrectGuess(guess, this.currentDish);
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
  // Firestore: reactions in firebasePersistence.js notice these changes and save
  // the history and post the score.
  finishGame() {
    const game = this.currentGame;
    const won = this.currentStatus === "won";
    if (game.mode === "drink") {
      game.result = won ? "won" : "lost"; // no score, history or leaderboard: it only unlocks the spin
      return;
    }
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

  // ===== Developer tools (devMenuPresenter.jsx, for testing only) ==========
  // Like every change, these are saved by the reactions in firebasePersistence.js.
  // Today's daily game starts over: no flips, no guesses, spin unused, and
  // today's entry leaves the history. (The leaderboard keeps the first score
  // posted today: firestore.rules allow one post per player per day.)
  devResetDailyGame() {
    const today = todayKey();
    function notTodayCB(entry) {
      return !(entry.mode === "daily" && entry.dateKey === today);
    }
    this.today = today;
    this.history = this.history.filter(notTodayCB);
    this.dailyGame = newGameProgress("daily", today);
    this.drinkGame = null; // the drink challenge too
    this.scoreToPost = null;
    this.activeMode = "daily";
    this.clearGuessBox();
  },
  // Today's draws can be used again (their effects are taken back).
  devResetSpin() {
    const game = this.dailyGame;
    if (!game) return;
    game.spinRewardIds = [];
    game.spinRewardId = null; // (old saves)
    game.mysteryRewardId = null; // the mystery tile's prize can be opened again
    game.bonusMoney = 0;
    game.priceBonus = null; // (old saves)
    game.priceBonuses = []; // (the count stays, so a new prize gets a new number)
    game.priceBonusCount = priceBonusCountOf(game);
    game.guessEffect = null;
    game.guessEffects = [];
  },
  // Skip the drink challenge: today's spin is unlocked right away.
  devSolveDrink() {
    this.drinkGame = { ...newGameProgress("drink", this.today), result: "won" };
    if (this.activeMode === "drink") this.activeMode = "daily";
  },
  // The next draw gives this prize (id from SPIN_REWARDS; null = random again).
  devSetNextReward(rewardId) {
    this.devNextRewardId = rewardId;
  },
  // Used once by a draw: the prize the developer menu asked for, or null.
  takeDevReward() {
    const reward = findSpinReward(this.devNextRewardId);
    this.devNextRewardId = null;
    return reward;
  },
  // A price prize on a random face-down card right now (no draw used up), so
  // the card lottery can be tested again and again. percent as in SPIN_REWARDS.
  devGivePriceBonus(percent) {
    const game = this.currentGame;
    if (!game || !this.faceDownCardIds.length) return;
    applyBonusReward(game, { type: "price", percent }, this.currentBalance, this.faceDownCardIds, Math.random());
  },
  // Turns over today's mystery tile for free (its prize then waits to be opened).
  devFlipMystery() {
    const tile = this.mysteryTile;
    const game = this.dailyGame;
    if (!tile || !game || game.flippedIds.includes(tile.cardId)) return;
    game.paidPrices = { ...(game.paidPrices || {}), [tile.cardId]: 0 };
    removePriceBonuses(game, tile.cardId);
    game.flippedIds.push(tile.cardId);
  },
  // Opens the mystery tile as a scratch card or fortune cookie right now, as
  // often as you like: flips the tile for free if needed and lets its prize
  // be drawn again (a prize it gave before stays in effect).
  devOpenMystery(kind) {
    const game = this.dailyGame;
    if (!this.mysteryTile || !game) return;
    this.devMysteryKind = kind;
    game.mysteryRewardId = null;
    this.devFlipMystery();
    this.devMysteryOpens = this.devMysteryOpens + 1;
  },
  // Extra money in the game on the board (added like a spin bonus).
  devAddMoney(cents) {
    const game = this.currentGame;
    if (!game) return;
    game.bonusMoney = (game.bonusMoney || 0) + cents;
  },
  // One more day on the streak: a won daily game is added on the day just
  // before the streak starts (replacing a lost game there), so the streak
  // grows by one. For testing the streak pizza and the extra spin.
  devAddStreakDay() {
    const history = this.history;
    function wonOnCB(day) {
      function sameDayWonCB(entry) {
        return entry.mode === "daily" && entry.dateKey === day && entry.won;
      }
      return history.some(sameDayWonCB);
    }
    let day = wonOnCB(this.today) ? this.today : previousDateKey(this.today);
    while (wonOnCB(day)) day = previousDateKey(day);
    function otherDayCB(entry) {
      return !(entry.mode === "daily" && entry.dateKey === day);
    }
    this.history = history.filter(otherDayCB).concat({
      dateKey: day,
      mode: "daily",
      dishId: 0,
      title: "Test day (developer menu)",
      image: null,
      score: 5000,
      won: true,
      flips: 3,
      guesses: 1,
    });
  },
  // Forget every finished game (stats, streak, chart start from zero).
  devClearHistory() {
    this.history = [];
  },

  // firebasePersistence.js calls this once the score is on the leaderboard.
  scorePosted() {
    const entry = this.scoreToPost;
    this.scoreToPost = null;
    this.leaderboardEffect(); // show the new score
    if (entry && this.postResults) this.discordEffect(entry.dateKey);
  },
  // Tells our Discord channel about it. Only after the score is saved, because
  // the server reads it from the leaderboard.
  discordEffect(dateKey) {
    resolvePromise(postToDiscord(dateKey), this.discordPromiseState);
  },

  // ===== Side effects (called from reactions in main.jsx) ===================
  setLeaderboardScope(scope) {
    this.leaderboardScope = scope;
  },

  // Starts LIVE listeners (see watchDailyLeaderboard): today's leaderboard
  // for the chosen scope, and today's scores of all friends (for the friends
  // list). The first answer fills leaderboardPromiseState like a normal
  // promise (so SuspenseView shows the loading image until then); every later
  // change in Firestore calls leaderboardChanged / friendScoresChanged.
  leaderboardEffect() {
    if (stopLeaderboard) stopLeaderboard();
    if (stopFriendScores) stopFriendScores();
    stopLeaderboard = null;
    stopFriendScores = null;
    if (!this.user) return;
    const theModel = this;
    function uidCB(friend) {
      return friend.uid;
    }
    const friendUids = this.friends.map(uidCB);
    const onlyUids = this.leaderboardScope === "friends" ? [this.user.uid, ...friendUids] : null;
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
      } else theModel.leaderboardChanged(promise, entries); // later ones arrive here
    }
    function errorACB(error) {
      if (failed) failed(error);
    }
    resolvePromise(promise, this.leaderboardPromiseState);
    stopLeaderboard = watchDailyLeaderboard(this.today, onlyUids, entriesACB, errorACB);

    this.friendScores = {};
    if (!friendUids.length) return;
    function friendEntriesACB(entries) {
      theModel.friendScoresChanged(entries);
    }
    function ignoreErrorACB() {} // the friends list then just shows no scores
    stopFriendScores = watchDailyLeaderboard(this.today, friendUids, friendEntriesACB, ignoreErrorACB);
  },
  // A live update of the leaderboard (only if it belongs to the current listener).
  leaderboardChanged(promise, entries) {
    if (this.leaderboardPromiseState.promise === promise) this.leaderboardPromiseState.data = entries;
  },
  friendScoresChanged(entries) {
    const scores = {};
    function rememberCB(entry) {
      scores[entry.uid] = entry;
    }
    entries.forEach(rememberCB);
    this.friendScores = scores;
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
  startDrinkGame: action,
  devSolveDrink: action,
  setActiveMode: action,
  setFreePlayFilter: action,
  flipCard: action,
  spinDailyWheel: action,
  openMystery: action,
  setGuessText: action,
  pickSuggestion: action,
  clearGuessBox: action,
  submitGuess: action,
  giveUp: action,
  finishGame: action,
  scorePosted: action,
  discordEffect: action,
  setPostResults: action,
  devResetDailyGame: action,
  devResetSpin: action,
  devAddMoney: action,
  devAddStreakDay: action,
  devSetNextReward: action,
  takeDevReward: action,
  devGivePriceBonus: action,
  devFlipMystery: action,
  devOpenMystery: action,
  devClearHistory: action,
  checkNewDay: action,
  syncSavedData: action,
  setLeaderboardScope: action,
  leaderboardEffect: action,
  leaderboardChanged: action,
  friendScoresChanged: action,
  addFriend: action,
  addFriendToList: action,
  removeFriend: action,
};
