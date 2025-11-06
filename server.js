import express from "express";
import cors from "cors";
import searchRoute from "./routes/search.js";
import errorHandler from "./middleware/errorHandler.js";

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use("/search", searchRoute);

// Global error handler
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Walmart scraper running on port ${PORT}`));
