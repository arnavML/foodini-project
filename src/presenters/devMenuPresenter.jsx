// devMenuPresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for the developer menu: a 🛠 button in the corner that opens
// testing tools (start today's game over, spin again, add money, show the
// answer, clear your stats). Normal players never see it.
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
import { formatMoney } from "../model/gameLogic.js";

const STORAGE_KEY = "foodiniDevMode";
const EXTRA_MONEY = 5000; // "+$50"

function labelCB(reward) {
  return reward.label;
}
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
  function addMoneyACB() {
    model.devAddMoney(EXTRA_MONEY);
    done(formatMoney(EXTRA_MONEY) + " added to the game on the board.");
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
  return (
    <DevMenuView
      open={open}
      facts={[
        ["Day", model.today],
        ["Board", model.activeMode === "daily" ? "Daily" : "Free play"],
        ["Money", formatMoney(model.currentBalance)],
        ["Status", model.currentStatus],
        ["Bonus", model.spinRewards.map(labelCB).join(", ") + " (" + model.spinsLeft + " left)"],
        ["Mystery", mysteryFact()],
        ["Games saved", String(model.history.length)],
      ]}
      answerText={showAnswer ? (dish ? dish.title + " (#" + dish.id + ")" : "No dish loaded yet") : ""}
      hasGame={Boolean(game)}
      extraMoneyText={formatMoney(EXTRA_MONEY)}
      confirmClear={confirmClear}
      lastAction={lastAction}
      onOpen={openACB}
      onClose={closeACB}
      onResetDaily={resetDailyACB}
      onResetSpin={resetSpinACB}
      onAddMoney={addMoneyACB}
      onToggleAnswer={toggleAnswerACB}
      onHowToPlay={howToPlayACB}
      onClearHistory={clearHistoryACB}
      onTurnOff={turnOffACB}
    />
  );
});
