const { post } = require("../../utils/http");
const { showToast } = require("../../utils/platform");

Page({
  data: {
    source: "algorithm",
    candidatesCount: 0,
    intentText: "",
    recommendations: []
  },

  onShow() {
    const app = getApp();
    const payload = app.globalData.lastRecommendations || {};
    const intent = payload.intent || {};
    const intentText = [
      intent.maxBudget ? `预算<=${intent.maxBudget}` : "",
      intent.minProtein ? `蛋白>=${intent.minProtein}g` : "",
      intent.maxDeliveryMinutes ? `配送<=${intent.maxDeliveryMinutes}分钟` : "",
      intent.spicePreference === "none" ? "不辣" : ""
    ]
      .filter(Boolean)
      .join(" | ");

    this.setData({
      source: payload.source || "algorithm",
      candidatesCount: payload.candidatesCount || 0,
      recommendations: payload.recommendations || [],
      intentText
    });
  },

  async onFeedback(e) {
    const mealId = e.currentTarget.dataset.mealId;
    const feedback = e.currentTarget.dataset.feedback;
    const app = getApp();

    if (!mealId || !feedback) return;

    try {
      const res = await post(app.globalData.apiBaseUrl, "/feedback", {
        userId: app.globalData.userId,
        mealId,
        feedback
      });

      if (!res || res.statusCode < 200 || res.statusCode >= 300) {
        throw new Error("feedback failed");
      }

      showToast({
        title: feedback === "like" ? "已记录喜欢" : "已记录不喜欢",
        icon: "none"
      });
    } catch (error) {
      showToast({
        title: "反馈失败",
        icon: "none"
      });
    }
  }
});
