// gamePresenter.jsx
// Main contributor: Arnav
// -----------------------------------------------------------------------------
// PRESENTER for the game page (the daily dish, free play OR the drink
// challenge: model.activeMode decides).
//   dish still loading  -> Loading (loadingPresenter.jsx)
//   otherwise           -> GameBoardView with StatusView, the daily bonus
//                          (dailyBonusPresenter.jsx, daily only), GuessBoxView, CardGridView
//
// When a prize changes the price of a card, useCardLotteryPresenter.js runs the
// card lottery on the board first.
// -----------------------------------------------------------------------------
import { useState } from "react";
import { observer } from "mobx-react-lite";
import { Loading } from "./loadingPresenter.jsx";
import { GameBoardView } from "../views/gameBoardView.jsx";
import { StatusView } from "../views/statusView.jsx";
import { GuessBoxView } from "../views/guessBoxView.jsx";
import { CardGridView } from "../views/cardGridView.jsx";
import { DrinkBannerView } from "../views/drinkBannerView.jsx";
import { DrinkResultView } from "../views/drinkResultView.jsx";
import { BackToDishView } from "../views/backToDishView.jsx";
import { DailyBonus } from "./dailyBonusPresenter.jsx";
import { START_BUDGET } from "../model/gameRulesModel.js";
import { discountedPrice } from "../model/bonusLogicModel.js";
import { formatMoney, formatDay, plural, moneyBlocks } from "../model/formatModel.js";
import { isWrongCB, priceLevel } from "../model/gameLogicModel.js";
import { useCardLottery } from "./useCardLotteryPresenter.js";

// What the stamp on a card says, by the prize's percent.
function stampFor(percent) {
  if (percent >= 100) return { text: "FREE", good: true };
  if (percent > 0) return { text: "½ PRICE", good: true };
  return { text: "×2 PRICE", good: false };
}
// What the player reads while the dish or drink loads.
const LOADING_TEXTS = { daily: "Setting today's table…", drink: "Mixing today's drink…", free: "Picking a dish for you…" };

// The page around the board. Every kind of game gets its own fresh board (the
// key), so the display state of one (the lottery, "Sure?") never leaks into
// another. Only spinNext must survive that change, so it is kept here.
export const Game = observer(function GameRender(props) {
  const model = props.model;
  const [spinNext, setSpinNext] = useState(false); // open the pizza wheel when the daily board comes back?
  function leaveDrinkACB() {
    setSpinNext(Boolean(model.drinkResult) && model.spinsLeft > 0); // (not when the drink isn't finished)
    model.startDailyGame();
  }
  function wheelOpenedACB() {
    setSpinNext(false);
  }
  return <GameBoard key={model.activeMode} model={model} openWheel={spinNext} onWheelOpened={wheelOpenedACB} onLeaveDrink={leaveDrinkACB} />;
});

// The board of the game that is open now.
const GameBoard = observer(function GameBoardRender(props) {
  const model = props.model;
  // Tiny UI-only state (is the "Sure?" question showing?), so it lives here,
  // not in the model.
  const [confirmGiveUp, setConfirmGiveUp] = useState(false);
  const [bonusOpen, setBonusOpen] = useState(false); // is a daily bonus pop-up open?
  const { lottery, shownBonuses } = useCardLottery(model, bonusOpen);

  const dishState = model.currentDishPromiseState;
  const game = model.currentGame;
  if (!game || !dishState.data) {
    return <Loading model={model} promiseState={dishState} loadingText={LOADING_TEXTS[model.activeMode]} />;
  }

  const finished = model.currentStatus !== "playing";
  const isDrink = game.mode === "drink";

  const lotteryRunning = Boolean(lottery);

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
  const mysteryTile = model.mysteryTile; // null in free play and the drink game
  // A card of the model plus everything CardGridView needs to draw it.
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
    const landed = lotteryRunning && lottery.landed && lottery.bonus.cardId === card.id;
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
      stamp: cardBonuses.length ? stampFor(cardBonuses[cardBonuses.length - 1].percent) : null,
    };
  }
  const wrongGuesses = game.guesses.filter(isWrongCB).length;
  const isDaily = game.mode === "daily";
  // What differs per kind of game: the title, a note, and what is in the top right corner.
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
    note = finished ? "" : "Drink challenge: guess today's drink to unlock a pizza spin. One try a day, and the money left doesn't count.";
    corner = finished ? null : <BackToDishView onBack={props.onLeaveDrink} />;
  }
  // The line over the board while the card lottery runs.
  let lotteryText = "";
  if (lottery) {
    const prize = stampFor(lottery.bonus.percent).text.toLowerCase();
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
          <DrinkBannerView started={Boolean(model.drinkGame) && model.drinkGame.dateKey === model.today} onPlay={playDrinkACB} />
        ) : null
      }
      guessBox={
        <GuessBoxView
          text={model.guessText}
          suggestions={model.guessSuggestions}
          disabled={finished}
          placeholder={isDrink ? "Name the drink..." : "Name the dish..."}
          giveUpText={isDrink ? "Lose this spin?" : "Score $0?"}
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
          lotteryGood={Boolean(lottery) && lottery.bonus.percent > 0}
          onFlipCard={flipCardACB}
        />
      }
    />
  );
});
