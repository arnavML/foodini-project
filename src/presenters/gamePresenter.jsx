// gamePresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for the game page (daily OR free play: model.activeMode decides).
//   dish still loading  -> SuspenseView
//   otherwise           -> GameBoardView with StatusView, the daily bonus
//                          (dailyBonusPresenter.jsx, daily only), GuessBoxView, CardGridView
// -----------------------------------------------------------------------------
import { useState } from "react";
import { observer } from "mobx-react-lite";
import { SuspenseView } from "../views/suspenseView.jsx";
import { GameBoardView } from "../views/gameBoardView.jsx";
import { StatusView } from "../views/statusView.jsx";
import { GuessBoxView } from "../views/guessBoxView.jsx";
import { CardGridView } from "../views/cardGridView.jsx";
import { DailyBonus } from "./dailyBonusPresenter.jsx";
import { START_BUDGET } from "../model/gameRules.js";
import { formatMoney, formatDay, plural, moneyBlocks, isWrongCB } from "../model/gameLogic.js";

export const Game = observer(function GameRender(props) {
  const model = props.model;
  // Tiny UI-only state (is the "Sure?" question showing?), so it lives here,
  // not in the model.
  const [confirmGiveUp, setConfirmGiveUp] = useState(false);

  const dishState = model.currentDishPromiseState;
  const game = model.currentGame;
  if (!game || !dishState.data) {
    return <SuspenseView promise={dishState.promise} error={dishState.error} />;
  }

  const finished = model.currentStatus !== "playing";

  // ----- Event handlers -------------------------------------------------------
  function flipCardACB(cardId) {
    model.flipCard(cardId);
  }
  function guessTextACB(text) {
    model.setGuessText(text);
  }
  function pickSuggestionACB(suggestion) {
    model.pickSuggestion(suggestion); // only fills the box, costs nothing
  }
  function guessACB() {
    model.submitGuess();
    if (model.currentStatus !== "playing") window.location.hash = "#/result";
  }
  function giveUpACB() {
    if (!confirmGiveUp) {
      setConfirmGiveUp(true); // first click: ask
      return;
    }
    setConfirmGiveUp(false);
    model.giveUp();
    window.location.hash = "#/result";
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
    const canFlip = model.canFlip(card);
    const price = model.cardPrice(card); // changed by today's spin until the next flip
    let priceChange = "";
    if (!flipped && price < card.price) priceChange = "down";
    if (!flipped && price > card.price) priceChange = "up";
    return {
      ...card,
      priceText: price === 0 ? "Free" : formatMoney(price),
      oldPriceText: priceChange ? formatMoney(card.price) : "",
      priceChange,
      flipped,
      canFlip,
      // the daily mystery tile, once it is turned over (face down it looks like any card)
      mystery: flipped && Boolean(mysteryTile) && mysteryTile.cardId === card.id,
      // face down, but you can't pay for it: say why (on phones there is no hover)
      tooExpensive: !flipped && !canFlip,
    };
  }
  const wrongGuesses = game.guesses.filter(isWrongCB).length;
  const isDaily = game.mode === "daily";

  return (
    <GameBoardView
      status={
        <StatusView
          title={isDaily ? "Daily · " + formatDay(game.dateKey) : "Free play"}
          moneyText={formatMoney(model.currentBalance)}
          blocks={moneyBlocks(model.currentBalance, START_BUDGET)}
          summary={plural(game.flippedIds.length, "card") + " · " + wrongGuesses + " wrong"}
          guesses={game.guesses}
          note={isDaily ? "" : "Free play: no streak, no leaderboard."}
          finished={finished}
          onShowResult={showResultACB}
        />
      }
      bonus={isDaily ? <DailyBonus model={model} /> : null}
      guessBox={
        <GuessBoxView
          text={model.guessText}
          suggestions={model.guessSuggestions}
          disabled={finished}
          penaltyText={formatMoney(model.nextWrongGuessCost)}
          confirmGiveUp={confirmGiveUp}
          onTextChange={guessTextACB}
          onPickSuggestion={pickSuggestionACB}
          onGuess={guessACB}
          onGiveUp={giveUpACB}
          onCancelGiveUp={cancelGiveUpACB}
        />
      }
      cardGrid={<CardGridView cards={model.currentCards.map(prepareCardCB)} onFlipCard={flipCardACB} />}
    />
  );
});
