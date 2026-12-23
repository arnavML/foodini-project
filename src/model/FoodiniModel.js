// FoodiniModel.js
// Main contributors: Arnav, Radoa Ahmed and Jima Khadrou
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
// - The model never loads or saves anything itself (it imports no service). It
//   only changes state (dailyGame, freeGame, scoreToPost...). MobX reactions watch
//   that state: services/loadingService.js loads what the game needs,
//   services/firebasePersistence.js saves it, and services/settingsPersistence.js
//   saves the settings of this browser (side effects of the model).
// - Getters ("get something()") become MobX "computed" values: calculated
//   from the state and cached until the state they use changes.
//
// IMPORTANT: inside methods use "this", never the name "model". main.jsx makes
// an observable COPY, and only the copy updates the screen.
// -----------------------------------------------------------------------------
import { action } from "mobx";
import { todayKey } from "./dateModel.js";
import { buildCards, computeBalance, computeStatus, isReadyCB, makeShareText } from "./gameLogicModel.js";
import { discountedPrice, findSpinReward, guessEffectsState, pickMysteryTile, pickSpinReward, spinsPerDay } from "./bonusLogicModel.js";
import { dishAnswer, historyAnswer, isCorrectGuess, suggestDishNames } from "./dishNameModel.js";
import { computeStats, computeStreak } from "./statsLogicModel.js";
import { buildDrinkCards, isCorrectDrink, suggestDrinks } from "./drinkLogicModel.js";
import { newGameProgress, applyBonusReward, turnCard } from "./gameProgressModel.js";
import { newFriendLink, allFriendLinks, applyFriendLinks } from "./friendLinksModel.js";
import { playerError } from "./loadErrorModel.js";
import { devTools, devToolActions } from "./devToolsModel.js";
import { START_BUDGET, WRONG_GUESS_PENALTY } from "./gameRulesModel.js";

export const model = {
  // ===== Who is playing (set by firebasePersistence.js) ===========================
  user: null, // { uid, displayName, photoURL } or null when logged out
  authChecked: false, // false until Firebase told us if someone is logged in
  ready: false, // true once this user's saved data has been read from Firestore
  loginError: "", // shown on the login screen if signing in failed
  loginRequest: null, // { type: "login" } or { type: "logout" }: a button was clicked (firebasePersistence.js does it)

  // ===== Settings of this browser (saved by services/settingsPersistence.js) =====
  soundOn: true, // sound effects and vibration
  devMenuOn: false, // the developer menu

  // ===== "How to play" pop-up =================================================
  seenHowToPlay: false, // saved in Firestore: has this player seen it once?
  showHowToPlay: false, // is the pop-up open right now?

  // ===== Saved in Firestore per user ========================================
  history: [], // finished games, see statsLogicModel.js "history entry"
  friends: [], // { uid, name, photoURL }
  friendLinks: {}, // my decisions about friends: { uid: { friend, at } }, see friendLinksModel.js

  // ===== The games ==========================================================
  today: todayKey(),
  activeMode: "daily", // which game the board shows: "daily", "free" or "drink"
  dailyGame: null, // progress of today's daily game (saved, so a reload can't cheat)
  scoreToPost: null, // a finished daily game whose score must go to the leaderboard (firebasePersistence.js posts it)
  dailyDishPromiseState: {},
  // The drink challenge: the same game with a drink. Solving it unlocks today's
  // pizza spin. Saved like the daily game. When it ends it gets a "result".
  drinkGame: null,
  drinkPromiseState: {},
  freeGame: null, // progress of the current free-play game (not saved)
  freeGameOver: false, // is that game finished? (then there is nothing to resume)
  freeDishPromiseState: {},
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
  loadTry: 0, // how often "Try again" was tapped after a loading error (not saved)

  // ===== Leaderboard & friends ===============================================
  leaderboardScope: "everyone", // "everyone" or "friends"
  leaderboardPromiseState: {},
  friendScores: {}, // uid -> today's leaderboard entry of each friend who has played (live)
  friendRequest: null, // { code } of the friend we are adding (loadingService.js looks it up)
  friendPromiseState: {},

  // ===== Computed values (read-only, calculated from the state above) =======
  // The game on the board, its dish (or drink) and its cards. Which one it is
  // depends on activeMode.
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
  // The seed shuffles the cards: the date gives everyone the same daily board,
  // and the start time gives every free game its own.
  get currentCards() {
    if (!this.currentDish || !this.currentGame) return [];
    if (this.currentGame.mode === "drink") return buildDrinkCards(this.currentDish, this.currentGame.dateKey);
    const seed = this.currentGame.mode === "daily" ? this.currentGame.dateKey : String(this.currentGame.startedAt);
    return buildCards(this.currentDish, seed);
  },
  // The money left, in cents. It is never stored: it is always calculated from
  // what the player did, so it can't get out of step.
  get currentBalance() {
    if (!this.currentGame) return START_BUDGET;
    const game = this.currentGame;
    const bonus = game.bonusMoney + guessEffectsState(game.guesses, game.guessEffects).change;
    return computeBalance(this.currentCards, game.flippedIds, game.guesses, bonus, game.paidPrices);
  },
  // "playing", "won" or "lost".
  get currentStatus() {
    if (!this.currentGame) return "playing";
    return computeStatus(this.currentBalance, this.currentGame.guesses, this.currentGame.gaveUp);
  },
  // The emoji summary to paste to friends (result page).
  get currentShareText() {
    if (!this.currentGame) return "";
    return makeShareText(this.currentGame, this.currentBalance, this.currentStatus);
  },
  // Today's daily-bonus results (entries of SPIN_REWARDS), oldest first,
  // and the latest one (or null).
  get spinRewards() {
    return this.dailyGame ? this.dailyGame.spinRewardIds.map(findSpinReward) : [];
  },
  get spinReward() {
    const rewards = this.spinRewards;
    return rewards.length ? rewards[rewards.length - 1] : null;
  },
  // The most spins there can be today: one for the drink, and a free one with a
  // full streak.
  get spinsAllowed() {
    return spinsPerDay(this.streak);
  },
  // The spins that can be used right now. The free one is always ready; the
  // other one only counts once the drink is solved.
  get spinsLeft() {
    const unlocked = this.drinkResult === "won" ? this.spinsAllowed : this.spinsAllowed - 1;
    return Math.max(0, unlocked - this.spinRewards.length);
  },
  // What the NEXT wrong guess costs ($0 if a shield is waiting for it,
  // double if a curse is). Shown next to the guess box.
  get nextWrongGuessCost() {
    const game = this.currentGame;
    if (!game) return WRONG_GUESS_PENALTY;
    const next = guessEffectsState(game.guesses, game.guessEffects).next;
    if (next === "shield") return 0;
    if (next === "curse") return 2 * WRONG_GUESS_PENALTY;
    return WRONG_GUESS_PENALTY;
  },
  // Today's shields and curses with whether each one was used yet:
  // [{ kind, used }], oldest first.
  get guessEffectList() {
    const game = this.currentGame;
    if (!game) return [];
    const used = guessEffectsState(game.guesses, game.guessEffects).used;
    function withUseCB(effect, index) {
      return { kind: effect.kind, used: used[index] };
    }
    return game.guessEffects.map(withUseCB);
  },
  // How many price prizes there have been today (the newest one's n).
  get priceBonusCount() {
    return this.currentGame ? this.currentGame.priceBonusCount : 0;
  },
  // The price prizes still on the board: [{ cardId, percent, n }], oldest first.
  get priceBonusList() {
    return this.currentGame ? this.currentGame.priceBonuses : [];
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
    return this.dailyGame ? findSpinReward(this.dailyGame.mysteryRewardId) : null;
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
  // (Also true while the free spin of a full streak is waiting.)
  get spinLocked() {
    return this.spinPossible && !this.drinkResult && this.spinRewards.length < this.spinsAllowed;
  },
  // Can the player spin right now?
  get canSpin() {
    return this.spinPossible && this.spinsLeft > 0;
  },
  // A spin makes sense: we are on the daily board and that game is still going.
  get spinPossible() {
    return (
      this.activeMode === "daily" &&
      Boolean(this.dailyGame) &&
      this.dailyGame.dateKey === this.today &&
      this.currentStatus === "playing"
    );
  },
  // Suggestions under the guess box. Filtered right here in the browser from
  // the name list, so typing costs NO API calls. The current dish is always
  // added to the list (otherwise you could never pick the right answer).
  // (If the list failed to load we show nothing: a list holding ONLY the
  // answer would give it away!)
  get guessSuggestions() {
    const picked = this.pickedSuggestion;
    if (picked && picked.title === this.guessText) return []; // already chosen
    if (this.activeMode === "drink") return suggestDrinks(this.guessText);
    if (!this.dishNamesPromiseState.data) return [];
    const names = [...this.dishNamesPromiseState.data];
    if (this.currentDish) names.push({ id: this.currentDish.id, title: this.currentDish.title });
    return suggestDishNames(names, this.guessText);
  },
  // How many dishes in our database are ready to play (null = not loaded yet).
  get readyDishCount() {
    const list = this.dishNamesPromiseState.data;
    return list ? list.filter(isReadyCB).length : null;
  },
  // What the next free-play dish should NOT be: a dish you played before, or
  // today's daily dish.
  get freeDishLimits() {
    function playedIdCB(entry) {
      return entry.dishId;
    }
    const dailyDish = this.dailyDishPromiseState.data;
    const dailyIds = dailyDish ? [dailyDish.id] : [];
    const dailyAnswers = dailyDish ? [dishAnswer(dailyDish)] : [];
    return {
      dailyIds,
      playedIds: this.history.map(playedIdCB),
      usedAnswers: [...this.history.map(historyAnswer), ...dailyAnswers],
    };
  },
  // Daily wins in a row, and the numbers of the Stats page. Also calculated
  // from the history, never stored.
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
    this.friendLinks = data.friendLinks || {};
    this.dailyGame = data.dailyGame || null;
    this.drinkGame = data.drinkGame || null;
    this.seenHowToPlay = Boolean(data.seenHowToPlay);
    this.scoreToPost = null;
  },
  // The player's data changed somewhere else (Foodini is open in another tab
  // or on their phone): show the same here. Today's game stays if the new data
  // has none for today.
  syncSavedData(saved) {
    this.history = saved.history;
    this.friends = saved.friends;
    this.friendLinks = saved.friendLinks || {};
    this.seenHowToPlay = saved.seenHowToPlay;
    // Also when it is null (the drink was reset there). Keeping the old one here
    // would save it straight back, and undo the reset in both copies.
    this.drinkGame = saved.drinkGame || null;
    if (!this.drinkGame && this.activeMode === "drink") this.activeMode = "daily";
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
  },

  // ===== Small UI actions ====================================================
  setLoginError(text) {
    this.loginError = text;
  },
  // The player wants to log in or out. The model only remembers the request: a
  // reaction in firebasePersistence.js sees it and asks Firebase. (A new object
  // every time, so a second click counts too.)
  requestLogin() {
    this.loginError = "";
    this.loginRequest = { type: "login" };
  },
  requestLogout() {
    this.loginRequest = { type: "logout" };
  },
  setSoundOn(on) {
    this.soundOn = on;
  },
  setDevMenuOn(on) {
    this.devMenuOn = on;
  },
  openHowToPlay() {
    this.showHowToPlay = true;
  },
  closeHowToPlay() {
    this.showHowToPlay = false;
    this.seenHowToPlay = true; // saved, so it doesn't pop up again next visit
  },

  // "Try again" after a loading error: loadingService.js notices the new number
  // and repeats the requests that failed.
  retryLoading() {
    this.loadTry += 1;
  },

  // ===== Starting games ======================================================
  // (The dish or drink itself is loaded by loadingService.js, which notices the
  // new game.)
  startDailyGame() {
    this.today = todayKey();
    this.activeMode = "daily";
    // Keep saved progress if it is from today, otherwise start fresh.
    if (!this.dailyGame || this.dailyGame.dateKey !== this.today) {
      this.dailyGame = newGameProgress("daily", this.today);
    }
    this.clearGuessBox();
  },

  // Opens the drink challenge (from the banner or the locked pizza). One drink a day, the
  // same for everyone; its progress is saved, so a reload can't start it over.
  startDrinkGame() {
    if (!this.spinLocked) return;
    if (!this.drinkGame || this.drinkGame.dateKey !== this.today) this.drinkGame = newGameProgress("drink", this.today);
    this.activeMode = "drink";
    this.clearGuessBox();
  },

  // A random dish (loadingService.js picks it, see freeDishLimits).
  startFreeGame() {
    this.activeMode = "free";
    this.freeGame = newGameProgress("free", todayKey());
    this.freeGameOver = false;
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

  // Shows another game on the board (free play's "Resume" button).
  setActiveMode(mode) {
    if (mode === "free" && !this.freeGame) return; // nothing to show yet
    this.activeMode = mode;
  },

  // ===== Playing =============================================================
  // What this card costs (or cost): what was paid if it is flipped, otherwise
  // its price after the price prizes on it, if there are any.
  cardPrice(card) {
    const game = this.currentGame;
    if (!game) return card.price;
    if (game.flippedIds.includes(card.id)) return game.paidPrices[card.id];
    // (two prizes on one card only happen when every card has one: both apply)
    function applyCB(price, bonus) {
      return bonus.cardId === card.id ? discountedPrice(price, bonus.percent) : price;
    }
    return game.priceBonuses.reduce(applyCB, card.price);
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

  // Pays for a card and turns it over.
  flipCard(cardId) {
    const card = this.currentCards.find(function sameIdCB(c) {
      return c.id === cardId;
    });
    if (!card || !this.canFlip(card)) return;
    turnCard(this.currentGame, cardId, this.cardPrice(card));
  },

  // The daily spin ("The wheel"). randomNumber (0 up to 1) picks the slice; tests pass
  // their own. The reward is saved with the daily game, so reloading the page
  // can't give a second spin.
  spinDailyWheel(randomNumber = Math.random(), cardNumber = Math.random()) {
    if (!this.canSpin) return;
    const game = this.dailyGame;
    const reward = this.takeDevReward() || pickSpinReward(randomNumber);
    game.spinRewardIds = [...game.spinRewardIds, reward.id];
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

  // The player typed in the guess box.
  setGuessText(text) {
    this.guessText = text;
  },

  // Clicking a suggestion only fills in the box (no money is at stake yet).
  pickSuggestion(suggestion) {
    this.pickedSuggestion = { id: suggestion.id, title: suggestion.title };
    this.guessText = suggestion.title;
  },

  // After a guess, and when another game comes on the board.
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

  // The player gives up: the game is lost, with a score of $0.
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
    if (game.mode === "free") this.freeGameOver = true;
    if (game.mode === "daily") this.scoreToPost = entry;
  },

  // ===== Developer tools (devToolsModel.js, for testing only) ================
  ...devTools,

  // firebasePersistence.js calls this once the score is on the leaderboard.
  scorePosted() {
    this.scoreToPost = null;
  },

  // ===== Leaderboard (its live updates come from loadingService.js) ==========
  // "everyone" or "friends".
  setLeaderboardScope(scope) {
    this.leaderboardScope = scope;
  },

  // A live update of the leaderboard.
  leaderboardChanged(entries) {
    this.leaderboardPromiseState.data = entries;
  },
  // A live update of the friends' scores: the list becomes { uid: entry }, so the
  // friends list can look up each friend.
  friendScoresChanged(entries) {
    const scores = {};
    function rememberCB(entry) {
      scores[entry.uid] = entry;
    }
    entries.forEach(rememberCB);
    this.friendScores = scores;
  },

  // ===== Friends ==============================================================
  // Asks for a friend by code. loadingService.js looks the code up, then calls
  // friendFound below.
  addFriend(code) {
    const cleanCode = (code || "").trim();
    this.friendRequest = cleanCode ? { code: cleanCode } : null;
  },
  // loadingService.js calls this with the profile that has the code (or null).
  // An error thrown here is shown under the friend-code box.
  friendFound(profile) {
    if (!profile) throw playerError("No player has that friend code.");
    if (profile.uid === this.user.uid) throw playerError("That is your own code!");
    function sameUidCB(f) {
      return f.uid === profile.uid;
    }
    if (!this.friends.some(sameUidCB)) {
      const { uid, name, photoURL } = profile;
      this.friends.push({ uid, name, photoURL });
    }
    this.friendLinks[profile.uid] = newFriendLink(true, this.friendLinks[profile.uid]);
    return profile;
  },

  // Removing works for both sides: the decision is saved in friendLinks, and the
  // other player's app sees it.
  removeFriend(uid) {
    function otherUidCB(f) {
      return f.uid !== uid;
    }
    this.friends = this.friends.filter(otherUidCB);
    this.friendLinks[uid] = newFriendLink(false, this.friendLinks[uid]);
  },

  // What my public profile says about my friends (firebasePersistence.js saves it).
  get publicFriendLinks() {
    return allFriendLinks(this.friends, this.friendLinks);
  },
  // Live: the players who added or removed ME (loadingService.js listens).
  friendLinksChanged(profiles) {
    const changed = applyFriendLinks(this.user.uid, this.friends, this.friendLinks, profiles);
    if (!changed) return;
    this.friends = changed.friends;
    this.friendLinks = changed.friendLinks;
  },
};

// =============================================================================
// MobX annotations for main.jsx: observable(model, modelActions).
// Every method that CHANGES the state is an action. (Getters become computed
// values by themselves. cardPrice, cardAvailable and canFlip are left out on
// purpose: they only READ state, and the presenters call them while rendering.)
// =============================================================================
export const modelActions = {
  ...devToolActions,
  loginChanged: action,
  restoreSavedData: action,
  savedDataReady: action,
  setLoginError: action,
  requestLogin: action,
  requestLogout: action,
  setSoundOn: action,
  setDevMenuOn: action,
  openHowToPlay: action,
  closeHowToPlay: action,
  retryLoading: action,
  startDailyGame: action,
  startFreeGame: action,
  startDrinkGame: action,
  setActiveMode: action,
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
  checkNewDay: action,
  syncSavedData: action,
  setLeaderboardScope: action,
  leaderboardChanged: action,
  friendScoresChanged: action,
  addFriend: action,
  friendFound: action,
  removeFriend: action,
  friendLinksChanged: action,
};
