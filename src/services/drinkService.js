// drinkService.js
// Main contributor: Jima Khadrou
// -----------------------------------------------------------------------------
// Our second web API: TheCocktailDB (https://www.thecocktaildb.com/api.php).
// It gives the ingredients, glass and photo of the drink challenge's drink.
// "1" in the address is its free public key, and it allows calls from any
// site, so the browser can call it directly. We only ask when the drink game is
// opened, so it is about one request per player and day.
// -----------------------------------------------------------------------------
import { playerError } from "../model/loadErrorModel.js";

const API_URL = "https://www.thecocktaildb.com/api/json/v1/1/";
const INGREDIENT_IMAGE_URL = "https://www.thecocktaildb.com/images/ingredients/";
const MAX_INGREDIENTS = 15; // the API has strIngredient1 ... strIngredient15

// The API's answer -> the small object the game needs. (Exported for the tests.)
export function toDrink(data, entry) {
  const ingredients = [];
  for (let i = 1; i <= MAX_INGREDIENTS; i++) {
    const name = (data["strIngredient" + i] || "").trim();
    function sameNameCB(ingredient) {
      return ingredient.name.toLowerCase() === name.toLowerCase();
    }
    if (name && !ingredients.some(sameNameCB)) {
      ingredients.push({ name, image: INGREDIENT_IMAGE_URL + encodeURIComponent(name) + "-small.png" });
    }
  }
  return {
    id: entry.id,
    title: entry.name,
    image: data.strDrinkThumb ? data.strDrinkThumb + "/medium" : null,
    glass: data.strGlass || "Any glass",
    alcoholic: data.strAlcoholic !== "Non alcoholic",
    instructions: data.strInstructions || "",
    ingredients,
  };
}

// entry = { id, name } from drinkListModel.js
export function getDrink(entry) {
  const query = new URLSearchParams({ i: entry.id });
  function gotResponseACB(response) {
    if (response.status !== 200) throw playerError("The drinks service isn't answering (" + response.status + "). Wait a minute, then try again.");
    return response.json();
  }
  function noAnswerACB() {
    throw playerError("The drinks service can't be reached. Check your internet connection, then try again.");
  }
  function gotDataACB(data) {
    if (!data.drinks || !data.drinks.length) throw playerError("Today's drink could not be found.");
    return toDrink(data.drinks[0], entry);
  }
  return fetch(API_URL + "lookup.php?" + query).catch(noAnswerACB).then(gotResponseACB).then(gotDataACB);
}
