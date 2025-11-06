// import express from "express";
// import axios from "axios";
// import cors from "cors";
// import { load } from "cheerio";

// const app = express();

// // Middleware
// app.use(cors());
// app.use(express.json());

// // Constants
// const PORT = process.env.PORT || 3000;

// const RECIPE_CONVERSIONS = {
//   grams: 1,
//   tsp: 5,
//   tbsp: 15,
//   cup: 240,
//   clove: 5,
//   cube: 12,
//   unit: 1,
// };

// const QUANTITY_CONVERSIONS = {
//   g: 1,
//   kg: 1000,
//   oz: 28.3495,
//   lb: 453.592,
//   lbs: 453.592,
//   "fl oz": 29.5735,
//   ml: 1,
//   l: 1000,
// };

// // Utilities
// const parseRecipeGrams = (quantity, unit) => {
//   const conversion = RECIPE_CONVERSIONS[unit.toLowerCase()];
//   if (!conversion) return null;
//   return parseFloat(quantity) * conversion;
// };

// const parseProductGrams = (quantity, unit) => {
//   const conversion = QUANTITY_CONVERSIONS[unit.toLowerCase()];
//   if (!conversion) return null;
//   return parseFloat(quantity) * conversion;
// };

// // Async wrapper for route error handling
// const asyncHandler = (fn) => (req, res, next) =>
//   Promise.resolve(fn(req, res, next)).catch(next);

// // Routes
// app.get(
//   "/search",
//   asyncHandler(async (req, res) => {
//     const { q, sort, facet, min_price, max_price, recipe_quantity, recipe_unit } =
//       req.query;

//     if (!q) return res.status(400).json({ error: "Missing q param" });

//     // Build search URL
//     let url = `https://www.walmart.com/search?q=${encodeURIComponent(q)}`;
//     if (sort) url += `&sort=${encodeURIComponent(sort)}`;
//     if (facet) url += `&facet=${encodeURIComponent(facet)}`;
//     if (min_price) url += `&min_price=${min_price}`;
//     if (max_price) url += `&max_price=${max_price}`;

//     // Convert recipe input to grams
//     let recipe_grams = null;
//     if (recipe_quantity && recipe_unit) {
//       recipe_grams = parseRecipeGrams(recipe_quantity, recipe_unit);
//       if (!recipe_grams)
//         return res.status(400).json({ error: "Invalid recipe_unit" });
//     }

//     // Fetch Walmart page
//     const { data } = await axios.get(url, {
//       headers: {
//         "User-Agent":
//           "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/118.0.0.0 Safari/537.36",
//         "Accept-Language": "en-US,en;q=0.9",
//         Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
//       },
//     });

//     const $ = load(data);

//     // Find all JSON scripts and try to locate itemStacks
//     const scripts = $("script[type='application/json']");
//     let jsonData = null;

//     scripts.each((i, el) => {
//       try {
//         const scriptContent = $(el).html();
//         if (!scriptContent) return;
//         const parsed = JSON.parse(scriptContent);
//         const stacks =
//           parsed?.props?.pageProps?.initialData?.searchResult?.itemStacks ||
//           parsed?.props?.pageProps?.initialData?.search?.itemStacks;
//         if (stacks) {
//           jsonData = parsed;
//           return false; // stop looping
//         }
//       } catch (e) {
//         // ignore parse errors
//       }
//     });

//     if (!jsonData)
//       return res.status(400).json({ error: "Unable to read Walmart JSON" });

//     const stacks =
//       jsonData?.props?.pageProps?.initialData?.searchResult?.itemStacks ||
//       jsonData?.props?.pageProps?.initialData?.search?.itemStacks;

//     if (!stacks || stacks.length === 0)
//       return res.json({ message: "No products found" });

//     // Flatten items
//     let items = [];
//     for (const stack of stacks) if (stack.items) items = items.concat(stack.items);

//     // Regex for quantity parsing
//     const qtyRegex = /(\d+(?:\.\d+)?)\s?(oz|fl oz|lb|lbs|g|kg|ml|l|pack|ct|count)/i;

//     const mapped = items.map((p) => {
//       const title = p.title || p.name || "";
//       const explicit =
//         p.unitQuantity ||
//         p.size ||
//         p.measurement ||
//         p.productSize ||
//         p.sellerProductTileDescription;

//       const match = (explicit && explicit.match(qtyRegex)) || title.match(qtyRegex);
//       const quantity_value = match ? parseFloat(match[1]) : null;
//       const quantity_unit = match ? match[2].toLowerCase() : null;

//       const grams_per_unit =
//         quantity_value && quantity_unit
//           ? parseProductGrams(quantity_value, quantity_unit)
//           : null;

//       const units_needed =
//         recipe_grams && grams_per_unit ? Math.ceil(recipe_grams / grams_per_unit) : 1;
//       const price = p.priceInfo?.currentPrice || null;

//       return {
//         product_id: p.productId || p.usItemId,
//         title,
//         price,
//         grams_per_unit,
//         quantity: quantity_value,
//         unit: quantity_unit,
//         units_needed,
//         link: p.productPageUrl
//           ? `https://www.walmart.com${p.productPageUrl}`
//           : null,
//       };
//     });

//     // Pick first product with some quantity info
//     const valid = mapped.filter((x) => x.grams_per_unit || x.quantity);

//     if (valid.length === 0)
//       return res.json({ message: "No valid product match found" });

//     const best_match = valid[0];

//     return res.json({
//       query_used: url,
//       recipe_quantity,
//       recipe_unit,
//       recipe_grams,
//       best_match,
//     });
//   })
// );

// // Global error handler
// app.use((err, req, res, next) => {
//   console.error("Unhandled error:", err);
//   res.status(500).json({ error: "Internal Server Error", details: err.message });
// });

// // Start server
// app.listen(PORT, () => console.log(`✅ Walmart scraper running on port ${PORT}`));
