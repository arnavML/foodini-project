// loadingPresenter.jsx
// Main contributor: Jima Khadrou
// -----------------------------------------------------------------------------
// PRESENTER for everything the player waits for: the dish, the drink, the
// leaderboard. It turns ONE promise state into the texts of SuspenseView, and
// tells the model when the player taps "Try again".
// Props: model, promiseState, loadingText
// -----------------------------------------------------------------------------
import { observer } from "mobx-react-lite";
import { SuspenseView } from "../views/suspenseView.jsx";
import { loadErrorText } from "../model/loadErrorModel.js";

export const Loading = observer(function LoadingRender(props) {
  function retryACB() {
    props.model.retryLoading();
  }
  return (
    <SuspenseView
      promise={props.promiseState.promise}
      loadingText={props.loadingText}
      errorText={loadErrorText(props.promiseState.error)}
      actionText="Try again"
      onAction={retryACB}
    />
  );
});
