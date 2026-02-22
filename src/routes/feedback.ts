import { Router } from "express";
import { applyFeedback } from "../services/recommendService.js";
import { FeedbackRequest } from "../types.js";

export const feedbackRouter = Router();

feedbackRouter.post("/", (req, res) => {
  const body = req.body as FeedbackRequest;
  if (!body?.userId || !body?.mealId || !body?.feedback) {
    return res.status(400).json({ message: "userId, mealId, feedback are required" });
  }

  if (!["like", "dislike"].includes(body.feedback)) {
    return res.status(400).json({ message: "feedback must be like or dislike" });
  }

  const profile = applyFeedback(body.userId, body.mealId, body.feedback);
  return res.json({ message: "ok", profile });
});
