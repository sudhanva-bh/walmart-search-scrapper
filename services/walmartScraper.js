import axios from "axios";
import { load } from "cheerio";
import { parseRecipeGrams, parseProductGrams } from "../utils/conversions.js";
import parseQuantity from "../utils/parseQuantity.js";

const walmartScraper = async (query) => {
  const { q, sort, facet, min_price, max_price, recipe_quantity, recipe_unit } =
    query;

  if (!q) return { error: "Missing q param" };

  // Build search URL
  let url = `https://www.walmart.com/search?q=${encodeURIComponent(q)}`;
  if (sort) url += `&sort=${encodeURIComponent(sort)}`;
  if (facet) url += `&facet=${encodeURIComponent(facet)}`;
  if (min_price) url += `&min_price=${min_price}`;
  if (max_price) url += `&max_price=${max_price}`;

  // Convert recipe to grams
  let recipe_grams = null;
  if (recipe_quantity && recipe_unit) {
    recipe_grams = parseRecipeGrams(recipe_quantity, recipe_unit);
    if (!recipe_grams) return { error: "Invalid recipe_unit" };
  }

  // Fetch Walmart page
  const { data } = await axios.get(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/118.0.0.0 Safari/537.36",
    },
  });

  const $ = load(data);

  // Extract JSON
  const scripts = $("script[type='application/json']");
  let jsonData = null;

  scripts.each((_, el) => {
    try {
      const parsed = JSON.parse($(el).html() || "");
      const stacks =
        parsed?.props?.pageProps?.initialData?.searchResult?.itemStacks ||
        parsed?.props?.pageProps?.initialData?.search?.itemStacks;

      if (stacks) {
        jsonData = parsed;
        return false;
      }
    } catch {}
  });

  if (!jsonData) return { error: "Unable to read Walmart JSON" };

  const stacks =
    jsonData?.props?.pageProps?.initialData?.searchResult?.itemStacks ||
    jsonData?.props?.pageProps?.initialData?.search?.itemStacks;

  if (!stacks || stacks.length === 0) return { message: "No products found" };

  // Flatten products
  let items = [];
  for (const stack of stacks) if (stack.items) items = items.concat(stack.items);

  // Parse each product
  const mapped = items.map((p) => {
    const title = p.title || p.name || "";
    const explicit =
      p.unitQuantity ||
      p.size ||
      p.measurement ||
      p.productSize ||
      p.sellerProductTileDescription;

    const { quantity, unit } = parseQuantity(title, explicit);
    const grams_per_unit =
      quantity && unit ? parseProductGrams(quantity, unit) : null;

    const units_needed =
      recipe_grams && grams_per_unit
        ? Math.ceil(recipe_grams / grams_per_unit)
        : 1;

    return {
      product_id: p.productId || p.usItemId,
      title,
      price: p.priceInfo?.currentPrice || null,
      grams_per_unit,
      quantity,
      unit,
      units_needed,
      link: p.productPageUrl
        ? `https://www.walmart.com${p.productPageUrl}`
        : null,
    };
  });

  const valid = mapped.filter((x) => x.grams_per_unit || x.quantity);
  if (valid.length === 0) return { message: "No valid product match found" };

  return {
    query_used: url,
    recipe_quantity,
    recipe_unit,
    recipe_grams,
    best_match: valid[0],
  };
};

export default walmartScraper;
