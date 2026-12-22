// countryService.js
// -----------------------------------------------------------------------------
// Our second API: COUNTRIES.DEV (free, no key, follows the well-known "REST
// Countries" format). It gives every country's name, flag, capital, languages,
// population and position. The game uses it for the Country card, the distance
// hints on wrong guesses, the country box on the result page and the flag
// collection. The flag pictures themselves come from flagcdn.com.
//
// The browser may call it directly (it allows requests from every website,
// CORS), so no proxy is needed. One request per visit gets all countries.
// -----------------------------------------------------------------------------
const API_URL = "https://countries.dev/countries";

// The API uses the long official names. These are the ones people say.
const EVERYDAY_NAMES = {
  GB: "United Kingdom",
  US: "United States",
  KR: "South Korea",
  IR: "Iran",
  LA: "Laos",
  RU: "Russia",
  VN: "Vietnam",
};

// Resolves to { HU: { code, name, flag, capital, population, languages, lat, lng }, ... }
export function getCountries() {
  const query = new URLSearchParams({ fields: "name,alpha2Code,flags,capital,population,languages,latlng" });
  function gotResponseACB(response) {
    if (response.status !== 200) throw new Error("The countries API answered with status " + response.status);
    return response.json();
  }
  function languageNameCB(language) {
    return language.name;
  }
  function toCountryCB(info) {
    return {
      code: info.alpha2Code,
      name: EVERYDAY_NAMES[info.alpha2Code] || info.name,
      flag: info.flags.svg,
      capital: info.capital || "",
      population: info.population || 0,
      languages: (info.languages || []).map(languageNameCB),
      lat: info.latlng[0],
      lng: info.latlng[1],
    };
  }
  function hasPlaceCB(info) {
    return Boolean(info.flags && info.latlng);
  }
  function toMapACB(list) {
    const countries = {};
    list.filter(hasPlaceCB).map(toCountryCB).forEach(function addCB(country) {
      countries[country.code] = country;
    });
    return countries;
  }
  return fetch(API_URL + "?" + query).then(gotResponseACB).then(toMapACB);
}
