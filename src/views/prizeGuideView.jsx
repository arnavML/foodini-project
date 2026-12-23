// prizeGuideView.jsx
// Main contributor: Radoa Ahmed
// -----------------------------------------------------------------------------
// "What can I win?": every daily-bonus prize as a small tile, opened with the
// ? button in the bonus pop-up. Grouped into the prizes that help you, the
// ones that hurt and the blank, each tile with its label as it appears on the
// pizza (the jackpot in mustard, like its slice) and what it does.
// Props:
//   intro  -> one line on top ("Every spin, scratch card and cookie...")
//   groups -> [{ id, title, mood, prizes: [{ id, labels: [{ text, jackpot }], text }] }]
//             (one tile can have several labels: all money prizes share one)
//   onBack()
// -----------------------------------------------------------------------------
// The colours of a group, by mood: the bar on its tiles, and its heading.
const BAR = { help: "bg-hit", hurt: "bg-miss", blank: "bg-ink/25" };
const HEADING = { help: "text-hit", hurt: "text-miss", blank: "text-ink/65" };

export function PrizeGuideView(props) {
  function backClickedACB() {
    props.onBack();
  }
  function renderLabelCB(label) {
    return (
      <span
        key={label.text}
        className={"border-2 border-ink px-1.5 py-0.5 text-sm font-black leading-none tracking-wide " + (label.jackpot ? "bg-mustard" : "bg-paper")}
      >
        {label.text}
      </span>
    );
  }
  function renderPrizeCB(prize) {
    return (
      <li key={prize.id} className="flex flex-col border-3 border-ink bg-white shadow-[2px_2px_0_var(--color-ink)]">
        <span className={"h-1.5 " + BAR[prize.mood]} />
        <div className="flex flex-1 flex-col gap-1 p-2">
          <span className="flex flex-wrap gap-1">{prize.labels.map(renderLabelCB)}</span>
          {prize.text && <span className="text-[11px] leading-snug text-ink/70">{prize.text}</span>}
        </div>
      </li>
    );
  }
  function renderGroupCB(group) {
    return (
      <section key={group.id} className="flex flex-col gap-2">
        <h3 className={"caps flex items-center gap-2 " + HEADING[group.mood]}>
          <span className={"h-3 w-3 border-2 border-ink " + BAR[group.mood]} />
          {group.title}
        </h3>
        <ul className="grid grid-cols-2 gap-2">{group.prizes.map(renderPrizeCB)}</ul>
      </section>
    );
  }
  return (
    <div className="flex flex-col gap-4 animate-pop">
      <p className="text-xs leading-snug text-ink/70">{props.intro}</p>
      {props.groups.map(renderGroupCB)}
      <button className="btn-plain w-full" onClick={backClickedACB}>
        ← Back
      </button>
    </div>
  );
}
