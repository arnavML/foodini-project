// freePlayView.jsx
// -----------------------------------------------------------------------------
// Free play setup: choose filters and deal a random dish.
// Props:
//   filters        -> { cuisine, diet }
//   cuisines, diets -> option lists ("" means Any)
//   hasGame        -> true if a free game is in progress
//   newDishesLeft  -> brand-new dishes this player may still fetch today
//   onFilterChange(name, value), onStart(), onResume()
// -----------------------------------------------------------------------------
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
    <div className="page max-w-lg">
      <section className="panel">
        <h1 className="title">Free play</h1>
        <p className="mt-1 text-ink/70">
          Practice with a random dish. It doesn't count for your streak or the leaderboard.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <label>
            <span className="caps">Cuisine</span>
            <select className="field mt-1 capitalize" value={props.filters.cuisine} onChange={cuisineChangedACB}>
              {props.cuisines.map(renderOptionCB)}
            </select>
          </label>
          <label>
            <span className="caps">Diet</span>
            <select className="field mt-1 capitalize" value={props.filters.diet} onChange={dietChangedACB}>
              {props.diets.map(renderOptionCB)}
            </select>
          </label>
        </div>

        <button className="btn-main mt-5 w-full py-3" onClick={startClickedACB}>
          Deal me a dish
        </button>
        {props.hasGame && (
          <button className="btn-plain mt-2 w-full" onClick={resumeClickedACB}>
            Resume current game
          </button>
        )}
        <p className="mt-4 text-xs text-ink/50">
          Dishes other players already found are always free. New ones left today: {props.newDishesLeft}.
        </p>
      </section>
    </div>
  );
}
