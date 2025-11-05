import axios from "axios";
import { load } from "cheerio";
import { parseRecipeGrams, parseProductGrams } from "../utils/conversions.js";

export const scrapeWalmart = async ({
  q, sort, facet, min_price, max_price, recipe_quantity, recipe_unit
}) => {
  // Build URL
  let url = `https://www.walmart.com/search?q=${encodeURIComponent(q)}`;
  if (sort) url += `&sort=${encodeURIComponent(sort)}`;
  if (facet) url += `&facet=${encodeURIComponent(facet)}`;
  if (min_price) url += `&min_price=${min_price}`;
  if (max_price) url += `&max_price=${max_price}`;

  // Recipe grams
  let recipe_grams = null;
  if (recipe_quantity && recipe_unit) {
    recipe_grams = parseRecipeGrams(recipe_quantity, recipe_unit);
    if (!recipe_grams) throw new Error("Invalid recipe_unit");
  }

  // Fetch Walmart page
  const { data } = await axios.get(url, {
    headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" }
  });

  const $ = load(data);
  const scriptTag = $('script[type="application/json"]').first().html();
  if (!scriptTag) throw new Error("Blocked/unable to read Walmart JSON");

  const json = JSON.parse(scriptTag);
  const stacks =
    json?.props?.pageProps?.initialData?.searchResult?.itemStacks ||
    json?.props?.pageProps?.initialData?.search?.itemStacks;

  if (!stacks) return { message: "No products found" };

  let items = [];
  for (const stack of stacks) if (stack.items) items = items.concat(stack.items);

  const qtyRegex = /\b(\d+(\.\d+)?)\s?(oz|fl oz|lb|lbs|g|kg|ml|l|pack|ct)\b/i;

  const mapped = items.map((p) => {
    const title = p.title || p.name || "";
    const explicit = p.unitQuantity || p.size || p.measurement || p.productSize || p.sellerProductTileDescription;

    const match = (explicit && explicit.match(qtyRegex)) || title.match(qtyRegex);
    const quantity_value = match ? parseFloat(match[1]) : null;
    const quantity_unit = match ? match[3].toLowerCase() : null;

    const grams_per_unit = quantity_value && quantity_unit ? parseProductGrams(quantity_value, quantity_unit) : null;
    const units_needed = recipe_grams && grams_per_unit ? Math.ceil(recipe_grams / grams_per_unit) : null;
    const price = p.priceInfo?.currentPrice || null;

    return {
      product_id: p.productId || p.usItemId,
      title,
      price,
      grams_per_unit,
      quantity: quantity_value,
      unit: quantity_unit,
      units_needed,
      link: p.productPageUrl ? `https://www.walmart.com${p.productPageUrl}` : null
    };
  });

  const valid = mapped.filter(x => x.units_needed !== null && x.units_needed > 0);

  if (valid.length === 0) return { message: "No valid product match found" };

  valid.sort((a, b) => {
    if (a.units_needed === b.units_needed) {
      if (a.price === null) return 1;
      if (b.price === null) return -1;
      return a.price - b.price;
    }
    return a.units_needed - b.units_needed;
  });

  return {
    query_used: url,
    recipe_quantity,
    recipe_unit,
    recipe_grams,
    best_match: valid[0]
  };
};
