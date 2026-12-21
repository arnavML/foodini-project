// clochesView.jsx
// -----------------------------------------------------------------------------
// Daily bonus game 2: THREE CLOCHES. Three covered plates; you lift one and
// get what is under it. Then the other two lift too, showing what you missed
// (only for show: they are picked at random by the presenter, the model drew
// your result alone).
// Props:
//   plates   -> 3 x { title, mood } or null (not drawn yet)
//   picked   -> the index you lifted, or null
//   stage    -> "choose" | "lifted" (yours is up) | "all" (all are up)
//   canPick  -> a draw is left
//   onPick(index)
// -----------------------------------------------------------------------------
const CHIP = { help: "bg-hit text-white", hurt: "bg-miss text-white", blank: "bg-white text-ink/60" };

export function ClochesView(props) {
  function renderClocheCB(plate, index) {
    function pickedACB() {
      props.onPick(index);
    }
    const mine = props.picked === index;
    const lifted = (mine && props.stage !== "choose") || props.stage === "all";
    const choosing = props.stage === "choose" && props.canPick;
    return (
      <div key={index} className="relative flex h-40 flex-1 flex-col items-center justify-end">
        {/* what is on the plate */}
        <div className={"mb-3 flex h-16 w-full items-center justify-center px-1 text-center " + (lifted ? "" : "invisible")}>
          {plate && (
            <span
              className={
                "border-3 border-ink px-1.5 py-1 text-xs font-black uppercase leading-tight " +
                CHIP[plate.mood] +
                (mine ? " shadow-[3px_3px_0_var(--color-ink)]" : " opacity-60")
              }
            >
              {plate.title}
            </span>
          )}
        </div>
        {/* the plate */}
        <div className="h-3 w-full rounded-[50%] border-3 border-ink bg-white" />
        {/* the cloche (a button while you can choose) */}
        <button
          className={
            "absolute bottom-2 flex h-24 w-[88%] flex-col items-center transition-transform duration-500 ease-out " +
            (choosing ? "cursor-pointer hover:-translate-y-2" : "cursor-default")
          }
          style={{ transform: lifted ? "translateY(-95%) rotate(" + (index - 1) * 10 + "deg)" : "none" }}
          onClick={pickedACB}
          disabled={!choosing}
          aria-label={"Lift cloche " + (index + 1)}
        >
          <span className="h-3 w-5 rounded-t-full border-3 border-b-0 border-ink bg-paper" />
          <span className="h-full w-full rounded-t-full border-3 border-ink bg-paper shadow-[4px_4px_0_var(--color-ink)]">
            <span className="mx-auto mt-4 block h-2 w-1/2 rounded-full bg-white/80" />
          </span>
        </button>
        {mine && props.stage !== "choose" && <p className="caps absolute -bottom-6 text-[10px]">Yours</p>}
      </div>
    );
  }
  return <div className="flex gap-3 px-1 pb-6 pt-24">{props.plates.map(renderClocheCB)}</div>;
}
