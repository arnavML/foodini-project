// freePlayView.jsx
// -----------------------------------------------------------------------------
// Free play setup: choose filters and deal a random dish.
// Props:
//   filters        -> { cuisine, diet }
//   cuisines, diets -> option lists ("" means Any)
//   hasGame        -> true if a free game is in progress
//   dishCount      -> how many dishes in our database are ready to play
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
    <div className="page flex flex-col gap-4">
      <h1 className="title">Free play</h1>
      <p className="text-sm">Random dish. Practice only: no streak, no leaderboard.</p>

      <label>
        <span className="caps">Cuisine</span>
        <select className="field mt-1" value={props.filters.cuisine} onChange={cuisineChangedACB}>
          {props.cuisines.map(renderOptionCB)}
        </select>
      </label>
      <label>
        <span className="caps">Diet</span>
        <select className="field mt-1" value={props.filters.diet} onChange={dietChangedACB}>
          {props.diets.map(renderOptionCB)}
        </select>
      </label>

      <button className="btn-main py-3" onClick={startClickedACB}>
        Deal a dish
      </button>
      {props.hasGame && (
        <button className="btn-plain" onClick={resumeClickedACB}>
          Resume current game
        </button>
      )}
      <p className="text-xs text-ink/60">
        {props.dishCount} dishes in our database so far. It grows every day.
      </p>
    </div>
  );
}
