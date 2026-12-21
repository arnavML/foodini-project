// dailyBonusView.jsx
// -----------------------------------------------------------------------------
// The pop-up for a daily-bonus show: the pizza wheel, or the mystery tile's
// scratch card / fortune cookie. This view is the frame around the show:
// header (with a ? button for the prize guide, the sound switch and close),
// the show itself (already rendered by the presenter), the result, the big
// button and today's prizes so far. With the guide open, the guide replaces
// the show.
// Props:
//   kicker       -> small line above the title ("1 spin left", "That card hid a scratch card")
//   title        -> "Pizza wheel" / "Mystery tile!"
//   soundOn      -> sound effects are on
//   game         -> the rendered show (PizzaWheelView, ScratchCardView, FortuneCookieView)
//   result       -> { title, text, mood } once the draw is over, else null
//   shake        -> the draw just went badly (the pop-up shakes)
//   actionText   -> text of the big button, or "" for no button
//   actionDisabled
//   guide        -> the rendered prize guide, or null when it is closed
//   today        -> [{ source, title, note, mood }] today's prizes so far
//   onAction(), onToggleGuide(), onToggleSound(), onClose()
// -----------------------------------------------------------------------------
const RESULT_LOOK = {
  help: "bg-hit text-white",
  hurt: "bg-miss text-white",
  blank: "bg-paper text-ink",
};
const EDGE = {
  help: "border-l-hit",
  hurt: "border-l-miss",
  blank: "border-l-ink/30",
};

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
  function guideClickedACB() {
    props.onToggleGuide();
  }
  function renderTodayCB(entry, index) {
    return (
      <li
        key={index}
        className={
          "border-3 border-l-[10px] border-ink bg-white px-2.5 py-1.5 text-xs leading-tight " +
          EDGE[entry.mood]
        }
      >
        <b className="uppercase">
          {entry.source}: {entry.title}
        </b>{" "}
        <span className="text-ink/70">{entry.note}</span>
      </li>
    );
  }
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4"
      onClick={backdropClickedACB}
    >
      <div
        className={
          "panel relative flex max-h-[94vh] w-full max-w-sm flex-col gap-4 overflow-y-auto overflow-x-hidden " +
          (props.shake ? "animate-shake" : "")
        }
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
          <div className="flex items-center gap-1.5">
            <button
              className={
                "flex h-8 w-8 items-center justify-center border-3 border-ink text-lg font-black leading-none " +
                (props.guide
                  ? "bg-ink text-paper"
                  : "bg-white hover:bg-mustard")
              }
              onClick={guideClickedACB}
              aria-pressed={Boolean(props.guide)}
              aria-label="What can I win?"
              title="What can I win?"
            >
              ?
            </button>
            <button
              className="h-8 border-3 border-ink px-2 text-[10px] font-bold uppercase hover:bg-mustard"
              onClick={soundClickedACB}
              aria-pressed={props.soundOn}
            >
              Sound {props.soundOn ? "on" : "off"}
            </button>
            <button
              className="px-2 text-2xl font-black"
              onClick={closeClickedACB}
              aria-label="Close"
            >
              ×
            </button>
          </div>
        </div>

        {props.guide}
        {/* hidden, not removed, while the guide is open: a half-scratched card keeps its foil */}
        <div className={props.guide ? "hidden" : "flex flex-col gap-4"}>
          <div className="pt-8">{props.game}</div>

          <div aria-live="polite">
            {props.result && (
              <div
                className={
                  "border-3 border-ink p-3 animate-pop " +
                  RESULT_LOOK[props.result.mood]
                }
              >
                <p className="text-2xl font-black uppercase leading-tight">
                  {props.result.title}
                </p>
                <p className="text-sm">{props.result.text}</p>
              </div>
            )}
          </div>

          {props.actionText && (
            <button
              className="btn-main w-full"
              onClick={actionClickedACB}
              disabled={props.actionDisabled}
            >
              {props.actionText}
            </button>
          )}

          {props.today.length > 0 && (
            <div className="flex flex-col gap-1 border-t-3 border-ink pt-3">
              <p className="caps text-ink/60">Today</p>
              <ul className="flex flex-col gap-1">
                {props.today.map(renderTodayCB)}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
