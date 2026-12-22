// resultPresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for the result screen.
// "copied" is tiny UI-only state (did we just copy?), so it lives in the
// component (useCopyToClipboard) instead of in the model.
// -----------------------------------------------------------------------------
import { observer } from "mobx-react-lite";
import { ResultView } from "../views/resultView.jsx";
import { SuspenseView } from "../views/suspenseView.jsx";
import { formatMoney, dishAnswer } from "../model/gameLogicModel.js";
import { msUntilTomorrow } from "../model/dateModel.js";
import { useCopyToClipboard } from "./useCopyToClipboardPresenter.js";

export const Result = observer(function ResultRender(props) {
  const model = props.model;
  const [copied, copyText] = useCopyToClipboard();

  if (!model.currentGame || !model.currentDish) {
    const dishState = model.currentDishPromiseState;
    return <SuspenseView promise={dishState.promise} error={dishState.error} />;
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
  // Posting to Discord happens by itself (model.discordEffect); here we only say how it went.
  const discord = model.discordPromiseState;
  let discordText = "";
  if (discord.error) discordText = "We couldn't post this to our Discord. Your score is saved.";
  else if (discord.data) discordText = discord.data.posted ? "Posted to our Discord ✓ (without the answer)" : "";
  else if (discord.promise) discordText = "Posting to our Discord…";

  // Daily game: your streak, your place on today's (live) leaderboard and
  // when the next dish comes.
  let facts = [];
  if (model.currentGame.mode === "daily") {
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
      discordText={model.currentGame.mode === "daily" ? discordText : ""}
      onCopyShare={copyShareACB}
      onBackToBoard={backToBoardACB}
      onPlayFree={playFreeACB}
      onLeaderboard={leaderboardACB}
    />
  );
});
