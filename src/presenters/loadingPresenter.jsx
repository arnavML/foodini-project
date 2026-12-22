// loadingPresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for everything the player waits for: the dish, the drink, the
// leaderboard. It turns ONE promise state into the texts of SuspenseView, and
// tells the model when the player taps "Try again".
// Props: model, promiseState, loadingText
// -----------------------------------------------------------------------------
import { observer } from "mobx-react-lite";
import { SuspenseView } from "../views/suspenseView.jsx";
import { loadErrorTexts } from "../model/loadErrorModel.js";

export const Loading = observer(function LoadingRender(props) {
  const error = loadErrorTexts(props.promiseState.error);

  function retryACB() {
    props.model.retryLoading();
  }
  function changeFiltersACB() {
    window.location.hash = "#/free";
  }
  return (
    <SuspenseView
      promise={props.promiseState.promise}
      loadingText={props.loadingText}
      errorText={error.text}
      actionText={error.canRetry ? "Try again" : "Change filters"} // (only free play has an error that a retry can't fix)
      onAction={error.canRetry ? retryACB : changeFiltersACB}
    />
  );
});
