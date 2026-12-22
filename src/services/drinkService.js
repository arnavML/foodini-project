// drinkService.js
// -----------------------------------------------------------------------------
// Our second web API: TheCocktailDB (https://www.thecocktaildb.com/api.php).
// It gives the ingredients, glass and photo of the drink challenge's drink.
// "1" in the address is its free public key, and it allows calls from any
// site, so the browser can call it directly. One request per player and day.
// -----------------------------------------------------------------------------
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
    if (response.status !== 200) throw new Error("The drinks API answered " + response.status + ". Tap Daily to go back, then try again in a minute.");
    return response.json();
  }
  function noAnswerACB() {
    throw new Error("The drinks API can't be reached. Tap Daily to go back, then try again.");
  }
  function gotDataACB(data) {
    if (!data.drinks || !data.drinks.length) throw new Error("Today's drink could not be found.");
    return toDrink(data.drinks[0], entry);
  }
  return fetch(API_URL + "lookup.php?" + query).catch(noAnswerACB).then(gotResponseACB).then(gotDataACB);
}
