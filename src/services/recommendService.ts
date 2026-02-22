import { mockMeals, mockProfiles } from "../data/mockData.js";
import { RecommendRequest, RecommendResponse, StructuredIntent, UserProfile } from "../types.js";
import { parseIntentWithGlm, rerankWithGlm, shouldUseGlm } from "./glmClient.js";
import { applyHardFilters, scoreMeals } from "./scoring.js";

const defaultProfile = (userId: string): UserProfile => ({
  userId,
  favoriteCuisines: ["轻食", "江浙菜"],
  dislikedIngredients: [],
  preferredPriceRange: [20, 38],
  nutritionPriority: 0.35,
  valuePriority: 0.35,
  speedPriority: 0.2,
  varietyPriority: 0.1,
  lastOrders: []
});

const buildIntentFallback = (query: string): Partial<StructuredIntent> => {
  const normalized = query.toLowerCase();
  return {
    maxBudget: /\d+\s*元/.test(query) ? Number(query.match(/(\d+)\s*元/)?.[1]) : undefined,
    spicePreference: normalized.includes("不辣") ? "none" : undefined,
    maxDeliveryMinutes: /\d+\s*分钟/.test(query)
      ? Number(query.match(/(\d+)\s*分钟/)?.[1])
      : undefined,
    wantVariety: normalized.includes("换着吃") || normalized.includes("别重复")
  };
};

const mergeIntent = (
  query: string,
  fromModel: Partial<StructuredIntent>,
  fromRequest: Partial<StructuredIntent>
): StructuredIntent => ({
  rawQuery: query,
  maxBudget: fromRequest.maxBudget ?? fromModel.maxBudget,
  minProtein: fromRequest.minProtein ?? fromModel.minProtein,
  maxDeliveryMinutes: fromRequest.maxDeliveryMinutes ?? fromModel.maxDeliveryMinutes,
  spicePreference: fromRequest.spicePreference ?? fromModel.spicePreference,
  excludedIngredients: fromRequest.excludedIngredients ?? fromModel.excludedIngredients,
  dietaryTags: fromRequest.dietaryTags ?? fromModel.dietaryTags,
  wantVariety: fromRequest.wantVariety ?? fromModel.wantVariety
});

export const recommendMeals = async (req: RecommendRequest): Promise<RecommendResponse> => {
  const profile = mockProfiles[req.userId] || defaultProfile(req.userId);

  let intentFromGlm: Partial<StructuredIntent> = {};
  try {
    intentFromGlm = shouldUseGlm() ? await parseIntentWithGlm(req.query) : buildIntentFallback(req.query);
  } catch {
    intentFromGlm = buildIntentFallback(req.query);
  }

  const intent = mergeIntent(req.query, intentFromGlm, req.constraints || {});
  const filtered = applyHardFilters(mockMeals, intent);
  const scored = scoreMeals(filtered.length ? filtered : mockMeals, profile, intent);
  const top20 = scored.slice(0, 20);

  try {
    if (shouldUseGlm() && top20.length >= 3) {
      const glmReranked = await rerankWithGlm(top20, intent);
      const picked = glmReranked
        .map((entry) => {
          const meal = top20.find((m) => m.id === entry.mealId);
          return meal
            ? {
                item: meal,
                reason: entry.reason,
                score: meal.score,
                estimatedPayable: meal.discountPrice + meal.deliveryFee
              }
            : null;
        })
        .filter((x): x is NonNullable<typeof x> => !!x)
        .slice(0, 3);

      if (picked.length >= 1) {
        return {
          intent,
          candidatesCount: top20.length,
          source: "glm_rerank",
          recommendations: picked
        };
      }
    }
  } catch {
    // Fallback to pure algorithm ranking
  }

  return {
    intent,
    candidatesCount: top20.length,
    source: "algorithm",
    recommendations: top20.slice(0, 3).map((meal) => ({
      item: meal,
      reason: `综合得分高：营养${meal.scoreBreakdown.nutrition.toFixed(2)}，性价比${meal.scoreBreakdown.value.toFixed(2)}，配送${meal.scoreBreakdown.speed.toFixed(2)}`,
      score: meal.score,
      estimatedPayable: meal.discountPrice + meal.deliveryFee
    }))
  };
};

export const applyFeedback = (userId: string, mealId: string, feedback: "like" | "dislike"): UserProfile => {
  const profile = mockProfiles[userId] || defaultProfile(userId);

  const meal = mockMeals.find((m) => m.id === mealId);
  if (!meal) {
    mockProfiles[userId] = profile;
    return profile;
  }

  if (feedback === "like") {
    if (!profile.favoriteCuisines.includes(meal.cuisine)) {
      profile.favoriteCuisines.push(meal.cuisine);
    }
    profile.valuePriority = Math.max(0.15, profile.valuePriority - 0.02);
    profile.nutritionPriority = Math.min(0.55, profile.nutritionPriority + 0.02);
    profile.lastOrders = [mealId, ...profile.lastOrders].slice(0, 20);
  } else {
    profile.dislikedIngredients = [...new Set([...profile.dislikedIngredients, ...meal.ingredients])].slice(0, 30);
    profile.speedPriority = Math.min(0.4, profile.speedPriority + 0.02);
  }

  mockProfiles[userId] = profile;
  return profile;
};
