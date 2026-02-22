const { post } = require("../../utils/http");
const {
  navigateTo,
  showLoading,
  hideLoading,
  showToast
} = require("../../utils/platform");

Page({
  data: {
    query: "30元以内，不辣，25分钟内送到，想吃高蛋白",
    maxBudget: "30",
    minProtein: "30",
    maxDeliveryMinutes: "25",
    noSpicy: true,
    loading: false
  },

  onQueryInput(e) {
    this.setData({ query: e.detail.value });
  },

  onInputBudget(e) {
    this.setData({ maxBudget: e.detail.value });
  },

  onInputProtein(e) {
    this.setData({ minProtein: e.detail.value });
  },

  onInputDelivery(e) {
    this.setData({ maxDeliveryMinutes: e.detail.value });
  },

  onToggleNoSpicy(e) {
    const selected = e.detail && Array.isArray(e.detail.value) ? e.detail.value : [];
    this.setData({ noSpicy: selected.length > 0 });
  },

  async onRecommend() {
    if (this.data.loading) return;

    const app = getApp();
    this.setData({ loading: true });
    showLoading({ title: "AI正在决策" });

    try {
      const constraints = {
        maxBudget: Number(this.data.maxBudget) || undefined,
        minProtein: Number(this.data.minProtein) || undefined,
        maxDeliveryMinutes: Number(this.data.maxDeliveryMinutes) || undefined,
        spicePreference: this.data.noSpicy ? "none" : undefined
      };

      const res = await post(app.globalData.apiBaseUrl, "/recommend/query", {
        userId: app.globalData.userId,
        query: this.data.query,
        constraints
      });

      if (!res || res.statusCode < 200 || res.statusCode >= 300) {
        throw new Error("recommend request failed");
      }

      app.globalData.lastRecommendations = res.data;
      navigateTo({ url: "/pages/result/result" });
    } catch (error) {
      showToast({
        title: "推荐失败，请检查服务",
        icon: "none"
      });
    } finally {
      this.setData({ loading: false });
      hideLoading();
    }
  }
});
