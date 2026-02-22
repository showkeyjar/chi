import { Router } from "express";
import { recommendMeals } from "../services/recommendService.js";
import { RecommendRequest } from "../types.js";

export const recommendRouter = Router();

recommendRouter.post("/query", async (req, res) => {
  const body = req.body as RecommendRequest;
  if (!body?.userId || !body?.query) {
    return res.status(400).json({ message: "userId and query are required" });
  }

  try {
    const result = await recommendMeals(body);
    return res.json(result);
  } catch (error) {
    return res.status(500).json({
      message: "recommendation_failed",
      error: error instanceof Error ? error.message : "unknown"
    });
  }
});
