// howToPlayView.jsx
// -----------------------------------------------------------------------------
// "How to play" pop-up: shown on a player's first visit and from the "?" button.
// Three short steps; the rest is folded away under "All the rules".
// Props:
//   budgetText, penaltyText -> "$100", "$10"
//   maxSpinBonusText        -> "$20" (the biggest daily-spin money prize)
//   clues                   -> [{ emoji, label, priceText, priceLevel }]  (priceLevel: 0 cheap .. 4 expensive)
//   priceScale              -> the texts of the price colours
//   postResults             -> true if your results are posted to our Discord
//   onPostResults(yes)      -> the player changed that
//   onClose()
// -----------------------------------------------------------------------------
import { PRICE_COLORS, PriceScaleView } from "./priceScaleView.jsx";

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
        <b className={"w-12 border-2 border-ink text-center " + PRICE_COLORS[clue.priceLevel]}>
          {clue.priceText}
        </b>
      </li>
    );
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4" onClick={backdropClickedACB}>
      <div
        className="flex max-h-[90vh] w-full max-w-sm flex-col border-3 border-ink bg-white shadow-[5px_5px_0_var(--color-ink)]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="how-title"
      >
        <div className="min-h-0 overflow-y-auto p-4">
          <h2 id="how-title" className="title">
            How to play
          </h2>
          <p className="mt-2 text-sm">
            Guess today's hidden dish. You start with <b>{props.budgetText}</b>, and your score is what's left.
          </p>
          <p className="mt-3 mb-1 text-sm">
            <b>1. Flip cards.</b> The colour shows the price:
          </p>
          <PriceScaleView texts={props.priceScale} />
          <p className="mt-3 text-sm">
            <b>2. Guess any time.</b> A wrong guess costs <b>{props.penaltyText}</b>. The everyday name is enough, like <b>chicken curry</b>.
          </p>
          <p className="mt-3 text-sm">
            <b>3. Tap the pizza</b> for a bonus: guess today's drink, then spin.
          </p>
          <details className="mt-3 border-3 border-ink bg-paper px-3 py-2 text-sm">
            <summary className="cursor-pointer font-bold">All the rules</summary>
            <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-4">
              <li>Everyone gets the same dish. Giving up scores $0.</li>
              <li>Only the kind of dish (“curry”) is too vague.</li>
              <li>The drink's own score doesn't count. Win 3 days in a row for a second spin.</li>
              <li>
                One card hides a mystery tile. Bonuses give up to <b>{props.maxSpinBonusText}</b>, but some cost you money.
              </li>
              <li>Pricier ingredients have pricier cards. Clue cards cost:</li>
            </ul>
            <ul className="mt-1">{props.clues.map(renderClueCB)}</ul>
          </details>
          <label className="mt-3 flex cursor-pointer items-start gap-2 text-xs">
            <input className="h-5 w-5 shrink-0 accent-ink" type="checkbox" checked={props.postResults} onChange={postResultsChangedACB} />
            <span>Post my first name, score and cards flipped to Foodini's Discord. Never the answer.</span>
          </label>
        </div>
        {/* outside the scrolling part, so Play is always in sight */}
        <div className="border-t-3 border-ink p-3">
          <button className="btn-main w-full" onClick={closeClickedACB}>
            Play
          </button>
        </div>
      </div>
    </div>
  );
}
