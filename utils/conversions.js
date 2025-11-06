const RECIPE_CONVERSIONS = {
  grams: 1,
  tsp: 5,
  tbsp: 15,
  cup: 240,
  clove: 5,
  cube: 12,
  unit: 1,
};

const QUANTITY_CONVERSIONS = {
  g: 1,
  kg: 1000,
  oz: 28.3495,
  lb: 453.592,
  lbs: 453.592,
  "fl oz": 29.5735,
  ml: 1,
  l: 1000,
};

export const parseRecipeGrams = (quantity, unit) => {
  const conversion = RECIPE_CONVERSIONS[unit.toLowerCase()];
  return conversion ? parseFloat(quantity) * conversion : null;
};

export const parseProductGrams = (quantity, unit) => {
  const conversion = QUANTITY_CONVERSIONS[unit.toLowerCase()];
  return conversion ? parseFloat(quantity) * conversion : null;
};
