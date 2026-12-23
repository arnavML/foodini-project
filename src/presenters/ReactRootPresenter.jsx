// ReactRootPresenter.jsx
// Main contributors: Arnav, Radoa Ahmed and Jima Khadrou
// -----------------------------------------------------------------------------
// The TOP of the component tree. Decides what the whole app shows:
//   1. Firebase hasn't answered "who is logged in?" yet -> loading
//   2. Nobody logged in                                 -> Login screen
//   3. Logged in, saved data still loading              -> loading
//   4. Ready                                            -> the pages (router)
//                                                          + "How to play" pop-up
//                                                          + developer menu (if on)
//
// We use a HASH router (URLs like  .../#/stats ). The part after # never
// reaches the server, so any static host (Cloudflare Pages) can serve it.
// -----------------------------------------------------------------------------
import { useState } from "react";
import { observer } from "mobx-react-lite";
import { createHashRouter, RouterProvider, Outlet } from "react-router-dom";
import { SuspenseView } from "../views/suspenseView.jsx";
import { Login } from "./loginPresenter.jsx";
import { Navbar } from "./navbarPresenter.jsx";
import { Game } from "./gamePresenter.jsx";
import { Result } from "./resultPresenter.jsx";
import { FreePlay } from "./freePlayPresenter.jsx";
import { Stats } from "./statsPresenter.jsx";
import { Leaderboard } from "./leaderboardPresenter.jsx";
import { HowToPlay } from "./howToPlayPresenter.jsx";
import { DevMenu } from "./devMenuPresenter.jsx";
import "../css/index.css";

// Every page = navbar on top + the page below (<Outlet/> = "the page goes here").
function makeRouter(model) {
  function Layout() {
    return (
      <>
        <Navbar model={model} />
        <Outlet />
        <HowToPlay model={model} />
        <DevMenu model={model} />
      </>
    );
  }
  return createHashRouter([
    {
      path: "/",
      element: <Layout />,
      children: [
        { index: true, element: <Game model={model} /> },
        { path: "result", element: <Result model={model} /> },
        { path: "free", element: <FreePlay model={model} /> },
        { path: "stats", element: <Stats model={model} /> },
        { path: "leaderboard", element: <Leaderboard model={model} /> },
      ],
    },
  ]);
}

export const ReactRoot = observer(function ReactRootRender(props) {
  // useState(function) creates the router ONCE (not on every re-render,
  // which would send the user back to the first page).
  const [router] = useState(function createRouterCB() {
    return makeRouter(props.model);
  });

  // "promise" just has to be truthy here so SuspenseView shows the loading animation.
  if (!props.model.authChecked) return <SuspenseView promise={true} loadingText="Opening Foodini…" />;
  if (!props.model.user) return <Login model={props.model} />;
  if (!props.model.ready) return <SuspenseView promise={true} loadingText="Getting your saved games…" />;

  return <RouterProvider router={router} />;
});
