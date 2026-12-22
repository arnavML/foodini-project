// howToPlayView.jsx
// -----------------------------------------------------------------------------
// "How to play" pop-up: shown on a player's first visit and from the "?" button.
// Props:
//   budgetText, penaltyText -> "$100", "$10"
//   maxSpinBonusText        -> "$20" (the biggest daily-spin money prize)
//   clues                   -> [{ emoji, label, priceText, priceLevel }]  (priceLevel: 0 cheap .. 100 expensive)
//   postResults             -> true if your results are posted to our Discord
//   onPostResults(yes)      -> the player changed that
//   onClose()
// -----------------------------------------------------------------------------
import { priceColor, PRICE_SCALE } from "./priceColorView.js";

export function HowToPlayView(props) {
  function closeClickedACB() {
    props.onClose();
  }
  function postResultsChangedACB(event) {
    props.onPostResults(event.target.checked);
  }
  function backdropClickedACB(event) {
    if (event.target === event.currentTarget) props.onClose(); // only clicks OUTSIDE the box
  }
  function renderClueCB(clue) {
    return (
      <li key={clue.label} className="flex items-center justify-between border-b-2 border-ink py-1 last:border-b-0">
        <span>
          {clue.emoji} {clue.label}
        </span>
        <b className="w-12 border-2 border-ink text-center" style={{ backgroundColor: priceColor(clue.priceLevel) }}>
          {clue.priceText}
        </b>
      </li>
    );
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4" onClick={backdropClickedACB}>
      <div
        className="panel max-h-[90vh] w-full max-w-sm overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="how-title"
      >
        <h2 id="how-title" className="title">
          How to play
        </h2>
        <ul className="mt-3 flex flex-col gap-2 text-sm">
          <li>
            One hidden dish a day, same for everyone. You start with <b>{props.budgetText}</b>.
          </li>
          <li className="flex items-center gap-2">
            <span className="h-5 w-5 shrink-0 border-3 border-ink bg-mustard" /> Ingredient tile. Pricier ingredient =
            pricier tile.
          </li>
          <li className="flex items-center gap-2">
            <span className="h-5 w-5 shrink-0 border-3 border-ink bg-sky" /> Clue tile. Prices:
          </li>
        </ul>
        <ul className="mt-2 border-3 border-ink bg-paper px-3 py-1 text-sm">{props.clues.map(renderClueCB)}</ul>
        <p className="mt-3 flex items-center gap-2 text-sm">
          Cheap <span className="h-4 grow border-3 border-ink" style={{ background: PRICE_SCALE }} /> Expensive
        </p>
        <p className="mt-3 text-sm">
          Guess any time. Wrong guess = <b>−{props.penaltyText}</b>. Score = money left. Giving up scores <b>$0</b>.
        </p>
        <p className="mt-2 text-sm">
          The everyday name is enough: <b>chicken curry</b> counts for “Slow Cooker Thai Chicken Curry with Rice”. Just the kind of dish (<b>curry</b>) is too vague.
        </p>
        <p className="mt-2 text-sm">
          <b>Daily bonus:</b> tap the pizza next to your money and guess today's <b>drink</b> to unlock its spin. It's the same game with a cocktail, and its score doesn't count. Win 3 days in a row to bake the whole pizza for a second spin. One card on the board
          hides a mystery tile: a scratch card or a fortune cookie. Win up to <b>{props.maxSpinBonusText}</b>, a cheaper card or a free wrong guess… or lose some.
        </p>
        <label className="mt-3 flex cursor-pointer items-start gap-2 border-3 border-ink bg-paper p-2 text-sm">
          <input className="mt-0.5 h-5 w-5 shrink-0 accent-ink" type="checkbox" checked={props.postResults} onChange={postResultsChangedACB} />
          <span>
            Post my daily result to <b>Foodini's Discord channel</b>: first name, score and cards flipped, never the answer.
          </span>
        </label>
        <button className="btn-main mt-4 w-full" onClick={closeClickedACB}>
          Play
        </button>
      </div>
    </div>
  );
}
