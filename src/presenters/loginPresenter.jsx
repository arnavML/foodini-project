// loginPresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for the login screen. Presenters connect the model to a view:
//   - they READ the model and pass small props to the view
//   - they turn view events (button clicks) into model/service calls
//   - they render ONLY views (no HTML of their own)
// -----------------------------------------------------------------------------
import { observer } from "mobx-react-lite";
import { LoginView } from "../views/loginView.jsx";
import { loginWithGoogle } from "../services/firebasePersistence.js";
import { START_BUDGET, WRONG_GUESS_PENALTY } from "../model/gameRulesModel.js";
import { formatMoney } from "../model/gameLogicModel.js";

export const Login = observer(function LoginRender(props) {
  const model = props.model;

  function loginACB() {
    function loginFailedACB(error) {
      // Closing the popup yourself is not worth an error message.
      if (error.code === "auth/popup-closed-by-user" || error.code === "auth/cancelled-popup-request") return;
      model.setLoginError("Login failed: " + (error.code || error.message));
    }
    model.setLoginError("");
    loginWithGoogle().catch(loginFailedACB);
    // When login succeeds, firebasePersistence.js notices (onAuthStateChanged)
    // and updates the model. Nothing else to do here.
  }
  return (
    <LoginView
      budget={formatMoney(START_BUDGET)}
      penalty={formatMoney(WRONG_GUESS_PENALTY)}
      error={model.loginError}
      onLogin={loginACB}
    />
  );
});
