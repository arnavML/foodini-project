// resultPresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for the result screen.
// "copied" is tiny UI-only state (did we just copy?), so it lives in the
// component (useCopyToClipboard) instead of in the model.
// -----------------------------------------------------------------------------
import { observer } from "mobx-react-lite";
import { ResultView } from "../views/resultView.jsx";
import { SuspenseView } from "../views/suspenseView.jsx";
import { CountryView } from "../views/countryView.jsx";
import { makeFlagCollection } from "../model/countryLogicModel.js";
import { formatMoney, formatPeople, dishAnswer } from "../model/gameLogicModel.js";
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

  function showFlagsACB() {
    window.location.hash = "#/stats";
  }

  const won = model.currentStatus === "won";
  // The country box waits for its own request (the rest of the page is already
  // there), and is left out if the dish has no home country.
  const countriesState = model.countriesPromiseState;
  const country = model.currentCountry;
  let countryBox = null;
  if (country) {
    const flags = makeFlagCollection(model.history, countriesState.data);
    function isMineCB(flag) {
      return flag.count > 0;
    }
    const tally = flags.filter(isMineCB).length + " of " + flags.length;
    countryBox = (
      <CountryView
        country={country}
        facts={[
          { label: "Capital", value: country.capital },
          { label: "People", value: formatPeople(country.population) },
          { label: "Languages", value: country.languages.slice(0, 3).join(", ") },
        ]}
        collected={won}
        collectionText={(won ? "Flag collected · " : "Solve a dish from here to get the flag · ") + tally}
        onShowFlags={showFlagsACB}
      />
    );
  } else if (model.currentCountryCode && !countriesState.error) countryBox = <SuspenseView promise={countriesState.promise} />;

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
      finished={model.currentStatus !== "playing"}
      won={won}
      isDaily={model.currentGame.mode === "daily"}
      gaveUp={model.currentGame.gaveUp}
      scoreText={formatMoney(won ? model.currentBalance : 0)}
      facts={facts}
      shareText={model.currentShareText}
      copied={copied}
      answer={dishAnswer(model.currentDish)}
      dish={model.currentDish}
      countryBox={countryBox}
      onCopyShare={copyShareACB}
      onBackToBoard={backToBoardACB}
      onPlayFree={playFreeACB}
      onLeaderboard={leaderboardACB}
    />
  );
});
