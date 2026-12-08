// freePlayView.jsx
// -----------------------------------------------------------------------------
// Free play setup: choose filters and deal a random dish.
// Props:
//   filters        -> { cuisine, diet }
//   cuisines, diets -> option lists ("" = Any)
//   hasGame        -> true if a free game is in progress
//   newDishesLeft  -> how many brand-new dishes this player may still fetch today
//   onFilterChange(name, value), onStart(), onResume()
// -----------------------------------------------------------------------------
const SELECT =
  "mt-1 w-full rounded-xl border-2 border-crust bg-white px-3 py-2 capitalize outline-none focus:border-tomato";

export function FreePlayView(props) {
  function cuisineChangedACB(event) {
    props.onFilterChange("cuisine", event.target.value);
  }
  function dietChangedACB(event) {
    props.onFilterChange("diet", event.target.value);
  }
  function startClickedACB() {
    props.onStart();
  }
  function resumeClickedACB() {
    props.onResume();
  }
  function renderOptionCB(option) {
    return (
      <option key={option} value={option}>
        {option === "" ? "Any" : option}
      </option>
    );
  }
  return (
    <div className="mx-auto max-w-xl px-4 py-8">
      <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-crust">
        <h1 className="font-display text-3xl font-bold">🎲 Free play</h1>
        <p className="mt-2 text-ink/80">
          Practice as much as you like with a random dish. It doesn't affect your streak or the leaderboard.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold">
            Cuisine
            <select className={SELECT} value={props.filters.cuisine} onChange={cuisineChangedACB}>
              {props.cuisines.map(renderOptionCB)}
            </select>
          </label>
          <label className="text-sm font-semibold">
            Diet
            <select className={SELECT} value={props.filters.diet} onChange={dietChangedACB}>
              {props.diets.map(renderOptionCB)}
            </select>
          </label>
        </div>

        <p className="mt-4 rounded-xl bg-cream p-3 text-sm text-ink/80">
          Dishes other players already found are always free. You can also unlock <b>{props.newDishesLeft}</b> brand-new
          dish{props.newDishesLeft === 1 ? "" : "es"} today.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            className="rounded-xl bg-tomato px-5 py-3 font-semibold text-white hover:bg-tomato-dark"
            onClick={startClickedACB}
          >
            Deal me a dish
          </button>
          {props.hasGame && (
            <button
              className="rounded-xl px-5 py-3 font-semibold ring-1 ring-crust hover:bg-crust"
              onClick={resumeClickedACB}
            >
              Resume current game
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
