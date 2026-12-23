// devToolsModel.js
// Main contributors: Arnav, Radoa Ahmed and Jima Khadrou
// -----------------------------------------------------------------------------
// The DEVELOPER TOOLS of the model, for testing only (the menu in
// devMenuPresenter.jsx calls them). FoodiniModel.js adds these methods to the
// model, so "this" is the model. They are actions too, so their changes are saved like
// any other change (firebasePersistence.js).
// -----------------------------------------------------------------------------
import { action } from "mobx";
import { todayKey, previousDateKey } from "./dateModel.js";
import { findSpinReward } from "./bonusLogicModel.js";
import { newGameProgress, applyBonusReward, turnCard } from "./gameProgressModel.js";

export const devTools = {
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
    this.drinkGame = newGameProgress("drink", today); // the drink challenge too
    this.scoreToPost = null;
    this.activeMode = "daily";
    this.clearGuessBox();
  },
  // Today's draws can be used again (their effects are taken back).
  devResetSpin() {
    const game = this.dailyGame;
    if (!game) return;
    game.spinRewardIds = [];
    game.mysteryRewardId = null; // the mystery tile's prize can be opened again
    game.bonusMoney = 0;
    game.priceBonuses = []; // (priceBonusCount stays, so a new prize gets a new number)
    game.guessEffects = [];
  },
  // Skip the drink challenge: its spin is unlocked right away.
  devSolveDrink() {
    this.drinkGame = { ...newGameProgress("drink", this.today), result: "won" };
    if (this.activeMode === "drink") this.activeMode = "daily";
  },
  // Today's drink can be played again from the start (its spin is locked again).
  // The drink only shows while the daily game is going and its spin isn't used, so
  // used spins are given back, and a finished daily game starts over too.
  devResetDrink() {
    const onDrinkBoard = this.activeMode === "drink";
    this.activeMode = "daily";
    if (this.currentStatus !== "playing") this.devResetDailyGame();
    else if (this.spinRewards.length >= this.spinsAllowed) this.devResetSpin();
    this.drinkGame = newGameProgress("drink", this.today);
    this.clearGuessBox();
    if (onDrinkBoard) this.startDrinkGame();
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
    turnCard(game, tile.cardId, 0);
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
    this.devMysteryOpens += 1;
  },
  // Extra money in the game on the board (added like a spin bonus).
  devAddMoney(cents) {
    const game = this.currentGame;
    if (!game) return;
    game.bonusMoney += cents;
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
};

// Which of them are MobX actions: all, because they all change the state.
export const devToolActions = {
  devResetDailyGame: action,
  devResetSpin: action,
  devSolveDrink: action,
  devResetDrink: action,
  devSetNextReward: action,
  takeDevReward: action,
  devGivePriceBonus: action,
  devFlipMystery: action,
  devOpenMystery: action,
  devAddMoney: action,
  devAddStreakDay: action,
  devClearHistory: action,
};
