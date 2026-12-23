// loginPresenter.jsx
// Main contributor: Jima Khadrou
// -----------------------------------------------------------------------------
// PRESENTER for the login screen. Presenters connect the model to a view:
//   - they READ the model and pass small props to the view
//   - they turn view events (button clicks) into model calls
//   - they render ONLY views (no HTML of their own)
// -----------------------------------------------------------------------------
import { observer } from "mobx-react-lite";
import { LoginView } from "../views/loginView.jsx";
import { START_BUDGET, WRONG_GUESS_PENALTY } from "../model/gameRulesModel.js";
import { formatMoney } from "../model/formatModel.js";

export const Login = observer(function LoginRender(props) {
  const model = props.model;

  function loginACB() {
    model.requestLogin(); // firebasePersistence.js notices this and opens Google's login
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
