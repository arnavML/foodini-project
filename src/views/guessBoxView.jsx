// guessBoxView.jsx
// -----------------------------------------------------------------------------
// Type a dish name, pick a suggestion, or give up.
// Giving up ends the game, so the first click only asks "Sure?".
// Props:
//   text            -> what is typed (model.guessText)
//   suggestions     -> [{ id, title }] (may be empty)
//   disabled        -> true when the game is over
//   penaltyText     -> "$10"
//   confirmGiveUp   -> true after the first click on "Give up"
//   onTextChange(text), onGuess(text, recipeId), onGiveUp(), onCancelGiveUp()
// -----------------------------------------------------------------------------
export function GuessBoxView(props) {
  function textChangedACB(event) {
    props.onTextChange(event.target.value);
  }
  function formSubmittedACB(event) {
    event.preventDefault(); // don't reload the page
    props.onGuess(props.text, null);
  }
  function giveUpClickedACB() {
    props.onGiveUp();
  }
  function cancelClickedACB() {
    props.onCancelGiveUp();
  }
  function renderSuggestionCB(suggestion) {
    function suggestionClickedACB() {
      props.onGuess(suggestion.title, suggestion.id);
    }
    return (
      <li key={suggestion.id}>
        <button type="button" className="w-full px-4 py-2.5 text-left hover:bg-cream" onClick={suggestionClickedACB}>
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
          className="field text-lg"
          placeholder="Which dish is it?"
          value={props.text}
          onChange={textChangedACB}
          aria-label="Your guess"
        />
        <button type="submit" className="btn-main px-6" disabled={!props.text.trim()}>
          Guess
        </button>
        {props.suggestions.length > 0 && (
          <ul className="absolute left-0 right-0 top-full z-10 mt-1 overflow-hidden rounded-xl bg-white shadow-xl ring-1 ring-crust">
            {props.suggestions.map(renderSuggestionCB)}
          </ul>
        )}
      </form>

      <div className="mt-2 flex items-center justify-between text-sm text-ink/50">
        <span>A wrong guess costs {props.penaltyText}.</span>
        {props.confirmGiveUp ? (
          <span className="flex gap-2">
            <button className="btn-dark px-3 py-1 text-sm" onClick={giveUpClickedACB}>
              Yes, give up
            </button>
            <button className="btn-plain px-3 py-1 text-sm" onClick={cancelClickedACB}>
              Keep playing
            </button>
          </span>
        ) : (
          <button className="underline hover:text-ink" onClick={giveUpClickedACB}>
            Give up
          </button>
        )}
      </div>
    </div>
  );
}
