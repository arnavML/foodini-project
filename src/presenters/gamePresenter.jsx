// gamePresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for the game page (the daily dish, free play OR the drink
// challenge: model.activeMode decides).
//   dish still loading  -> Loading (loadingPresenter.jsx)
//   otherwise           -> GameBoardView with StatusView, the daily bonus
//                          (dailyBonusPresenter.jsx, daily only), GuessBoxView, CardGridView
//
// The card lottery: when a daily bonus gives a price prize (free / half price /
// double price) the model has already picked the card. Here we only SHOW it:
// once the bonus pop-up closes, a light hops over the face-down cards, slows
// down, nearly stops one card early, and lands on that card with a stamp.
// Until then the chosen card shows its normal price. All of this is display
// state (useState), the model is not touched. A price prize from the developer
// menu (no pop-up) starts the lottery straight away.
// -----------------------------------------------------------------------------
import { useState, useEffect } from "react";
import { observer } from "mobx-react-lite";
import { Loading } from "./loadingPresenter.jsx";
import { GameBoardView } from "../views/gameBoardView.jsx";
import { StatusView } from "../views/statusView.jsx";
import { GuessBoxView } from "../views/guessBoxView.jsx";
import { CardGridView } from "../views/cardGridView.jsx";
import { DrinkBannerView } from "../views/drinkBannerView.jsx";
import { DrinkResultView } from "../views/drinkResultView.jsx";
import { DailyBonus } from "./dailyBonusPresenter.jsx";
import { START_BUDGET, MAX_SPIN_BONUS } from "../model/gameRulesModel.js";
import { formatMoney, formatDay, plural, moneyBlocks, isWrongCB, lotteryPath, lotteryHopMs, discountedPrice, priceLevel } from "../model/gameLogicModel.js";
import { playLotteryHop, playStamp, playWin, playLose } from "../services/soundService.js";

const LOTTERY_START_MS = 550; // time to scroll the board into view first
const LOTTERY_HOLD_MS = 1900; // how long the result stays in the spotlight
// What the stamp on the chosen card says, by the prize's percent.
function stampFor(percent) {
  if (percent >= 100) return { text: "FREE", good: true };
  if (percent > 0) return { text: "½ PRICE", good: true };
  return { text: "×2 PRICE", good: false };
}
function soundOn() {
  return window.localStorage.getItem("foodiniSound") !== "off"; // same switch as the bonus pop-up
}

// Every kind of game gets its own fresh board (the key), so the display state
// of one (the lottery, "Sure?") never leaks into another.
// What the player reads while the dish or drink loads.
const LOADING_TEXTS = { daily: "Setting today's table…", drink: "Mixing today's drink…", free: "Picking a dish for you…" };

export const Game = observer(function GameRender(props) {
  const model = props.model;
  const [spinNext, setSpinNext] = useState(false); // open the pizza wheel when the daily board comes back?
  function leaveDrinkACB() {
    setSpinNext(model.drinkResult === "won");
    model.startDailyGame();
  }
  function wheelOpenedACB() {
    setSpinNext(false);
  }
  return <GameBoard key={model.activeMode} model={model} openWheel={spinNext} onWheelOpened={wheelOpenedACB} onLeaveDrink={leaveDrinkACB} />;
});

const GameBoard = observer(function GameBoardRender(props) {
  const model = props.model;
  // Tiny UI-only state (is the "Sure?" question showing?), so it lives here,
  // not in the model.
  const [confirmGiveUp, setConfirmGiveUp] = useState(false);
  // The card lottery (see the top of the file).
  //   seenCount: the board has shown the price prizes numbered up to this
  //              (null = page not loaded yet). Prizes loaded from before are not replayed.
  //   lottery:   null, or { path, step, landed, n, cardId, percent } while it runs
  // Several prizes can come in at once (e.g. two spins): they get one lottery each, in order.
  const [seenCount, setSeenCount] = useState(null);
  const [lottery, setLottery] = useState(null);
  const [bonusOpen, setBonusOpen] = useState(false); // is the daily bonus pop-up open?
  const bonuses = model.priceBonusList;
  const bonusCount = model.priceBonusCount;
  const loaded = Boolean(model.currentGame && model.currentDishPromiseState.data);
  function unseenCB(bonus) {
    return seenCount !== null && bonus.n > seenCount;
  }
  const waiting = bonuses.filter(unseenCB); // oldest first
  const nextBonus = waiting.length ? waiting[0] : null;

  function rememberLoadedBonusesACB() {
    if (loaded && seenCount === null) setSeenCount(bonusCount);
    // a new day or "start over" numbers prizes from 1 again
    if (seenCount !== null && bonusCount < seenCount) setSeenCount(bonusCount);
  }
  useEffect(rememberLoadedBonusesACB, [loaded, seenCount, bonusCount]);

  // A price prize the board hasn't shown yet, and the pop-up is closed: run the lottery.
  function startLotteryACB() {
    if (!nextBonus || bonusOpen || lottery) return;
    setLottery({
      path: lotteryPath(model.faceDownCardIds, nextBonus.cardId),
      step: -1, // nothing lit yet: first the board scrolls into view
      landed: false,
      n: nextBonus.n,
      cardId: nextBonus.cardId,
      percent: nextBonus.percent,
    });
    const grid = document.getElementById("card-grid");
    if (grid) grid.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  useEffect(startLotteryACB, [nextBonus && nextBonus.n, bonusOpen, lottery]);

  // One step of the lottery per timeout: next hop, then land, then hand back.
  function runLotteryACB() {
    if (!lottery) return undefined;
    const lastStep = lottery.path.length - 1;
    function nextACB() {
      if (lottery.landed) {
        setSeenCount(lottery.n);
        setLottery(null);
        return;
      }
      if (lottery.step === lastStep) {
        if (soundOn()) {
          playStamp();
          if (lottery.percent > 0) playWin();
          else playLose();
        }
        setLottery({ ...lottery, landed: true });
        return;
      }
      if (soundOn()) playLotteryHop((lottery.step + 1) / lastStep);
      setLottery({ ...lottery, step: lottery.step + 1 });
    }
    let wait = LOTTERY_START_MS;
    if (lottery.landed) wait = LOTTERY_HOLD_MS;
    else if (lottery.step >= 0) wait = lotteryHopMs(lottery.step, lottery.path.length);
    const timer = setTimeout(nextACB, wait);
    function stopACB() {
      clearTimeout(timer);
    }
    return stopACB;
  }
  useEffect(runLotteryACB, [lottery]);

  const dishState = model.currentDishPromiseState;
  const game = model.currentGame;
  if (!game || !dishState.data) {
    return <Loading model={model} promiseState={dishState} loadingText={LOADING_TEXTS[model.activeMode]} />;
  }

  const finished = model.currentStatus !== "playing";
  const isDrink = game.mode === "drink";

  const lotteryRunning = Boolean(lottery);
  // A prize the board shows: the lottery already landed on it (or it is landing now).
  // The others wait for their lottery, and their card shows its normal price until then.
  function shownCB(bonus) {
    if (lottery && lottery.landed && lottery.n === bonus.n) return true;
    return seenCount !== null && bonus.n <= seenCount;
  }
  const shownBonuses = bonuses.filter(shownCB);

  // ----- Event handlers -------------------------------------------------------
  // The end of a game: the result page, or for a drink the box above its board.
  function showEnd() {
    if (isDrink) window.scrollTo({ top: 0, behavior: "smooth" });
    else window.location.hash = "#/result";
  }
  function flipCardACB(cardId) {
    if (lotteryRunning) return;
    model.flipCard(cardId);
  }
  function bonusOpenChangeACB(isOpen) {
    setBonusOpen(isOpen);
    if (isOpen) props.onWheelOpened();
  }
  function playDrinkACB() {
    model.startDrinkGame();
    window.scrollTo(0, 0);
  }
  function guessTextACB(text) {
    model.setGuessText(text);
  }
  function pickSuggestionACB(suggestion) {
    model.pickSuggestion(suggestion); // only fills the box, costs nothing
  }
  function guessACB() {
    model.submitGuess();
    if (model.currentStatus !== "playing") showEnd();
  }
  function giveUpACB() {
    if (!confirmGiveUp) {
      setConfirmGiveUp(true); // first click: ask
      return;
    }
    setConfirmGiveUp(false);
    model.giveUp();
    showEnd();
  }
  function cancelGiveUpACB() {
    setConfirmGiveUp(false);
  }
  function showResultACB() {
    window.location.hash = "#/result";
  }

  // ----- Small, display-ready props -------------------------------------------
  const mysteryTile = model.mysteryTile; // null in free play
  function prepareCardCB(card) {
    const flipped = finished || game.flippedIds.includes(card.id); // game over: show everything
    const canFlip = model.canFlip(card) && !lotteryRunning;
    function onThisCardCB(bonus) {
      return bonus.cardId === card.id;
    }
    const cardBonuses = flipped ? [] : shownBonuses.filter(onThisCardCB);
    function applyCB(cents, bonus) {
      return discountedPrice(cents, bonus.percent);
    }
    // what was paid once flipped; else changed by the prizes the board shows (until it is flipped)
    const price = flipped ? model.cardPrice(card) : cardBonuses.reduce(applyCB, card.price);
    const lit = lotteryRunning && !lottery.landed && lottery.path[lottery.step] === card.id;
    const landed = lotteryRunning && lottery.landed && lottery.cardId === card.id;
    let priceChange = "";
    if (!flipped && price < card.price) priceChange = "down";
    if (!flipped && price > card.price) priceChange = "up";
    return {
      ...card,
      priceText: price === 0 ? "Free" : formatMoney(price),
      priceLevel: priceLevel(price),
      oldPriceText: priceChange ? formatMoney(card.price) : "",
      priceChange,
      flipped,
      canFlip,
      // the daily mystery tile, once it is turned over (face down it looks like any card)
      mystery: flipped && Boolean(mysteryTile) && mysteryTile.cardId === card.id,
      // face down, but you can't pay for it: say why (on phones there is no hover)
      tooExpensive: !flipped && !model.canFlip(card) && model.cardAvailable(card),
      // the Origin card of a dish without a known origin: say why it can't be flipped
      waitText: flipped || model.cardAvailable(card) ? "" : "No set origin",
      // the card lottery: lit = the light is on it now; landed = it just stopped here;
      // dim = the lottery is on and this card is not the one; stamp = what the prize did
      lit,
      landed,
      dim: lotteryRunning && !lit && !landed,
      stamp: cardBonuses.length ? stampFor(landed ? lottery.percent : cardBonuses[cardBonuses.length - 1].percent) : null,
    };
  }
  const wrongGuesses = game.guesses.filter(isWrongCB).length;
  const isDaily = game.mode === "daily";
  let title = "Free play";
  let note = "Free play: no streak, no leaderboard.";
  let corner = null;
  if (isDaily) {
    title = "Daily · " + formatDay(game.dateKey);
    note = "";
    corner = <DailyBonus model={model} startOpen={props.openWheel} onOpenChange={bonusOpenChangeACB} />;
  }
  if (isDrink) {
    title = "Drink · " + formatDay(game.dateKey);
    note = finished ? "" : "Drink challenge: guess today's drink to unlock your pizza spin. One try a day, and the money left doesn't count.";
    corner = finished ? null : (
      <button className="btn-plain px-2 text-sm whitespace-nowrap" onClick={props.onLeaveDrink}>
        ← Dish
      </button>
    );
  }
  let lotteryText = "";
  if (lottery) {
    const prize = stampFor(lottery.percent).text.toLowerCase();
    lotteryText = lottery.landed ? "This card is now " + prize + "." : "Card lottery: which card becomes " + prize + "?";
  }

  return (
    <GameBoardView
      result={
        isDrink && finished ? (
          <DrinkResultView solved={model.drinkResult === "won"} canSpin={model.spinsLeft > 0} drink={model.currentDish} onContinue={props.onLeaveDrink} />
        ) : null
      }
      status={
        <StatusView
          title={title}
          moneyText={formatMoney(model.currentBalance)}
          blocks={moneyBlocks(model.currentBalance, START_BUDGET)}
          summary={plural(game.flippedIds.length, "card") + " · " + wrongGuesses + " wrong"}
          guesses={game.guesses}
          note={note}
          finished={finished && !isDrink}
          corner={corner}
          onShowResult={showResultACB}
        />
      }
      banner={
        model.spinLocked ? (
          <DrinkBannerView started={Boolean(model.drinkGame) && model.drinkGame.dateKey === model.today} maxBonusText={formatMoney(MAX_SPIN_BONUS)} onPlay={playDrinkACB} />
        ) : null
      }
      guessBox={
        <GuessBoxView
          text={model.guessText}
          suggestions={model.guessSuggestions}
          disabled={finished}
          placeholder={isDrink ? "Name the drink..." : "Name the dish..."}
          giveUpText={isDrink ? "No spin today?" : "Score $0?"}
          penaltyText={formatMoney(model.nextWrongGuessCost)}
          confirmGiveUp={confirmGiveUp}
          onTextChange={guessTextACB}
          onPickSuggestion={pickSuggestionACB}
          onGuess={guessACB}
          onGiveUp={giveUpACB}
          onCancelGiveUp={cancelGiveUpACB}
        />
      }
      cardGrid={
        <CardGridView
          cards={model.currentCards.map(prepareCardCB)}
          lotteryText={lotteryText}
          lotteryGood={Boolean(lottery) && lottery.percent > 0}
          onFlipCard={flipCardACB}
        />
      }
    />
  );
});
