// navbarPresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for the top bar (shown on every page).
// useLocation() comes from react-router: it tells us which page is open so
// the view can highlight that link.
// -----------------------------------------------------------------------------
import { observer } from "mobx-react-lite";
import { useLocation } from "react-router-dom";
import { NavbarView } from "../views/navbarView.jsx";
import { logout } from "../services/firebasePersistence.js";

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
  // The daily and the free game share one page ("/"), but a free game belongs to the Free play tab.
  const isFreeGame = location.pathname === "/" && props.model.activeMode === "free";
  return (
    <NavbarView
      streak={props.model.streak}
      currentPath={isFreeGame ? "/free" : location.pathname}
      onDailyClick={dailyACB}
      onHelp={helpACB}
      onLogout={logoutACB}
    />
  );
});
