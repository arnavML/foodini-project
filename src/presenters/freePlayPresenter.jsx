// freePlayPresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for the free play setup page.
// -----------------------------------------------------------------------------
import { observer } from "mobx-react-lite";
import { FreePlayView } from "../views/freePlayView.jsx";
import { CUISINE_OPTIONS, DIET_OPTIONS } from "../model/gameRules.js";

export const FreePlay = observer(function FreePlayRender(props) {
  const model = props.model;

  function filterChangeACB(name, value) {
    model.setFreePlayFilter(name, value);
  }
  function startACB() {
    model.startFreeGame();
    window.location.hash = "#/";
  }
  function resumeACB() {
    model.setActiveMode("free");
    window.location.hash = "#/";
  }
  return (
    <FreePlayView
      filters={model.freePlayFilters}
      cuisines={CUISINE_OPTIONS}
      diets={DIET_OPTIONS}
      hasGame={Boolean(model.freeGame)}
      newDishesLeft={model.freePlayNewDishesLeft}
      onFilterChange={filterChangeACB}
      onStart={startACB}
      onResume={resumeACB}
    />
  );
});
