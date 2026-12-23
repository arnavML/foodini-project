// resultPresenter.jsx
// Main contributor: Arnav
// -----------------------------------------------------------------------------
// PRESENTER for the result screen.
// "copied" is tiny UI-only state (did we just copy?), so it lives in the
// component (useCopyToClipboard) instead of in the model.
// -----------------------------------------------------------------------------
import { observer } from "mobx-react-lite";
import { ResultView } from "../views/resultView.jsx";
import { Loading } from "./loadingPresenter.jsx";
import { dishAnswer } from "../model/dishNameModel.js";
import { formatMoney } from "../model/formatModel.js";
import { msUntilTomorrow } from "../model/dateModel.js";
import { useCopyToClipboard } from "./useCopyToClipboardPresenter.js";

export const Result = observer(function ResultRender(props) {
  const model = props.model;
  const [copied, copyText] = useCopyToClipboard();

  if (!model.currentGame || !model.currentDish) {
    return <Loading model={model} promiseState={model.currentDishPromiseState} loadingText="Getting your result…" />;
  }

  function copyShareACB() {
    copyText(model.currentShareText);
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
  // Daily game: your streak, your place on today's (live) leaderboard and
  // when the next dish comes.
  let facts = [];
  if (model.currentGame.mode === "daily") {
    // (The rank needs the full leaderboard: no rank while it shows friends only.)
    const board = model.leaderboardScope === "everyone" ? model.leaderboardPromiseState.data : null;
    function isMineCB(entry) {
      return model.user && entry.uid === model.user.uid;
    }
    const place = board ? board.findIndex(isMineCB) : -1;
    const minutes = Math.ceil(msUntilTomorrow(new Date()) / 60000);
    facts = [
      { label: "Streak", value: String(model.streak) },
      { label: "Today's rank", value: place >= 0 ? "#" + (place + 1) + " of " + board.length : "–" },
      { label: "Next dish", value: Math.floor(minutes / 60) + "h " + (minutes % 60) + "m" },
    ];
  }
  return (
    <ResultView
      finished={model.currentStatus !== "playing" && model.currentGame.mode !== "drink" /* a drink has no result page */}
      won={won}
      isDaily={model.currentGame.mode === "daily"}
      gaveUp={model.currentGame.gaveUp}
      scoreText={formatMoney(won ? model.currentBalance : 0)}
      facts={facts}
      shareText={model.currentShareText}
      copied={copied}
      answer={dishAnswer(model.currentDish)}
      dish={model.currentDish}
      onCopyShare={copyShareACB}
      onBackToBoard={backToBoardACB}
      onPlayFree={playFreeACB}
      onLeaderboard={leaderboardACB}
    />
  );
});
