// tests/countries.test.js
// -----------------------------------------------------------------------------
// Countries: which country a dish or guess belongs to, the distance hints, the
// flag collection, and the API call (with a fake API, so no internet is needed).
// -----------------------------------------------------------------------------
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { countryCodeOf, guessCountryCode, distanceKm, directionArrow, guessHint, makeFlagCollection } from "../src/model/countryLogicModel.js";
import { DISH_COUNTRIES } from "../src/model/dishCountriesModel.js";
import { DISH_ANSWERS } from "../src/model/dishAnswersModel.js";
import { getCountries } from "../src/services/countryService.js";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});
const SE = { code: "SE", name: "Sweden", flag: "se.svg", lat: 62, lng: 15 };
const IT = { code: "IT", name: "Italy", flag: "it.svg", lat: 42.8, lng: 12.8 };
const HU = { code: "HU", name: "Hungary", flag: "hu.svg", lat: 47, lng: 20 };
const JP = { code: "JP", name: "Japan", flag: "jp.svg", lat: 36, lng: 138 };
const US = { code: "US", name: "United States", flag: "us.svg", lat: 38, lng: -97 };
const countries = { SE, IT, HU, JP, US };

test("the country list only holds real answers, each one once", () => {
  const answers = Object.values(DISH_ANSWERS);
  const listed = Object.values(DISH_COUNTRIES).flat();
  listed.forEach((answer) => assert.ok(answers.includes(answer), answer + " is not an answer"));
  assert.equal(new Set(listed).size, listed.length);
});

test("a dish's country: our list first, then Spoonacular's kitchen, else none", () => {
  assert.equal(countryCodeOf({ id: 0, title: "Goulash", cuisines: ["American"] }), "HU");
  assert.equal(countryCodeOf({ id: 0, title: "Potato Soup", cuisines: ["European", "Irish"] }), "IE");
  assert.equal(countryCodeOf({ id: 0, title: "Potato Soup", cuisines: ["Asian"] }), null);
});

test("a guess's country: by id, by name, or by the kind of dish", () => {
  const names = [{ id: 5, title: "Potato Soup", cuisines: ["Irish"] }];
  assert.equal(guessCountryCode({ text: "Potato Soup", recipeId: 5 }, names), "IE");
  assert.equal(guessCountryCode({ text: "potato soup", recipeId: null }, names), "IE");
  assert.equal(guessCountryCode({ text: "goulash", recipeId: null }, names), "HU");
  assert.equal(guessCountryCode({ text: "grandma beef lasagna", recipeId: null }, names), "IT");
  assert.equal(guessCountryCode({ text: "tacos", recipeId: null }, names), "MX");
  assert.equal(guessCountryCode({ text: "spagetti", recipeId: null }, names), "IT");
  assert.equal(guessCountryCode({ text: "xyz", recipeId: null }, names), null);
});

test("distance and direction", () => {
  assert.ok(Math.abs(distanceKm(IT, HU) - 740) < 30);
  assert.equal(distanceKm(IT, IT), 0);
  assert.equal(directionArrow(IT, SE), "↑");
  assert.equal(directionArrow(HU, IT), "↙");
  assert.equal(directionArrow(US, JP), "←", "the short way, over the Pacific");
});

test("what a wrong guess teaches", () => {
  assert.match(guessHint("IT", "HU", countries).text, /^7\d\d km ↗$/);
  assert.equal(guessHint("HU", "HU", countries).same, true);
  assert.equal(guessHint(null, "HU", countries).text, "No country for this guess");
  assert.equal(guessHint("IT", null, countries).text, "Dish has no home country");
  assert.equal(guessHint("IT", "HU", null), null, "nothing while the countries load");
});

test("the flag collection counts solved dishes, also from before countries were saved", () => {
  const history = [
    { dishId: 0, title: "Goulash", won: true },
    { dishId: 0, title: "Anything", won: true, country: "HU" },
    { dishId: 0, title: "Pizza", won: false },
  ];
  const flags = makeFlagCollection(history, countries);
  assert.deepEqual([flags[0].code, flags[0].count], ["HU", 2]);
  assert.equal(flags.find((f) => f.code === "IT").count, 0);
});

test("getCountries makes a small map with everyday names", async () => {
  let asked = "";
  const info = (alpha2Code, name) => ({ alpha2Code, name, flags: { svg: alpha2Code + ".svg" }, capital: "X", population: 1, languages: [{ name: "Y" }], latlng: [1, 2] });
  globalThis.fetch = async (url) => {
    asked = url;
    return { status: 200, json: async () => [info("GB", "United Kingdom of Great Britain and Northern Ireland"), info("HU", "Hungary"), { alpha2Code: "ZZ" }] };
  };
  const result = await getCountries();
  assert.match(asked, /^https:\/\/countries\.dev\/countries\?fields=/);
  assert.deepEqual(Object.keys(result), ["GB", "HU"]);
  assert.equal(result.GB.name, "United Kingdom");
  assert.deepEqual([result.HU.lat, result.HU.lng, result.HU.languages[0]], [1, 2, "Y"]);
  globalThis.fetch = async () => ({ status: 500 });
  await assert.rejects(getCountries(), /500/);
});
