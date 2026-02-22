function getRuntime() {
  if (typeof mt !== "undefined") return mt;
  if (typeof wx !== "undefined") return wx;
  if (typeof my !== "undefined") return my;
  throw new Error("Miniapp runtime is not available");
}

function request(options) {
  const runtime = getRuntime();
  return new Promise((resolve, reject) => {
    runtime.request({
      ...options,
      success: (res) => resolve(res),
      fail: (err) => reject(err)
    });
  });
}

function navigateTo(options) {
  return getRuntime().navigateTo(options);
}

function showToast(options) {
  return getRuntime().showToast(options);
}

function showLoading(options) {
  return getRuntime().showLoading(options);
}

function hideLoading() {
  return getRuntime().hideLoading();
}

module.exports = {
  request,
  navigateTo,
  showToast,
  showLoading,
  hideLoading
};
