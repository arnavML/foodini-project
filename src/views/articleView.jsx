// articleView.jsx
// -----------------------------------------------------------------------------
// "About" box on the result page: what the dish is, from Wikipedia. The photo,
// the text and the link all come from the Wikipedia API.
// Props:
//   article -> { title, text, image, url }
// -----------------------------------------------------------------------------
export function ArticleView(props) {
  return (
    <section className="panel">
      <p className="caps">From Wikipedia</p>
      <h2 className="mt-1 text-lg font-black uppercase leading-tight">{props.article.title}</h2>
      <div className="mt-2 flex items-start gap-3">
        {props.article.image && <img className="h-24 w-24 shrink-0 border-3 border-ink object-cover" src={props.article.image} alt="" />}
        <p className="line-clamp-6 text-sm">{props.article.text}</p>
      </div>
      <a className="caps mt-3 inline-block underline" href={props.article.url} target="_blank" rel="noreferrer">
        Read the article ↗
      </a>
      <p className="mt-1 text-[10px] text-ink/70">Text: Wikipedia, CC BY-SA 4.0</p>
    </section>
  );
}
