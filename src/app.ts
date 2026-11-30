import express from "express";

import aiRoutes from "./routes/ai.routes.ts";
import { errorHandler } from "./middleware/error.middleware.ts";
import { aiRateLimiter } from "./middleware/rate-limit.middleware.ts";

const app = express();

app.use("/ai", aiRateLimiter);
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/ai", aiRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.use(errorHandler);

export default app;
