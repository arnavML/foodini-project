// articleClueView.jsx
// -----------------------------------------------------------------------------
// What the flipped Wikipedia card says: the start of the dish's Wikipedia
// page, with the words of the answer replaced by dots. (There is no link to the
// page here, because its address is the answer. The result page has the link.)
// Props:
//   text -> "••• is a hearty stew from Hungary ..."
// -----------------------------------------------------------------------------
export function ArticleClueView(props) {
  return (
    <section className="border-3 border-ink bg-sky p-3 shadow-[3px_3px_0_var(--color-ink)] animate-pop" aria-live="polite">
      <h2 className="caps">📖 Wikipedia says</h2>
      <p className="mt-1 text-sm leading-snug">{props.text}</p>
      <p className="mt-2 text-[10px] text-ink/70">Text from Wikipedia, CC BY-SA 4.0. Words of the answer are hidden.</p>
    </section>
  );
}
