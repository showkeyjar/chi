import { config } from "../config.js";
import { ScoredMeal, StructuredIntent } from "../types.js";

const withTimeout = async <T>(promise: Promise<T>, timeoutMs: number): Promise<T> => {
  let timer: NodeJS.Timeout | undefined;
  const timeoutPromise = new Promise<T>((_, reject) => {
    timer = setTimeout(() => reject(new Error("GLM request timeout")), timeoutMs);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
};

const sanitizeJson = (text: string): string => {
  const content = text.trim();
  if (content.startsWith("```") && content.endsWith("```")) {
    return content.replace(/^```json\s*/, "").replace(/^```/, "").replace(/```$/, "").trim();
  }
  return content;
};

export interface RerankResult {
  mealId: string;
  reason: string;
}

export const shouldUseGlm = (): boolean => !!config.glmApiKey && config.glmApiKey !== "replace_with_your_key";

export const parseIntentWithGlm = async (query: string): Promise<Partial<StructuredIntent>> => {
  if (!shouldUseGlm()) return {};

  const prompt = `你是外卖助手。将用户输入解析成 JSON，仅输出 JSON。
字段：maxBudget(number), minProtein(number), maxDeliveryMinutes(number), spicePreference(none|mild|spicy), excludedIngredients(string[]), dietaryTags(string[]), wantVariety(boolean)。
用户输入：${query}`;

  const resp = await withTimeout(
    fetch(`${config.glmApiBase}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.glmApiKey}`
      },
      body: JSON.stringify({
        model: config.glmModel,
        temperature: 0.1,
        messages: [{ role: "user", content: prompt }]
      })
    }),
    4500
  );

  if (!resp.ok) {
    throw new Error(`GLM parse intent failed: ${resp.status}`);
  }

  const json = (await resp.json()) as any;
  const content = json.choices?.[0]?.message?.content;
  if (!content || typeof content !== "string") return {};

  try {
    return JSON.parse(sanitizeJson(content));
  } catch {
    return {};
  }
};

export const rerankWithGlm = async (
  candidates: ScoredMeal[],
  intent: StructuredIntent
): Promise<RerankResult[]> => {
  if (!shouldUseGlm()) {
    throw new Error("GLM key is not configured");
  }

  const compactCandidates = candidates.map((c) => ({
    mealId: c.id,
    name: c.name,
    platform: c.platform,
    cuisine: c.cuisine,
    payable: c.discountPrice + c.deliveryFee,
    deliveryMinutes: c.estimatedDeliveryMinutes,
    protein: c.protein,
    calories: c.calories,
    sodium: c.sodium,
    spiceLevel: c.spiceLevel,
    tags: c.tags,
    algorithmScore: Number(c.score.toFixed(3))
  }));

  const prompt = `你是外卖推荐重排器。目标：在营养、性价比、配送时效、用户偏好之间做平衡，输出最优 3 个结果。
要求：
1) 只从给定候选中选择。
2) 避免过咸/过油/明显不符合用户约束。
3) 输出 JSON 数组，每项字段: mealId, reason。
4) reason 要简短，突出“营养+省钱+时效”至少两点。
用户意图: ${JSON.stringify(intent)}
候选: ${JSON.stringify(compactCandidates)}`;

  const resp = await withTimeout(
    fetch(`${config.glmApiBase}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.glmApiKey}`
      },
      body: JSON.stringify({
        model: config.glmModel,
        temperature: 0.2,
        messages: [{ role: "user", content: prompt }]
      })
    }),
    4500
  );

  if (!resp.ok) {
    throw new Error(`GLM rerank failed: ${resp.status}`);
  }

  const json = (await resp.json()) as any;
  const content = json.choices?.[0]?.message?.content;
  if (!content || typeof content !== "string") {
    throw new Error("GLM rerank empty response");
  }

  const parsed = JSON.parse(sanitizeJson(content));
  if (!Array.isArray(parsed)) {
    throw new Error("GLM rerank invalid format");
  }

  return parsed
    .filter((x) => x?.mealId && x?.reason)
    .slice(0, 3)
    .map((x) => ({ mealId: String(x.mealId), reason: String(x.reason) }));
};
