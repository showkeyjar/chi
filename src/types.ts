export type SpiceLevel = "none" | "mild" | "spicy";

export interface UserConstraints {
  maxBudget?: number;
  minProtein?: number;
  maxDeliveryMinutes?: number;
  spicePreference?: SpiceLevel;
  excludedIngredients?: string[];
  dietaryTags?: string[];
}

export interface UserProfile {
  userId: string;
  favoriteCuisines: string[];
  dislikedIngredients: string[];
  preferredPriceRange: [number, number];
  nutritionPriority: number;
  valuePriority: number;
  speedPriority: number;
  varietyPriority: number;
  lastOrders: string[];
}

export interface MealItem {
  id: string;
  platform: "meituan" | "taobao";
  storeName: string;
  name: string;
  cuisine: string;
  tags: string[];
  ingredients: string[];
  price: number;
  discountPrice: number;
  deliveryFee: number;
  estimatedDeliveryMinutes: number;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  sodium: number;
  spiceLevel: SpiceLevel;
}

export interface StructuredIntent extends UserConstraints {
  rawQuery: string;
  wantVariety?: boolean;
}

export interface ScoredMeal extends MealItem {
  score: number;
  scoreBreakdown: {
    preference: number;
    nutrition: number;
    value: number;
    speed: number;
    riskPenalty: number;
    varietyBoost: number;
  };
}

export interface Recommendation {
  item: MealItem;
  reason: string;
  score: number;
  estimatedPayable: number;
}

export interface RecommendRequest {
  userId: string;
  query: string;
  constraints?: UserConstraints;
}

export interface RecommendResponse {
  intent: StructuredIntent;
  candidatesCount: number;
  source: "algorithm" | "glm_rerank";
  recommendations: Recommendation[];
}

export interface FeedbackRequest {
  userId: string;
  mealId: string;
  feedback: "like" | "dislike";
  comment?: string;
}
