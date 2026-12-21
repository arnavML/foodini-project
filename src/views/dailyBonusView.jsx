// dailyBonusView.jsx
// -----------------------------------------------------------------------------
// The pop-up for a daily-bonus show: the pizza wheel, or the mystery tile's
// scratch card / fortune cookie. This view is the frame around the show:
// header, the show itself (already rendered by the presenter), the result,
// the big button, and the list of prizes.
// Props:
//   kicker       -> small line above the title ("1 spin left", "That card hid a scratch card")
//   title        -> "Pizza wheel" / "Mystery tile!"
//   soundOn      -> sound effects are on
//   game         -> the rendered show (PizzaWheelView, ScratchCardView, FortuneCookieView)
//   result       -> { title, text, mood } once the draw is over, else null
//   shake        -> the draw just went badly (the pop-up shakes)
//   actionText   -> text of the big button, or "" for no button
//   actionDisabled
//   oddsText     -> "7 help · 4 hurt · 1 blank"
//   rows         -> [{ id, title, text, mood }] every prize, for the list
//   onAction(), onToggleSound(), onClose()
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
        className={"panel relative flex max-h-[94vh] w-full max-w-sm flex-col gap-4 overflow-y-auto overflow-x-hidden " + (props.shake ? "animate-shake" : "")}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bonus-title"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="caps text-ink/60">{props.kicker}</p>
            <h2 id="bonus-title" className="title">
              {props.title}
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
            <button className="px-2 text-2xl font-black" onClick={closeClickedACB} aria-label="Close">
              ×
            </button>
          </div>
        </div>

        <div className="pt-8">{props.game}</div>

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
