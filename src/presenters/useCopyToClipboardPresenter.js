// useCopyToClipboardPresenter.js
// Main contributor: Arnav
// -----------------------------------------------------------------------------
// One shared helper for "copy this text, then show Copied ✓".
// Used by the result page (share text) and the leaderboard page (friend
// code and invite link).
//
// It is a React "custom hook" (the name starts with "use"): it keeps a tiny
// piece of UI-only state (copied: true/false) inside the presenter that uses
// it. That state doesn't belong in the model: no other part of the app cares.
//
//   const [copied, copyText] = useCopyToClipboard();
//   copyText("hello");   // later: copied === true
// -----------------------------------------------------------------------------
import { useState } from "react";

export function useCopyToClipboard() {
  const [copied, setCopied] = useState(false);

  function copyTextACB(text) {
    function copiedACB() {
      setCopied(true);
    }
    navigator.clipboard.writeText(text).then(copiedACB).catch(console.error);
  }
  return [copied, copyTextACB];
}
