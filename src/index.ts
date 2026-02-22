import cors from "cors";
import express from "express";
import { config } from "./config.js";
import { feedbackRouter } from "./routes/feedback.js";
import { recommendRouter } from "./routes/recommend.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (_, res) => {
  res.json({ status: "ok" });
});

app.use("/recommend", recommendRouter);
app.use("/feedback", feedbackRouter);

app.listen(config.port, () => {
  // eslint-disable-next-line no-console
  console.log(`chi recommender running on :${config.port}`);
});
