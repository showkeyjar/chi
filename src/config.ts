import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: Number(process.env.PORT || 3000),
  glmApiBase: process.env.GLM_API_BASE || "https://open.bigmodel.cn/api/paas/v4",
  glmApiKey: process.env.GLM_API_KEY || "",
  glmModel: process.env.GLM_MODEL || "glm-4-flash"
};
