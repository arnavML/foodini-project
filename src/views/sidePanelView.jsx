// sidePanelView.jsx
// -----------------------------------------------------------------------------
// Money left, a bar showing how much of the budget is left, and the streak.
// Props:
//   title         -> "Daily dish 2026-12-08" or "Free play"
//   balanceText   -> "$6.40"
//   budgetText    -> "$10.00"
//   percentLeft   -> 0..100
//   streak, isFree, finished
//   onShowResult()
// -----------------------------------------------------------------------------
export function SidePanelView(props) {
  function showResultClickedACB() {
    props.onShowResult();
  }
  const barColor = props.percentLeft > 50 ? "bg-basil" : props.percentLeft > 20 ? "bg-saffron" : "bg-tomato";
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-crust">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-ink/60">{props.title}</h2>
      <div className="mt-2">
        <span className="font-display text-4xl font-bold">{props.balanceText}</span>
        <span className="ml-1 text-sm text-ink/60">left of {props.budgetText}</span>
      </div>
      <div className="mt-3 h-3 overflow-hidden rounded-full bg-crust">
        <div
          className={"h-full rounded-full transition-all duration-500 " + barColor}
          style={{ width: props.percentLeft + "%" }}
        ></div>
      </div>
      <p className="mt-3 text-sm">
        🔥 Streak: <b>{props.streak}</b> day{props.streak === 1 ? "" : "s"}
      </p>
      {props.isFree && (
        <p className="mt-2 text-xs text-ink/60">Free play doesn't change your streak or the leaderboard.</p>
      )}
      {props.finished && (
        <button
          className="mt-4 w-full rounded-xl bg-basil px-3 py-2 font-semibold text-white hover:brightness-110"
          onClick={showResultClickedACB}
        >
          See result
        </button>
      )}
    </div>
  );
}
