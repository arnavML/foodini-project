// friendsView.jsx
// -----------------------------------------------------------------------------
// Your friend code, a form to add a friend by code, and your friends list.
// Props:
//   friendCode, friends -> [{ uid, name, photoURL }]
//   status   -> "" | "adding" | "added" | "error"
//   message  -> text about the last "add friend" attempt
//   codeCopied
//   onCopyCode(), onAddFriend(code), onRemoveFriend(uid)
// -----------------------------------------------------------------------------
export function FriendsView(props) {
  function copyClickedACB() {
    props.onCopyCode();
  }
  // We read the typed code straight from the form when it is submitted, so
  // the text field doesn't need its own state in the model.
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
      <li key={friend.uid} className="flex items-center gap-2 rounded-xl bg-cream px-3 py-2">
        {friend.photoURL && (
          <img className="h-7 w-7 rounded-full" src={friend.photoURL} alt="" referrerPolicy="no-referrer" />
        )}
        <span className="flex-1">{friend.name}</span>
        <button className="text-ink/50 hover:text-tomato" onClick={removeClickedACB} title="Remove friend">
          ✕
        </button>
      </li>
    );
  }
  const messageColor =
    props.status === "error" ? "text-tomato-dark" : props.status === "added" ? "text-basil" : "text-ink/60";

  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-crust">
      <h2 className="font-display text-xl font-bold">👥 Friends</h2>
      <p className="mt-3 text-sm text-ink/70">Your friend code</p>
      <div className="mt-1 flex gap-2">
        <code className="min-w-0 flex-1 truncate rounded-lg bg-cream px-3 py-2 text-xs">{props.friendCode}</code>
        <button
          className="rounded-lg px-3 py-1 text-sm font-semibold ring-1 ring-crust hover:bg-crust"
          onClick={copyClickedACB}
        >
          {props.codeCopied ? "Copied!" : "Copy"}
        </button>
      </div>

      <form className="mt-4 flex gap-2" onSubmit={formSubmittedACB}>
        <input
          name="friendCode"
          className="min-w-0 flex-1 rounded-lg border-2 border-crust px-3 py-2 text-sm outline-none focus:border-tomato"
          placeholder="Paste a friend's code"
        />
        <button
          className="rounded-lg bg-tomato px-3 py-2 text-sm font-semibold text-white hover:bg-tomato-dark disabled:opacity-50"
          type="submit"
          disabled={props.status === "adding"}
        >
          Add
        </button>
      </form>
      {props.message && <p className={"mt-2 text-sm " + messageColor}>{props.message}</p>}

      {props.friends.length === 0 ? (
        <p className="mt-4 text-sm text-ink/60">No friends yet. Share your code!</p>
      ) : (
        <ul className="mt-4 space-y-2">{props.friends.map(renderFriendCB)}</ul>
      )}
    </section>
  );
}
