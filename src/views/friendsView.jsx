// friendsView.jsx
// -----------------------------------------------------------------------------
// Your friend code, a form to add a friend by code, and your friends.
// Props:
//   friendCode, friends -> [{ uid, name }]
//   status   -> "" | "adding" | "added" | "error"
//   message  -> text about the last "add friend" attempt
//   codeCopied
//   onCopyCode(), onAddFriend(code), onRemoveFriend(uid)
// -----------------------------------------------------------------------------
export function FriendsView(props) {
  function copyClickedACB() {
    props.onCopyCode();
  }
  // We read the typed code from the form when it is submitted, so the text
  // field needs no state of its own in the model.
  function formSubmittedACB(event) {
    event.preventDefault(); // stop the browser from reloading the page
    const input = event.target.elements.friendCode;
    props.onAddFriend(input.value);
    input.value = "";
  }
  function renderFriendCB(friend) {
    function removeClickedACB() {
      props.onRemoveFriend(friend.uid);
    }
    return (
      <li key={friend.uid} className="flex items-center justify-between rounded-lg bg-cream px-3 py-2">
        {friend.name}
        <button className="text-ink/40 hover:text-tomato" onClick={removeClickedACB} title="Remove friend">
          ✕
        </button>
      </li>
    );
  }
  const messageColor =
    props.status === "error" ? "text-tomato-dark" : props.status === "added" ? "text-basil" : "text-ink/50";

  return (
    <section className="panel flex flex-col gap-3">
      <h2 className="font-display text-xl font-bold">Friends</h2>

      <div>
        <p className="caps">Your friend code</p>
        <button
          className="mt-1 w-full truncate rounded-lg bg-cream px-3 py-2 text-left font-mono text-xs hover:bg-crust"
          onClick={copyClickedACB}
          title="Copy"
        >
          {props.codeCopied ? "Copied ✓" : props.friendCode}
        </button>
      </div>

      <form className="flex gap-2" onSubmit={formSubmittedACB}>
        <input name="friendCode" className="field py-2 text-sm" placeholder="Paste a friend's code" />
        <button className="btn-main py-2" type="submit" disabled={props.status === "adding"}>
          Add
        </button>
      </form>
      {props.message && <p className={"text-sm " + messageColor}>{props.message}</p>}

      {props.friends.length === 0 ? (
        <p className="text-sm text-ink/50">No friends yet. Share your code!</p>
      ) : (
        <ul className="flex flex-col gap-2 text-sm">{props.friends.map(renderFriendCB)}</ul>
      )}
    </section>
  );
}
