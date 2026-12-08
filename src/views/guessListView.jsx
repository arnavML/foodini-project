// guessListView.jsx
// -----------------------------------------------------------------------------
// The list of guesses made so far.
// Props:
//   guesses     -> [{ text, correct }]
//   penaltyText -> "$1.00"
// -----------------------------------------------------------------------------
export function GuessListView(props) {
  function renderGuessCB(guess, index) {
    return (
      <li
        key={index}
        className={
          "rounded-lg px-3 py-2 text-sm " + (guess.correct ? "bg-basil/15 text-basil" : "bg-tomato/10 text-tomato-dark")
        }
      >
        {guess.correct ? "✅" : "❌"} {guess.text}
      </li>
    );
  }
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-crust">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-ink/60">Your guesses</h2>
      {props.guesses.length === 0 ? (
        <p className="mt-2 text-sm text-ink/60">No guesses yet. A wrong guess costs {props.penaltyText}.</p>
      ) : (
        <ul className="mt-2 space-y-2">{props.guesses.map(renderGuessCB)}</ul>
      )}
    </div>
  );
}
