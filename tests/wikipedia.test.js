// tests/wikipedia.test.js
// -----------------------------------------------------------------------------
// The Wikipedia clue: choosing the page, hiding the answer, and the API call
// (with a fake Wikipedia, so no internet is needed).
// -----------------------------------------------------------------------------
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { articleTitlesFor, articleClue, firstSentences, hideWords, looksLikeFood } from "../src/model/wikiLogicModel.js";
import { DISH_ARTICLES } from "../src/model/dishArticlesModel.js";
import { DISH_ANSWERS } from "../src/model/dishAnswersModel.js";
import { getArticle } from "../src/services/wikipediaService.js";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

// A fake Wikipedia that knows these pages: { "Goulash": { extract: ... } }
function fakeWikipedia(pages) {
  const asked = [];
  globalThis.fetch = async function fakeFetch(url) {
    const query = new URL(url).searchParams;
    asked.push(query);
    const title = query.get("titles");
    const page = pages[title] ? { title, ...pages[title] } : { title, missing: true };
    return { status: 200, json: async () => ({ query: { pages: [page] } }) };
  };
  return asked;
}
const goulash = {
  extract: "Goulash (Hungarian: gulyás) is a soup or stew of meat and vegetables. It is from Hungary.",
  description: "Hungarian stew",
  fullurl: "https://en.wikipedia.org/wiki/Goulash",
  thumbnail: { source: "goulash.jpg" },
};

test("the page for a dish: from the checked list, else its own name, then the kind of dish", () => {
  assert.equal(articleTitlesFor({ id: 0, title: "Turkey Goulash" })[0], "Goulash");
  assert.equal(articleTitlesFor({ id: 0, title: "Bibimbap" })[0], "Bibimbap");
  assert.deepEqual(articleTitlesFor({ id: 0, title: "Grandpa Tikka Masala" }).slice(1), ["tikka masala"]);
});

test("the checked list only holds real answers, each one once", () => {
  const answers = Object.values(DISH_ANSWERS);
  const listed = Object.values(DISH_ARTICLES).flat();
  listed.forEach((answer) => assert.ok(answers.includes(answer), answer + " is not an answer"));
  assert.equal(new Set(listed).size, listed.length);
});

test("the clue hides the answer in every form", () => {
  assert.equal(hideWords("Crêpes and a crêpe", ["Crepes"]), "••• and a •••");
  assert.equal(hideWords("Grilling is how grilled food is made", ["Grilled Salmon"]), "••• is how ••• food is made");
  assert.equal(hideWords("A cheeseburger is a hamburger", ["Burger"]), "A ••• is a •••");
  assert.equal(hideWords("Chicken tikka masala is Indian", ["Chicken Tikka Masala"]), "••• is Indian");
});

test("the first sentences: no brackets, not too long", () => {
  const text = "Pad (Thai: (ผัด) x) is good. " + "This is a long sentence about noodles and more noodles. ".repeat(10);
  const short = firstSentences(text);
  assert.ok(short.startsWith("Pad is good. This is"));
  assert.ok(short.length <= 300);
  assert.ok(short.endsWith("."));
});

test("other spellings and pronunciation are left out", () => {
  assert.equal(firstSentences("Bibimbap, sometimes romanised as bi bim bap or bi bim bop, is a rice dish."), "Bibimbap is a rice dish.");
  assert.equal(firstSentences("Rogan josh (x); English: /ˌroʊɡən ˈdʒɒʃ/), also spelled roghan ghosht, is a meat dish."), "Rogan josh is a meat dish.");
});

test("getArticle asks Wikipedia the CORS way and gives a small object", async () => {
  const asked = fakeWikipedia({ Goulash: goulash });
  const article = await getArticle(["Goulash"]);
  assert.equal(asked[0].get("origin"), "*");
  assert.equal(article.url, "https://en.wikipedia.org/wiki/Goulash");
  assert.equal(article.image, "goulash.jpg");
  assert.equal(articleClue({ id: 0, title: "Turkey Goulash" }, article), "••• is a soup or stew of meat and vegetables. It is from Hungary.");
});

test("a missing page, or one that isn't about food, falls back to the next title", async () => {
  const film = { extract: "Is a 2001 comedy.", description: "2001 American film", fullurl: "x" };
  fakeWikipedia({ "Turkey Goulash": film, goulash });
  assert.equal((await getArticle(["Turkey Goulash", "goulash"])).title, "goulash");
  await assert.rejects(getArticle(["Nothing", "Turkey Goulash"]), /no page/);
  assert.equal(looksLikeFood({ text: film.extract, description: film.description }), false);
});
