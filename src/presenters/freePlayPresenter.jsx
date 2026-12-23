// freePlayPresenter.jsx
// Main contributor: Arnav
// -----------------------------------------------------------------------------
// PRESENTER for the free play page. The game itself is played on the game page
// ("#/", gamePresenter.jsx), so both buttons set the mode and go there.
// -----------------------------------------------------------------------------
import { observer } from "mobx-react-lite";
import { FreePlayView } from "../views/freePlayView.jsx";

export const FreePlay = observer(function FreePlayRender(props) {
  const model = props.model;

  function startACB() {
    model.startFreeGame();
    window.location.hash = "#/";
  }
  function resumeACB() {
    model.setActiveMode("free");
    window.location.hash = "#/";
  }
  const canResume = Boolean(model.freeGame) && !model.freeGameOver && !model.freeDishPromiseState.error;
  return <FreePlayView canResume={canResume} dishCount={model.readyDishCount} onStart={startACB} onResume={resumeACB} />;
});
