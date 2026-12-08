// gamePresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for the game board (daily OR free play: model.activeMode decides).
//
// 1. While the dish is loading -> SuspenseView
// 2. Then -> GameBoardView with its four parts:
//      SidePanelView | GuessBoxView + CardGridView | GuessListView
// -----------------------------------------------------------------------------
import { observer } from "mobx-react-lite";
import { SuspenseView } from "../views/suspenseView.jsx";
import { GameBoardView } from "../views/gameBoardView.jsx";
import { CardGridView } from "../views/cardGridView.jsx";
import { GuessListView } from "../views/guessListView.jsx";
import { SidePanelView } from "../views/sidePanelView.jsx";
import { GuessBoxView } from "../views/guessBoxView.jsx";
import { START_BUDGET, WRONG_GUESS_PENALTY } from "../model/gameRules.js";
import { formatMoney } from "../model/gameLogic.js";

export const Game = observer(function GameRender(props) {
  const model = props.model;
  const dishState = model.currentDishPromiseState;
  const game = model.currentGame;

  // ----- Still loading (or failed)? -----------------------------------------
  if (!game || !dishState.data) {
    return <SuspenseView promise={dishState.promise} error={dishState.error} />;
  }

  const finished = model.currentStatus !== "playing";

  // ----- Event handlers (ACB = called later, by the view) ----------------
  function flipCardACB(cardId) {
    model.flipCard(cardId);
  }
  function guessTextACB(text) {
    model.setGuessText(text); // model.guessSuggestions updates by itself (computed)
  }
  function guessACB(text, recipeId) {
    model.submitGuess(text, recipeId);
    if (model.currentStatus !== "playing") window.location.hash = "#/result";
  }
  function giveUpACB() {
    model.giveUp();
    window.location.hash = "#/result";
  }
  function showResultACB() {
    window.location.hash = "#/result";
  }

  // ----- Prepare small, simple props for the views -------------------------
  // Each card gets display-ready extras. When the game is over we show ALL cards.
  function addFlagsCB(card) {
    return {
      ...card,
      priceText: formatMoney(card.price),
      flipped: finished || game.flippedIds.includes(card.id),
      canFlip: model.canFlip(card),
    };
  }
  const cards = model.currentCards.map(addFlagsCB);
  const percentLeft = Math.max(0, Math.round((model.currentBalance / START_BUDGET) * 100));

  return (
    <GameBoardView
      sidePanel={
        <SidePanelView
          title={game.mode === "daily" ? "Daily dish " + game.dateKey : "Free play"}
          balanceText={formatMoney(model.currentBalance)}
          budgetText={formatMoney(START_BUDGET)}
          percentLeft={percentLeft}
          streak={model.streak}
          isFree={game.mode === "free"}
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
          onTextChange={guessTextACB}
          onGuess={guessACB}
          onGiveUp={giveUpACB}
        />
      }
      cardGrid={<CardGridView cards={cards} onFlipCard={flipCardACB} />}
      guessesPanel={<GuessListView guesses={game.guesses} penaltyText={formatMoney(WRONG_GUESS_PENALTY)} />}
    />
  );
});
