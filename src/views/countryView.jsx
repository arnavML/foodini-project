// countryView.jsx
// -----------------------------------------------------------------------------
// The country box on the result page: flag and facts of the dish's home
// country, and whether you got its flag for your collection.
// Props:
//   country        -> { name, flag }
//   facts          -> [{ label, value }] capital, people, languages
//   collectionText -> "Flag collected · 7 of 36", or what to do to get it
//   collected      -> true when the flag is yours
//   onShowFlags()  -> open the collection
// -----------------------------------------------------------------------------
export function CountryView(props) {
  function showFlagsClickedACB() {
    props.onShowFlags();
  }
  function renderFactCB(fact) {
    return (
      <li key={fact.label} className="flex justify-between gap-3 border-b-2 border-ink/20 py-1 last:border-b-0">
        <span className="text-ink/60">{fact.label}</span>
        <b className="text-right">{fact.value}</b>
      </li>
    );
  }
  return (
    <section className="panel">
      <p className="caps">Its home country</p>
      <div className="mt-2 flex items-center gap-4">
        <img className="w-24 shrink-0 border-3 border-ink" src={props.country.flag} alt={"Flag of " + props.country.name} />
        <h2 className="text-xl font-black uppercase leading-tight">{props.country.name}</h2>
      </div>
      <ul className="mt-3 text-sm">{props.facts.map(renderFactCB)}</ul>
      <button
        className={"mt-3 w-full border-3 border-ink px-3 py-2 text-left text-xs font-bold uppercase " + (props.collected ? "bg-mustard" : "bg-paper")}
        onClick={showFlagsClickedACB}
      >
        {props.collectionText} →
      </button>
    </section>
  );
}
