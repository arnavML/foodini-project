// devMenuView.jsx
// -----------------------------------------------------------------------------
// The developer menu: a small 🛠 button in the bottom-right corner, and a
// panel with testing tools. Only shown when developer mode is on
// (see devMenuPresenter.jsx).
// Props:
//   open            -> the panel is showing
//   facts           -> [[name, value], ...] current state, e.g. ["Money", "$46"]
//   answerText      -> today's dish when "Show answer" is on, else ""
//   hasGame         -> a game is on the board (money / spin buttons work)
//   extraMoneyText  -> "$50"
//   confirmClear    -> "Clear stats" was clicked once: ask to confirm
//   lastAction      -> what the last button did, or ""
//   onOpen(), onClose(), onResetDaily(), onResetSpin(), onAddMoney(),
//   onToggleAnswer(), onHowToPlay(), onClearHistory(), onTurnOff()
// -----------------------------------------------------------------------------
const TOOL = "btn-plain w-full justify-start gap-2 text-left text-xs";

export function DevMenuView(props) {
  function openClickedACB() {
    props.onOpen();
  }
  function closeClickedACB() {
    props.onClose();
  }
  function backdropClickedACB(event) {
    if (event.target === event.currentTarget) props.onClose(); // only clicks OUTSIDE the box
  }
  function resetDailyClickedACB() {
    props.onResetDaily();
  }
  function resetSpinClickedACB() {
    props.onResetSpin();
  }
  function addMoneyClickedACB() {
    props.onAddMoney();
  }
  function answerClickedACB() {
    props.onToggleAnswer();
  }
  function howToPlayClickedACB() {
    props.onHowToPlay();
  }
  function clearHistoryClickedACB() {
    props.onClearHistory();
  }
  function turnOffClickedACB() {
    props.onTurnOff();
  }
  function renderFactCB(fact) {
    return (
      <div key={fact[0]} className="contents">
        <dt className="text-ink/60">{fact[0]}</dt>
        <dd className="text-right font-bold">{fact[1]}</dd>
      </div>
    );
  }

  if (!props.open) {
    return (
      <button
        className="fixed bottom-4 right-4 z-40 border-3 border-ink bg-white px-2.5 py-1.5 text-lg shadow-[3px_3px_0_var(--color-ink)] hover:bg-mustard"
        onClick={openClickedACB}
        title="Developer menu"
        aria-label="Open the developer menu"
      >
        🛠
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-end bg-ink/40 p-4" onClick={backdropClickedACB}>
      <div
        className="panel max-h-[90vh] w-full max-w-xs overflow-y-auto border-dashed"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dev-title"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="caps text-miss">Testing only</p>
            <h2 id="dev-title" className="title">
              🛠 Developer
            </h2>
          </div>
          <button className="px-2 text-2xl font-black" onClick={closeClickedACB} aria-label="Close the developer menu">
            ×
          </button>
        </div>

        <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-0.5 border-3 border-ink bg-paper p-2 text-xs">
          {props.facts.map(renderFactCB)}
        </dl>

        <div className="mt-3 flex flex-col gap-2">
          <button className={TOOL} onClick={resetDailyClickedACB}>
            ↺ Start today's game over
          </button>
          <button className={TOOL} onClick={resetSpinClickedACB} disabled={!props.hasGame}>
            🎲 Reset today's bonus
          </button>
          <button className={TOOL} onClick={addMoneyClickedACB} disabled={!props.hasGame}>
            💰 Add {props.extraMoneyText}
          </button>
          <button className={TOOL} onClick={answerClickedACB}>
            👀 {props.answerText ? "Hide" : "Show"} the answer
          </button>
          {props.answerText && <p className="border-3 border-ink bg-mustard p-2 text-xs font-bold">{props.answerText}</p>}
          <button className={TOOL} onClick={howToPlayClickedACB}>
            ? Show "How to play"
          </button>
          <button
            className={TOOL + (props.confirmClear ? " bg-miss text-white hover:bg-miss" : "")}
            onClick={clearHistoryClickedACB}
          >
            🗑 {props.confirmClear ? "Sure? Click again to clear" : "Clear my stats"}
          </button>
        </div>

        <p className="mt-3 min-h-4 text-xs font-bold text-hit" aria-live="polite">
          {props.lastAction}
        </p>
        <p className="mt-1 text-[11px] text-ink/60">
          Changes are saved to your account. The leaderboard keeps the first score you posted today.
        </p>
        <button className="caps mt-3 underline" onClick={turnOffClickedACB}>
          Turn off developer mode
        </button>
      </div>
    </div>
  );
}
