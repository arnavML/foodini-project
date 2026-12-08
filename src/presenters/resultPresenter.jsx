// resultPresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for the result screen.
// "copied" is tiny UI-only state (did we just copy?), so it lives in the
// component with React's useState instead of in the model.
// -----------------------------------------------------------------------------
import { useState } from "react";
import { observer } from "mobx-react-lite";
import { ResultView } from "../views/resultView.jsx";
import { SuspenseView } from "../views/suspenseView.jsx";
import { formatMoney } from "../model/gameLogic.js";

export const Result = observer(function ResultRender(props) {
  const model = props.model;
  const [copied, setCopied] = useState(false);

  if (!model.currentGame || !model.currentDish) {
    const dishState = model.currentDishPromiseState;
    return <SuspenseView promise={dishState.promise} error={dishState.error} />;
  }

  function copyShareACB() {
    function copiedACB() {
      setCopied(true);
    }
    navigator.clipboard.writeText(model.currentShareText).then(copiedACB).catch(console.error);
  }
  function backToBoardACB() {
    window.location.hash = "#/";
  }
  function playFreeACB() {
    window.location.hash = "#/free";
  }
  function leaderboardACB() {
    window.location.hash = "#/leaderboard";
  }

  const won = model.currentStatus === "won";
  return (
    <ResultView
      finished={model.currentStatus !== "playing"}
      won={won}
      isDaily={model.currentGame.mode === "daily"}
      scoreText={formatMoney(won ? model.currentBalance : 0)}
      shareText={model.currentShareText}
      copied={copied}
      dish={model.currentDish}
      onCopyShare={copyShareACB}
      onBackToBoard={backToBoardACB}
      onPlayFree={playFreeACB}
      onLeaderboard={leaderboardACB}
    />
  );
});
