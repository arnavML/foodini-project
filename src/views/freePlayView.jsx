// freePlayView.jsx
// -----------------------------------------------------------------------------
// Free play setup: choose filters and deal a random dish.
// Props:
//   filters        -> { cuisine, diet }
//   cuisines, diets -> option lists ("" means Any)
//   hasGame        -> a free game is still going on
//   dishCount      -> how many dishes fit the filters (null = not known yet)
//   onFilterChange(name, value), onStart(), onResume()
// -----------------------------------------------------------------------------
function dishCountText(count) {
  if (count === 0) return "No dishes fit these filters yet. Try other filters.";
  return count + (count === 1 ? " dish fits." : " dishes fit.") + " Our database grows every day.";
}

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
      {props.dishCount !== null && (
        <p className="text-xs text-ink/70">{dishCountText(props.dishCount)}</p>
      )}
    </div>
  );
}
