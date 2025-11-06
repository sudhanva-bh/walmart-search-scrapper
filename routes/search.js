import { Router } from "express";
import asyncHandler from "../middleware/asyncHandler.js";
import walmartScraper from "../services/walmartScraper.js";

const router = Router();

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const result = await walmartScraper(req.query);
    res.json(result);
  })
);

export default router;
