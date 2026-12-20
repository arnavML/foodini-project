
import { useState, useEffect } from "react";
import { observer } from "mobx-react-lite";
import { SuspenseView } from "../views/suspenseView.jsx";
import { GameBoardView } from "../views/gameBoardView.jsx";
import { StatusView } from "../views/statusView.jsx";
import { GuessBoxView } from "../views/guessBoxView.jsx";
import { CardGridView } from "../views/cardGridView.jsx";
import { DailySpinWheelView } from "../views/dailySpinWheelView.jsx";
import { START_BUDGET, WRONG_GUESS_PENALTY } from "../model/gameRules.js";
import {
  formatMoney,
  formatDay,
  plural,
  moneyBlocks,
  isWrongCB,
} from "../model/gameLogic.js";

const SEGMENT_COUNT = 6;
const SPIN_DURATION = 4200;
const FULL_SPINS = 5;

function rotationForSegment(index) {
  const segmentMiddle = (index + 0.5) * (360 / SEGMENT_COUNT);
  return (360 - segmentMiddle + 360) % 360;
}

export const Game = observer(function GameRender(props) {
  const model = props.model;

  const [confirmGiveUp, setConfirmGiveUp] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [spinPanelOpen, setSpinPanelOpen] = useState(() => {
  return model.dailyGame?.spinUsed !== true;
});

  const [rotation, setRotation] = useState(() => {
    const savedIndex = model.dailyGame?.spinReward?.segmentIndex;

    return Number.isInteger(savedIndex)
      ? rotationForSegment(savedIndex)
      : 0;
  });

  useEffect(() => {
    if (!spinning) return;

    const timer = window.setTimeout(() => {
      setSpinning(false);
    }, SPIN_DURATION + 100);

    return () => window.clearTimeout(timer);
  }, [spinning]);

  const dishState = model.currentDishPromiseState;
  const game = model.currentGame;

  if (!game || !dishState.data) {
    return <SuspenseView promise={dishState.promise} error={dishState.error} />;
  }

  const finished = model.currentStatus !== "playing";
  const isDaily = game.mode === "daily";

  function flipCardACB(cardId) {
    model.flipCard(cardId);
  }

  function spinWheelACB() {
    if (spinning || game.spinUsed || !isDaily) return;

    const index = model.spinDailyWheel();

    if (!Number.isInteger(index)) return;

    const targetRotation = rotationForSegment(index);
    const currentRotation = rotation % 360;
    const extraRotation =
      (targetRotation - currentRotation + 360) % 360;

    setSpinning(true);
    setRotation(rotation + FULL_SPINS * 360 + extraRotation);
  }

  function guessTextACB(text) {
    model.setGuessText(text);
  }

  function pickSuggestionACB(suggestion) {
    model.pickSuggestion(suggestion);
  }

  function guessACB() {
    model.submitGuess();

    if (model.currentStatus !== "playing") {
      window.location.hash = "#/result";
    }
  }

  function giveUpACB() {
    if (!confirmGiveUp) {
      setConfirmGiveUp(true);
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

  function prepareCardCB(card) {
    const flipped = finished || game.flippedIds.includes(card.id);
    const canFlip = model.canFlip(card);

    return {
      ...card,
      priceText: formatMoney(model.effectiveCardCost(card)),
      flipped,
      canFlip,
      tooExpensive: !flipped && !canFlip,
    };
  }

  const wrongGuesses = game.guesses.filter(isWrongCB).length;

  return (
    <>
      <GameBoardView
        status={
          <StatusView
            title={isDaily ? "Daily · " + formatDay(game.dateKey) : "Free play"}
            moneyText={formatMoney(model.currentBalance)}
            blocks={moneyBlocks(model.currentBalance, START_BUDGET)}
            summary={
              plural(game.flippedIds.length, "card") +
              " · " +
              wrongGuesses +
              " wrong"
            }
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
            onPickSuggestion={pickSuggestionACB}
            onGuess={guessACB}
            onGiveUp={giveUpACB}
            onCancelGiveUp={cancelGiveUpACB}
          />
        }
        cardGrid={
          <CardGridView
            cards={model.currentCards.map(prepareCardCB)}
            onFlipCard={flipCardACB}
          />
        }
      />

      {isDaily && (
        <>
          {!spinPanelOpen && (
            <button
              onClick={() => setSpinPanelOpen(true)}
              className="fixed right-0 top-1/2 z-50 -translate-y-1/2 rounded-l-xl bg-orange-500 px-3 py-5 font-bold text-white shadow-lg hover:bg-orange-600"
              aria-label="Open daily spin wheel"
            >
              <span className="block [writing-mode:vertical-rl]">
                DAILY SPIN 🎡
              </span>
            </button>
          )}

          {spinPanelOpen && (
            <div className="fixed inset-0 z-50">
              <button
                className="absolute inset-0 h-full w-full bg-black/40"
                onClick={() => setSpinPanelOpen(false)}
                aria-label="Close spin wheel panel"
              />

              <aside className="absolute right-0 top-0 flex h-full w-full max-w-sm flex-col overflow-y-auto bg-white p-5 shadow-2xl">
                <div className="mb-5 flex items-center justify-between">
                  <h2 className="text-xl font-bold">Daily Spin 🎡</h2>

                  <button
                    onClick={() => setSpinPanelOpen(false)}
                    className="rounded-lg px-3 py-2 text-2xl hover:bg-gray-100"
                    aria-label="Close panel"
                  >
                    ×
                  </button>
                </div>

                <DailySpinWheelView
                  used={game.spinUsed}
                  rotation={rotation}
                  reward={spinning ? null : game.spinReward}
                  spinning={spinning}
                  onSpin={spinWheelACB}
                />
              </aside>
            </div>
          )}
        </>
      )}
    </>
  );
});
