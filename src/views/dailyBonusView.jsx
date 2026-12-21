// dailyBonusView.jsx
// -----------------------------------------------------------------------------
// The daily bonus pop-up. The player picks HOW to draw today's bonus (pizza
// wheel, cloches, fortune cookie or scratch card: same odds, different show).
// This view is the frame around the game: header, game tabs, the game itself
// (already rendered by the presenter), the result, and the list of prizes.
// Props:
//   games        -> [{ id, label }]; gameId -> the open one
//   gamesLocked  -> a draw is under way: you can't switch games
//   drawsText    -> "1 draw left" / "2 draws left · 3-day streak bonus"
//   soundOn      -> sound effects are on
//   game         -> the rendered mini-game view
//   result       -> { title, text, mood } once the draw is over, else null
//   shake        -> the draw just went badly (the pop-up shakes)
//   actionText   -> text of the big button, or "" for no button
//   actionDisabled
//   oddsText     -> "7 help · 4 hurt · 1 blank"
//   rows         -> [{ id, title, text, mood }] every prize, for the list
//   onPickGame(id), onAction(), onToggleSound(), onClose()
// -----------------------------------------------------------------------------
const RESULT_LOOK = { help: "bg-hit text-white", hurt: "bg-miss text-white", blank: "bg-paper text-ink" };
const MARKER_LOOK = { help: "bg-hit", hurt: "bg-miss", blank: "bg-ink/30" };

export function DailyBonusView(props) {
  function closeClickedACB() {
    props.onClose();
  }
  function backdropClickedACB(event) {
    if (event.target === event.currentTarget) props.onClose(); // only clicks OUTSIDE the box
  }
  function actionClickedACB() {
    props.onAction();
  }
  function soundClickedACB() {
    props.onToggleSound();
  }
  function renderTabCB(game) {
    function tabClickedACB() {
      props.onPickGame(game.id);
    }
    const open = game.id === props.gameId;
    return (
      <button
        key={game.id}
        role="tab"
        aria-selected={open}
        className={
          "flex-1 border-r-3 border-ink px-1 py-1.5 text-[10px] font-bold uppercase leading-tight last:border-r-0 disabled:cursor-not-allowed " +
          (open ? "bg-ink text-paper" : "bg-white hover:bg-mustard disabled:opacity-40 disabled:hover:bg-white")
        }
        onClick={tabClickedACB}
        disabled={props.gamesLocked && !open}
      >
        {game.label}
      </button>
    );
  }
  function renderRowCB(row) {
    return (
      <li key={row.id} className="flex items-start gap-2 py-1">
        <span className={"mt-1 h-2.5 w-2.5 shrink-0 border border-ink " + MARKER_LOOK[row.mood]} />
        <span>
          <b className="uppercase">{row.title}</b> <span className="text-ink/70">{row.text}</span>
        </span>
      </li>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4" onClick={backdropClickedACB}>
      <div
        className={"panel relative flex max-h-[94vh] w-full max-w-sm flex-col gap-4 overflow-y-auto " + (props.shake ? "animate-shake" : "")}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bonus-title"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="caps text-ink/60">{props.drawsText}</p>
            <h2 id="bonus-title" className="title">
              Daily bonus
            </h2>
          </div>
          <div className="flex items-center gap-1">
            <button
              className="border-3 border-ink px-2 py-0.5 text-[10px] font-bold uppercase hover:bg-mustard"
              onClick={soundClickedACB}
              aria-pressed={props.soundOn}
            >
              Sound {props.soundOn ? "on" : "off"}
            </button>
            <button className="px-2 text-2xl font-black" onClick={closeClickedACB} aria-label="Close the daily bonus">
              ×
            </button>
          </div>
        </div>

        <div className="flex border-3 border-ink" role="tablist" aria-label="Choose how to draw">
          {props.games.map(renderTabCB)}
        </div>

        <div>{props.game}</div>

        <div className="min-h-[5.25rem]" aria-live="polite">
          {props.result ? (
            <div className={"border-3 border-ink p-3 animate-pop " + RESULT_LOOK[props.result.mood]}>
              <p className="text-2xl font-black uppercase leading-tight">{props.result.title}</p>
              <p className="text-sm">{props.result.text}</p>
            </div>
          ) : (
            <p className="caps pt-2 text-center text-ink/60">{props.oddsText}</p>
          )}
        </div>

        {props.actionText && (
          <button className="btn-main w-full" onClick={actionClickedACB} disabled={props.actionDisabled}>
            {props.actionText}
          </button>
        )}

        <details className="border-t-3 border-ink pt-2 text-xs">
          <summary className="caps cursor-pointer select-none">All {props.rows.length} prizes · {props.oddsText}</summary>
          <ul className="mt-1">{props.rows.map(renderRowCB)}</ul>
        </details>
      </div>
    </div>
  );
}
