// drinkResultView.jsx
// Main contributor: Radoa Ahmed
// -----------------------------------------------------------------------------
// The end of the drink challenge, shown on top of its board: which drink it
// was, and whether its pizza spin is unlocked. No score: it doesn't count.
// Props:
//   solved       -> true if the spin is unlocked
//   canSpin      -> there is a spin to use right now (a full streak gives one even if the drink is lost)
//   drink        -> { title, image, instructions }
//   onContinue() -> spin the pizza, or back to the dish
// -----------------------------------------------------------------------------
export function DrinkResultView(props) {
  function continueClickedACB() {
    props.onContinue();
  }
  return (
    <section className={"border-3 border-ink p-4 text-white shadow-[5px_5px_0_var(--color-ink)] " + (props.solved ? "bg-hit" : "bg-miss")} role="status">
      <div className="flex items-center gap-4">
        {props.drink.image && <img className="h-24 w-24 shrink-0 border-3 border-ink object-cover" src={props.drink.image} alt="" />}
        <div className="min-w-0">
          <p className="caps">{props.solved ? "Spin unlocked" : "Drink spin lost"}</p>
          <h1 className="text-2xl font-black uppercase leading-tight">{props.drink.title}</h1>
        </div>
      </div>
      {props.drink.instructions && <p className="mt-3 line-clamp-3 text-sm">{props.drink.instructions}</p>}
      <button className="btn-plain mt-4 w-full text-ink" onClick={continueClickedACB}>
        {props.canSpin ? "Spin the pizza →" : "Back to the dish"}
      </button>
    </section>
  );
}
