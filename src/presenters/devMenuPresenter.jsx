// devMenuPresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for the developer menu: a 🛠 button in the corner that opens
// testing tools (start today's game or drink over, skip the drink, spin again,
// pick the next prize, run the card lottery, open a scratch card or fortune
// cookie, flip the mystery tile, add money or a streak day, show the answer,
// clear your stats). Normal players never see it.
//
// It is ON when:
//   - running locally with  npm run dev, or
//   - the page was opened once with ?dev in the address, e.g.
//       https://foodini-8vd.pages.dev/?dev
//     (remembered in this browser's localStorage until "Turn off" is pressed)
// The tools are model actions (model.devResetDailyGame ...), so the changes
// are saved like any other change.
// -----------------------------------------------------------------------------
import { useState } from "react";
import { observer } from "mobx-react-lite";
import { DevMenuView } from "../views/devMenuView.jsx";
import { dishAnswer } from "../model/dishNameModel.js";
import { formatMoney } from "../model/formatModel.js";
import { SPIN_REWARDS } from "../model/gameRulesModel.js";

// The name under which this browser remembers that the menu is on.
const STORAGE_KEY = "foodiniDevMode";
const EXTRA_MONEY = 5000; // "+$50"

// For the "Bonus" line: "+$5, SHIELD"
function labelCB(reward) {
  return reward.label;
}
// For the "next draw" list: { id, text }
function prizeChoiceCB(reward) {
  return { id: reward.id, text: reward.title + " (" + reward.label + ")" };
}
const PRIZE_CHOICES = SPIN_REWARDS.map(prizeChoiceCB);
// The three price prizes the card lottery can be tested with.
const LOTTERY_TESTS = [
  { percent: 100, text: "Free" },
  { percent: 50, text: "½ price" },
  { percent: -100, text: "×2 price" },
];
// Is the menu on? Opening the page with ?dev also remembers it.
function devModeOn() {
  if (new URLSearchParams(window.location.search).has("dev")) window.localStorage.setItem(STORAGE_KEY, "1");
  return import.meta.env.DEV || window.localStorage.getItem(STORAGE_KEY) === "1";
}

export const DevMenu = observer(function DevMenuRender(props) {
  const model = props.model;
  const [enabled, setEnabled] = useState(devModeOn);
  const [open, setOpen] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [lastAction, setLastAction] = useState("");

  if (!enabled) return null;

  // Tells what the last button did, and takes back a half-finished "Clear stats".
  function done(text) {
    setLastAction(text);
    setConfirmClear(false);
  }
  function openACB() {
    setOpen(true);
  }
  function closeACB() {
    setOpen(false);
    setShowAnswer(false);
    setConfirmClear(false);
    setLastAction("");
  }
  function resetDailyACB() {
    model.devResetDailyGame();
    window.location.hash = "#/";
    done("Today's game starts over.");
  }
  function resetSpinACB() {
    model.devResetSpin();
    done("Today's bonus draws are back.");
  }
  function solveDrinkACB() {
    model.devSolveDrink();
    done("The pizza spin is unlocked. \"Reset today's drink\" brings the drink back.");
  }
  // (Compares before and after, to tell if the reset gave more back than the drink.)
  function resetDrinkACB() {
    const startedAt = model.dailyGame ? model.dailyGame.startedAt : null;
    const spins = model.spinsLeft;
    model.devResetDrink();
    window.location.hash = "#/";
    let extra = "";
    if (model.dailyGame && model.dailyGame.startedAt !== startedAt) extra = " Today's game was finished, so it starts over too.";
    else if (model.spinsLeft > spins) extra = " You get your spin back too.";
    done("Today's drink starts over." + extra);
  }
  function addMoneyACB() {
    model.devAddMoney(EXTRA_MONEY);
    done(formatMoney(EXTRA_MONEY) + " added to the game on the board.");
  }
  function addStreakDayACB() {
    model.devAddStreakDay();
    done("Streak is now " + model.streak + " day" + (model.streak === 1 ? "" : "s") + ".");
  }
  function nextPrizeACB(rewardId) {
    model.devSetNextReward(rewardId || null);
    done(rewardId ? "The next spin or mystery tile gives this prize." : "The next draw is random again.");
  }
  function lotteryACB(percent) {
    model.devGivePriceBonus(percent);
    closeACB(); // so you can watch the board
  }
  function openMysteryACB(kind) {
    model.devOpenMystery(kind);
    closeACB(); // its pop-up opens by itself
  }
  function flipMysteryACB() {
    model.devFlipMystery();
    closeACB(); // its pop-up opens by itself
  }
  function toggleAnswerACB() {
    setShowAnswer(!showAnswer);
  }
  function howToPlayACB() {
    setOpen(false);
    model.openHowToPlay();
  }
  function clearHistoryACB() {
    if (!confirmClear) {
      setConfirmClear(true); // first click: ask
      return;
    }
    model.devClearHistory();
    done("Your stats are cleared.");
  }
  function turnOffACB() {
    window.localStorage.removeItem(STORAGE_KEY);
    setEnabled(false);
    setOpen(false);
  }

  const game = model.currentGame;
  const dish = model.currentDish;
  const answer = dish && (model.activeMode === "drink" ? dish.title : dishAnswer(dish) + " · " + dish.title);
  // Where today's mystery tile is (for testing), and what became of it.
  function mysteryFact() {
    const tile = model.mysteryTile;
    if (!tile) return "None on this board";
    const card = model.currentCards.find(function sameIdCB(c) {
      return c.id === tile.cardId;
    });
    let state = "not flipped";
    if (model.mysteryWaiting) state = "waiting to be opened";
    if (model.mysteryReward) state = model.mysteryReward.title;
    return card.label + " for " + formatMoney(card.price) + ", " + tile.kind + ", " + state;
  }
  // Which cards today's price prizes are on, and the shields/curses waiting.
  function priceFact() {
    function describeCB(bonus) {
      const card = model.currentCards.find(function sameIdCB(c) {
        return c.id === bonus.cardId;
      });
      const what = bonus.percent >= 100 ? "free" : bonus.percent > 0 ? "half" : "double";
      return (card ? card.label + " " + formatMoney(card.price) : bonus.cardId) + " " + what;
    }
    const list = model.priceBonusList.map(describeCB);
    return list.length ? list.join("; ") : "None";
  }
  // The shields and curses that haven't been used yet.
  function effectFact() {
    function waitingCB(effect) {
      return !effect.used;
    }
    function kindCB(effect) {
      return effect.kind;
    }
    const list = model.guessEffectList.filter(waitingCB).map(kindCB);
    return list.length ? list.join(", ") : "None";
  }
  const canFlipMystery = Boolean(model.mysteryTile) && Boolean(game) && !game.flippedIds.includes(model.mysteryTile.cardId);
  let answerText = "";
  if (showAnswer) answerText = dish ? answer + " (#" + dish.id + ")" : "No dish loaded yet";

  return (
    <DevMenuView
      open={open}
      facts={[
        ["Day", model.today],
        ["Board", { daily: "Daily", free: "Free play", drink: "Drink challenge" }[model.activeMode]],
        ["Money", formatMoney(model.currentBalance)],
        ["Status", model.currentStatus],
        ["Bonus", model.spinRewards.map(labelCB).join(", ") + " (" + model.spinsLeft + " left)"],
        ["Mystery", mysteryFact()],
        ["Price prizes", priceFact()],
        ["Shield/curse", effectFact()],
        ["Games saved", String(model.history.length)],
      ]}
      answerText={answerText}
      hasGame={Boolean(game)}
      prizeChoices={PRIZE_CHOICES}
      nextPrizeId={model.devNextRewardId || ""}
      lotteryTests={LOTTERY_TESTS}
      canLottery={Boolean(game) && model.currentStatus === "playing" && model.faceDownCardIds.length > 0}
      canFlipMystery={canFlipMystery && model.currentStatus === "playing"}
      canOpenMystery={Boolean(model.mysteryTile) && model.currentStatus === "playing"}
      extraMoneyText={formatMoney(EXTRA_MONEY)}
      confirmClear={confirmClear}
      lastAction={lastAction}
      onOpen={openACB}
      onClose={closeACB}
      onResetDaily={resetDailyACB}
      onResetSpin={resetSpinACB}
      onSolveDrink={solveDrinkACB}
      onResetDrink={resetDrinkACB}
      onAddMoney={addMoneyACB}
      onAddStreakDay={addStreakDayACB}
      onNextPrize={nextPrizeACB}
      onLottery={lotteryACB}
      onFlipMystery={flipMysteryACB}
      onOpenMystery={openMysteryACB}
      onToggleAnswer={toggleAnswerACB}
      onHowToPlay={howToPlayACB}
      onClearHistory={clearHistoryACB}
      onTurnOff={turnOffACB}
    />
  );
});
