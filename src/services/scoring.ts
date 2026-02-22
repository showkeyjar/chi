import { MealItem, ScoredMeal, StructuredIntent, UserProfile } from "../types.js";

const clamp = (n: number, min = 0, max = 1): number => Math.min(max, Math.max(min, n));

const nutritionScore = (meal: MealItem, intent: StructuredIntent): number => {
  const calorieFactor = meal.calories <= 700 ? 1 : Math.max(0, 1 - (meal.calories - 700) / 500);
  const proteinTarget = intent.minProtein || 25;
  const proteinFactor = clamp(meal.protein / proteinTarget);
  const sodiumPenalty = meal.sodium > 1000 ? (meal.sodium - 1000) / 1000 : 0;
  return clamp(0.45 * calorieFactor + 0.45 * proteinFactor - 0.2 * sodiumPenalty);
};

const valueScore = (meal: MealItem): number => {
  const payable = meal.discountPrice + meal.deliveryFee;
  const discountRate = (meal.price - meal.discountPrice) / meal.price;
  const costControl = payable <= 35 ? 1 : Math.max(0, 1 - (payable - 35) / 30);
  return clamp(0.5 * costControl + 0.5 * discountRate);
};

const speedScore = (meal: MealItem, intent: StructuredIntent): number => {
  const target = intent.maxDeliveryMinutes || 35;
  return meal.estimatedDeliveryMinutes <= target
    ? 1
    : Math.max(0, 1 - (meal.estimatedDeliveryMinutes - target) / 20);
};

const preferenceScore = (meal: MealItem, profile: UserProfile): number => {
  const cuisineMatch = profile.favoriteCuisines.includes(meal.cuisine) ? 1 : 0.3;
  const priceMid = (profile.preferredPriceRange[0] + profile.preferredPriceRange[1]) / 2;
  const payable = meal.discountPrice + meal.deliveryFee;
  const priceGap = Math.abs(payable - priceMid);
  const priceMatch = Math.max(0, 1 - priceGap / 25);
  return clamp(0.6 * cuisineMatch + 0.4 * priceMatch);
};

const riskPenalty = (meal: MealItem, intent: StructuredIntent, profile: UserProfile): number => {
  let penalty = 0;
  if (intent.spicePreference === "none" && meal.spiceLevel === "spicy") penalty += 0.5;
  if (intent.excludedIngredients?.some((ingredient) => meal.ingredients.includes(ingredient))) penalty += 1;
  if (profile.dislikedIngredients.some((ingredient) => meal.ingredients.includes(ingredient))) penalty += 0.8;
  return penalty;
};

const varietyBoost = (meal: MealItem, profile: UserProfile, intent: StructuredIntent): number => {
  if (!intent.wantVariety) return 0;
  const repeat = profile.lastOrders.filter((id) => id === meal.id).length;
  return repeat === 0 ? 0.15 : repeat === 1 ? 0.05 : -0.1;
};

export const applyHardFilters = (meals: MealItem[], intent: StructuredIntent): MealItem[] => {
  return meals.filter((meal) => {
    const payable = meal.discountPrice + meal.deliveryFee;
    if (intent.maxBudget && payable > intent.maxBudget) return false;
    if (intent.maxDeliveryMinutes && meal.estimatedDeliveryMinutes > intent.maxDeliveryMinutes + 10) return false;
    if (intent.minProtein && meal.protein < intent.minProtein * 0.7) return false;
    if (intent.spicePreference === "none" && meal.spiceLevel === "spicy") return false;
    if (intent.excludedIngredients?.some((ingredient) => meal.ingredients.includes(ingredient))) return false;
    if (intent.dietaryTags?.length && !intent.dietaryTags.some((tag) => meal.tags.includes(tag))) return false;
    return true;
  });
};

export const scoreMeals = (
  meals: MealItem[],
  profile: UserProfile,
  intent: StructuredIntent
): ScoredMeal[] => {
  return meals
    .map((meal) => {
      const pref = preferenceScore(meal, profile);
      const nut = nutritionScore(meal, intent);
      const val = valueScore(meal);
      const spd = speedScore(meal, intent);
      const penalty = riskPenalty(meal, intent, profile);
      const variety = varietyBoost(meal, profile, intent);

      const score =
        profile.nutritionPriority * nut +
        profile.valuePriority * val +
        profile.speedPriority * spd +
        (1 - profile.nutritionPriority - profile.valuePriority - profile.speedPriority) * pref +
        variety -
        penalty;

      return {
        ...meal,
        score,
        scoreBreakdown: {
          preference: pref,
          nutrition: nut,
          value: val,
          speed: spd,
          riskPenalty: penalty,
          varietyBoost: variety
        }
      };
    })
    .sort((a, b) => b.score - a.score);
};
