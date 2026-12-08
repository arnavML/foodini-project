// statsPresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for the stats/profile page. It turns the history in the model
// into the small, display-ready arrays the view needs.
// -----------------------------------------------------------------------------
import { observer } from "mobx-react-lite";
import { StatsView } from "../views/statsView.jsx";
import { makeScoreChartData, makeResultChartData, formatMoney, formatDay } from "../model/gameLogic.js";

export const Stats = observer(function StatsRender(props) {
  const model = props.model;
  const stats = model.stats;

  function isWonCB(entry) {
    return entry.won;
  }
  function toSolvedDishCB(entry, index) {
    return {
      key: entry.mode + entry.dateKey + entry.dishId + index,
      title: entry.title,
      image: entry.image,
      meta: (entry.mode === "daily" ? formatDay(entry.dateKey) : "Free play") + " · " + formatMoney(entry.score),
    };
  }
  // filter() makes a copy, so reverse() (newest first) doesn't change the model
  const solvedDishes = model.history.filter(isWonCB).reverse().map(toSolvedDishCB);

  const numbers = [
    { label: "Played", value: stats.played },
    { label: "Win %", value: stats.winRate },
    { label: "Streak", value: model.streak },
    { label: "Average score", value: formatMoney(stats.averageScore) },
    { label: "Best score", value: formatMoney(stats.bestScore) },
  ];

  return (
    <StatsView
      name={(model.user.displayName || "Player").split(" ")[0]}
      numbers={numbers}
      hasGames={stats.played > 0}
      scoreChart={makeScoreChartData(model.history)}
      resultChart={makeResultChartData(stats)}
      solvedDishes={solvedDishes}
    />
  );
});
