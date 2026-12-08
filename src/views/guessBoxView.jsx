// guessBoxView.jsx
// -----------------------------------------------------------------------------
// Type a dish name, pick a suggestion (autocomplete), or give up.
// Props:
//   text                -> what is typed (lives in the model: model.guessText)
//   suggestions         -> array of { id, title } (may be empty)
//   disabled            -> true when the game is over
//   penaltyText         -> "$1.00"
//   onTextChange(text)
//   onGuess(text, recipeId)   recipeId is null when typed by hand
//   onGiveUp()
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
  function renderSuggestionCB(suggestion) {
    function suggestionClickedACB() {
      props.onGuess(suggestion.title, suggestion.id);
    }
    return (
      <li key={suggestion.id}>
        <button type="button" className="w-full px-4 py-2 text-left hover:bg-crust" onClick={suggestionClickedACB}>
          {suggestion.title}
        </button>
      </li>
    );
  }
  return (
    <form className="relative flex flex-wrap gap-2" onSubmit={formSubmittedACB}>
      <input
        className="min-w-0 flex-1 rounded-xl border-2 border-crust bg-white px-4 py-3 text-lg outline-none focus:border-tomato disabled:bg-crust/40"
        placeholder={props.disabled ? "Game over" : "Which dish is it? Start typing..."}
        value={props.text}
        onChange={textChangedACB}
        disabled={props.disabled}
        aria-label="Your guess"
      />
      <button
        type="submit"
        className="rounded-xl bg-tomato px-5 py-3 font-semibold text-white hover:bg-tomato-dark disabled:opacity-40"
        disabled={props.disabled || !props.text.trim()}
        title={"A wrong guess costs " + props.penaltyText}
      >
        Guess
      </button>
      <button
        type="button"
        className="rounded-xl px-4 py-3 text-ink/60 ring-1 ring-crust hover:bg-crust disabled:opacity-40"
        onClick={giveUpClickedACB}
        disabled={props.disabled}
      >
        Give up
      </button>
      {props.suggestions.length > 0 && (
        <ul className="absolute left-0 right-0 top-full z-10 mt-1 overflow-hidden rounded-xl bg-white shadow-xl ring-1 ring-crust">
          {props.suggestions.map(renderSuggestionCB)}
        </ul>
      )}
    </form>
  );
}
