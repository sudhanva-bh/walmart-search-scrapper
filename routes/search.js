import express from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { scrapeWalmart } from "../services/walmartScraper.js";

const router = express.Router();

router.get("/", asyncHandler(async (req, res) => {
  const { q, sort, facet, min_price, max_price, recipe_quantity, recipe_unit } = req.query;

  if (!q) return res.status(400).json({ error: "Missing q param" });

  const result = await scrapeWalmart({
    q, sort, facet, min_price, max_price, recipe_quantity, recipe_unit
  });

  res.json(result);
}));

export default router;
