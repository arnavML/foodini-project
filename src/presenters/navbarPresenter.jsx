// navbarPresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for the top bar (shown on every page).
// useLocation() comes from react-router: it tells us which page is open so
// the view can highlight that link.
// -----------------------------------------------------------------------------
import { observer } from "mobx-react-lite";
import { useLocation } from "react-router-dom";
import { NavbarView } from "../views/navbarView.jsx";
import { logout } from "../services/firebaseModel.js";

export const Navbar = observer(function NavbarRender(props) {
  const location = useLocation();

  function dailyACB() {
    props.model.startDailyGame();
    window.location.hash = "#/";
  }
  function helpACB() {
    props.model.openHowToPlay();
  }
  function logoutACB() {
    logout();
  }
  return (
    <NavbarView
      user={props.model.user}
      streak={props.model.streak}
      currentPath={location.pathname}
      onDailyClick={dailyACB}
      onHelp={helpACB}
      onLogout={logoutACB}
    />
  );
});
