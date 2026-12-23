// guessBoxView.jsx
// Main contributor: Arnav
// -----------------------------------------------------------------------------
// Type a dish name (or click a suggestion to fill it in), then press Guess.
// Clicking a suggestion does NOT guess yet, so a misclick costs nothing.
// Giving up ends the game with a score of $0, so the first click only asks.
// Props:
//   text            -> what is typed (model.guessText)
//   suggestions     -> [{ id, title }] (may be empty; a long list scrolls)
//   disabled        -> true when the game is over (then nothing is shown)
//   placeholder     -> "Name the dish..."
//   penaltyText     -> "$10"
//   giveUpText      -> the question after "Give up": "Score $0?"
//   confirmGiveUp   -> true after the first click on "Give up"
//   onTextChange(text), onPickSuggestion({ id, title }), onGuess(),
//   onGiveUp(), onCancelGiveUp()
// -----------------------------------------------------------------------------
export function GuessBoxView(props) {
  function textChangedACB(event) {
    props.onTextChange(event.target.value);
  }
  function formSubmittedACB(event) {
    event.preventDefault(); // don't reload the page
    props.onGuess();
  }
  function giveUpClickedACB() {
    props.onGiveUp();
  }
  function cancelClickedACB() {
    props.onCancelGiveUp();
  }
  function renderSuggestionCB(suggestion) {
    function suggestionClickedACB() {
      props.onPickSuggestion(suggestion);
    }
    return (
      <li key={suggestion.id} className="border-b-2 border-ink last:border-b-0">
        <button type="button" className="w-full px-3 py-2 text-left hover:bg-mustard" onClick={suggestionClickedACB}>
          {suggestion.title}
        </button>
      </li>
    );
  }

  if (props.disabled) return null; // game over: nothing to guess

  return (
    <div>
      <form className="relative flex gap-2" onSubmit={formSubmittedACB}>
        <input
          className="field"
          placeholder={props.placeholder}
          value={props.text}
          onChange={textChangedACB}
          aria-label="Your guess"
        />
        <button type="submit" className="btn-main" disabled={!props.text.trim()}>
          Guess
        </button>
        {props.suggestions.length > 0 && (
          <ul key={props.text /* a new letter: back to the top of the list */} className="absolute left-0 right-0 top-full z-30 mt-1 max-h-72 overflow-y-auto overscroll-contain border-3 border-ink bg-white shadow-[5px_5px_0_var(--color-ink)]">
            {props.suggestions.map(renderSuggestionCB)}
          </ul>
        )}
      </form>

      <div className="mt-2 flex items-center justify-between text-xs">
        <span className="text-ink/70">Wrong guess = −{props.penaltyText}</span>
        {props.confirmGiveUp ? (
          <span className="flex items-center gap-2">
            <span className="font-bold">{props.giveUpText}</span>
            <button className="btn-dark px-2 py-1 text-xs" onClick={giveUpClickedACB}>
              Give up
            </button>
            <button className="btn-plain px-2 py-1 text-xs" onClick={cancelClickedACB}>
              No
            </button>
          </span>
        ) : (
          <button className="caps underline" onClick={giveUpClickedACB}>
            Give up
          </button>
        )}
      </div>
    </div>
  );
}
