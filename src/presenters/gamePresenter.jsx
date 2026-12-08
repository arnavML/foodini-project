// gamePresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for the game page (daily OR free play: model.activeMode decides).
//   dish still loading  -> SuspenseView
//   otherwise           -> GameBoardView with StatusView, GuessBoxView, CardGridView
// -----------------------------------------------------------------------------
import { useState } from "react";
import { observer } from "mobx-react-lite";
import { SuspenseView } from "../views/suspenseView.jsx";
import { GameBoardView } from "../views/gameBoardView.jsx";
import { StatusView } from "../views/statusView.jsx";
import { GuessBoxView } from "../views/guessBoxView.jsx";
import { CardGridView } from "../views/cardGridView.jsx";
import { START_BUDGET, WRONG_GUESS_PENALTY } from "../model/gameRules.js";
import { formatMoney, formatDay, plural, moneyBlocks } from "../model/gameLogic.js";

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
  function guessACB(text, recipeId) {
    model.submitGuess(text, recipeId);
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
  function prepareCardCB(card) {
    return {
      ...card,
      priceText: formatMoney(card.price),
      flipped: finished || game.flippedIds.includes(card.id), // game over: show everything
      canFlip: model.canFlip(card),
    };
  }
  function isWrongCB(guess) {
    return !guess.correct;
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
      guessBox={
        <GuessBoxView
          text={model.guessText}
          suggestions={model.guessSuggestions}
          disabled={finished}
          penaltyText={formatMoney(WRONG_GUESS_PENALTY)}
          confirmGiveUp={confirmGiveUp}
          onTextChange={guessTextACB}
          onGuess={guessACB}
          onGiveUp={giveUpACB}
          onCancelGiveUp={cancelGiveUpACB}
        />
      }
      cardGrid={<CardGridView cards={model.currentCards.map(prepareCardCB)} onFlipCard={flipCardACB} />}
    />
  );
});
