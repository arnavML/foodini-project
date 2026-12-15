// statsPresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for the stats/profile page. It turns the history in the model
// into the small, display-ready arrays the view needs.
// Clicking a bar in the (Recharts) score chart shows that day's dish: the chart
// fires the event, the view passes it up, and this presenter remembers which
// bar is selected (tiny UI-only state, so useState, not the model).
// -----------------------------------------------------------------------------
import { useState } from "react";
import { observer } from "mobx-react-lite";
import { StatsView } from "../views/statsView.jsx";
import { makeScoreChartData, makeResultChartData, formatMoney, formatDay, isWonCB } from "../model/gameLogic.js";

export const Stats = observer(function StatsRender(props) {
  const model = props.model;
  const stats = model.stats;
  const [selectedBar, setSelectedBar] = useState(null); // index in scoreChart, or null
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

  const scoreChart = makeScoreChartData(model.history);
  const selectedPoint = selectedBar === null ? null : scoreChart[selectedBar];
  const selectedDay = selectedPoint
    ? {
        day: selectedPoint.day,
        title: selectedPoint.title,
        result: selectedPoint.won ? "Solved · $" + selectedPoint.score + " left" : "Not solved · $0",
      }
    : null;

  function selectBarACB(index) {
    setSelectedBar(index === selectedBar ? null : index); // click again to hide
  }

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
      scoreChart={scoreChart}
      selectedBar={selectedBar}
      selectedDay={selectedDay}
      onSelectBar={selectBarACB}
      resultChart={makeResultChartData(stats)}
      solvedDishes={solvedDishes}
    />
  );
});
