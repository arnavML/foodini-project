// statusView.jsx
// Main contributor: Arnav
// -----------------------------------------------------------------------------
// The top of the game page: money left as a row of blocks, and the guesses.
// Props:
//   title        -> "Daily · 8 Dec" or "Free play"
//   moneyText    -> "$46"
//   blocks       -> [true, true, false, ...] one per $10 of the budget;
//                   true = still yours, false = spent
//   summary      -> "3 cards · 2 wrong"
//   guesses      -> [{ text, correct }]
//   note         -> extra line (e.g. free play info) or ""
//   finished     -> true when the game is over
//   corner       -> rendered element for the top right corner (the daily
//                   pizza button), or null
//   onShowResult()
// -----------------------------------------------------------------------------
export function StatusView(props) {
  function showResultClickedACB() {
    props.onShowResult();
  }
  function renderBlockCB(full, index) {
    return <div key={index} className={"h-4 flex-1 border-2 border-ink " + (full ? "bg-ink" : "bg-white")} />;
  }
  function renderGuessCB(guess, index) {
    return (
      <li
        key={index}
        className={
          "border-3 border-ink px-3 py-2 font-bold uppercase text-white " + (guess.correct ? "bg-hit" : "bg-miss")
        }
      >
        {guess.correct ? "✓ " : "✗ "}
        {guess.text}
      </li>
    );
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-end justify-between">
        <div>
          <p className="caps">{props.title}</p>
          <p className="text-5xl font-black leading-none tracking-tighter">{props.moneyText}</p>
        </div>
        <div className="flex items-end gap-3">
          {props.finished ? (
            <button className="btn-main" onClick={showResultClickedACB}>
              Result →
            </button>
          ) : (
            <p className="caps pb-5 text-right text-ink/70">{props.summary}</p>
          )}
          {props.corner}
        </div>
      </div>
      <div className="flex gap-1">{props.blocks.map(renderBlockCB)}</div>
      {props.guesses.length > 0 && <ol className="flex flex-col gap-1">{props.guesses.map(renderGuessCB)}</ol>}
      {props.note && <p className="text-xs text-ink/70">{props.note}</p>}
    </section>
  );
}
