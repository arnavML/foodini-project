// dailyBonusView.jsx
// -----------------------------------------------------------------------------
// The pop-up for a daily-bonus show: the pizza wheel, or the mystery tile's
// scratch card / fortune cookie. This view is the frame around the show:
// header (with a ? button for the prize guide, the sound switch and close),
// the show itself (already rendered by the presenter), the result, the big
// button. With the guide open, the guide replaces the show. It fits the
// screen without a scrollbar (the wheel shrinks on short screens).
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
//   flyFrom      -> { x, y, size } of the mystery tile on the screen while the
//                   show still flies out of it, else null. Until it lands, only
//                   the show itself is visible, not the box around it.
//   onLanded()   -> it has landed
//   onAction(), onToggleGuide(), onToggleSound(), onClose()
// -----------------------------------------------------------------------------
import { useLayoutEffect, useRef } from "react";

const RESULT_LOOK = {
  help: "bg-hit text-white",
  hurt: "bg-miss text-white",
  blank: "bg-paper text-ink",
};

export function DailyBonusView(props) {
  const homeRef = useRef(null); // where the show belongs in the box
  const flying = Boolean(props.flyFrom);
  // The way from the show's place to the tile, for the mystery-fly animation (index.css).
  function aimACB() {
    if (!props.flyFrom) return;
    const home = homeRef.current;
    const box = home.getBoundingClientRect();
    home.style.setProperty("--fly-x", props.flyFrom.x - (box.left + box.width / 2) + "px");
    home.style.setProperty("--fly-y", props.flyFrom.y - (box.top + box.height / 2) + "px");
    home.style.setProperty("--fly-scale", String(props.flyFrom.size / box.width));
  }
  useLayoutEffect(aimACB, [props.flyFrom]);
  function animationEndedACB(event) {
    if (event.animationName === "mystery-fly") props.onLanded();
  }
  function closeClickedACB() {
    props.onClose();
  }
  function backdropClickedACB(event) {
    if (event.target === event.currentTarget && !flying) props.onClose(); // only clicks OUTSIDE the box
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
  return (
    <div
      className={"fixed inset-0 z-50 flex items-center justify-center p-4 transition-colors duration-300 " + (flying ? "bg-transparent" : "bg-ink/60")}
      onClick={backdropClickedACB}
    >
      <div
        className={
          "panel relative flex max-h-[96dvh] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden w-full max-w-sm flex-col gap-4 transition-colors duration-200 " +
          (flying ? "border-transparent bg-transparent shadow-none " : "overflow-y-auto overflow-x-hidden ") +
          (props.shake ? "animate-shake" : "")
        }
        role="dialog"
        aria-modal="true"
        aria-labelledby="bonus-title"
      >
        <div className={"flex items-start justify-between gap-2 transition-opacity duration-200 " + (flying ? "invisible opacity-0" : "")}>
          <div>
            <p className="caps text-ink/70">{props.kicker}</p>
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
          <div ref={homeRef} className="pt-8">
            <div className={flying ? "mystery-flying" : ""} onAnimationEnd={animationEndedACB}>
              {props.game}
            </div>
          </div>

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

        </div>
      </div>
    </div>
  );
}
