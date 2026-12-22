// wikipediaService.js
// -----------------------------------------------------------------------------
// Our second API: WIKIPEDIA (the MediaWiki Action API, free, no key).
// It gives the text and picture about a dish. The game uses it for the
// Wikipedia clue card and for the "About" box on the result page.
//
// The browser may call it directly: with origin=* in the query string,
// Wikipedia allows requests from every website (CORS), so no proxy is needed.
// Docs: https://www.mediawiki.org/wiki/API:Query
// -----------------------------------------------------------------------------
import { looksLikeFood } from "../model/wikiLogicModel.js";

const API_URL = "https://en.wikipedia.org/w/api.php";

// One page: { title, lookedUp, description, text, image, url }, or null when it
// doesn't exist or isn't about food.
function fetchArticle(title) {
  const query = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    origin: "*",
    redirects: "1", // "Crepes" also finds "Crêpe"
    prop: "extracts|pageimages|description|info",
    exintro: "1", // only the text above the first heading
    explaintext: "1", // text, not HTML
    piprop: "thumbnail",
    pithumbsize: "640",
    inprop: "url",
    titles: title,
  });
  function gotResponseACB(response) {
    if (response.status !== 200) throw new Error("Wikipedia answered with status " + response.status);
    return response.json();
  }
  function toArticleACB(data) {
    const page = data.query && data.query.pages && data.query.pages[0];
    if (!page || page.missing || page.invalid || !page.extract) return null;
    const article = {
      title: page.title,
      lookedUp: [title],
      description: page.description || "",
      text: page.extract,
      image: page.thumbnail ? page.thumbnail.source : null,
      url: page.fullurl,
    };
    return looksLikeFood(article) ? article : null;
  }
  return fetch(API_URL + "?" + query).then(gotResponseACB).then(toArticleACB);
}

// Tries the titles in order until one page is good. Rejects when none is.
export function getArticle(titles) {
  function tryFrom(index) {
    if (index >= titles.length) return Promise.reject(new Error("Wikipedia has no page about this dish."));
    function nextIfMissingACB(article) {
      return article || tryFrom(index + 1);
    }
    return fetchArticle(titles[index]).then(nextIfMissingACB);
  }
  return tryFrom(0);
}
