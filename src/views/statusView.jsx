// statusView.jsx
// -----------------------------------------------------------------------------
// The top of the game page: money left, a bar, and the guesses so far.
// Props:
//   title        -> "Daily dish · 8 Dec" or "Free play"
//   moneyText    -> "$76"
//   budgetText   -> "$100"
//   percentLeft  -> 0..100 (width of the bar)
//   summary      -> "2 cards flipped · 1 wrong guess"
//   guesses      -> [{ text, correct }]
//   note         -> extra line (e.g. free play info) or ""
//   finished     -> true when the game is over
//   onShowResult()
// -----------------------------------------------------------------------------
export function StatusView(props) {
  function showResultClickedACB() {
    props.onShowResult();
  }
  function renderGuessCB(guess, index) {
    const color = guess.correct ? "bg-basil/15 text-basil" : "bg-tomato/10 text-tomato-dark line-through";
    return (
      <li key={index} className={"rounded-full px-3 py-1 text-sm " + color}>
        {guess.text}
      </li>
    );
  }
  // green when there's plenty left, yellow in the middle, red when it's low
  const barColor = props.percentLeft > 50 ? "bg-basil" : props.percentLeft > 20 ? "bg-saffron" : "bg-tomato";

  return (
    <section className="panel">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="caps">{props.title}</p>
          <p className="font-display text-5xl font-bold leading-tight">
            {props.moneyText}
            <span className="ml-2 text-base font-normal text-ink/50">of {props.budgetText}</span>
          </p>
        </div>
        {props.finished && (
          <button className="btn-main" onClick={showResultClickedACB}>
            See result
          </button>
        )}
      </div>

      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-crust">
        <div className={"h-full transition-all duration-500 " + barColor} style={{ width: props.percentLeft + "%" }} />
      </div>
      <p className="mt-2 text-sm text-ink/60">{props.summary}</p>

      {props.guesses.length > 0 && <ul className="mt-3 flex flex-wrap gap-2">{props.guesses.map(renderGuessCB)}</ul>}
      {props.note && <p className="mt-3 text-xs text-ink/50">{props.note}</p>}
    </section>
  );
}
