const { request } = require("./platform");

function post(apiBaseUrl, path, data) {
  return request({
    url: `${apiBaseUrl}${path}`,
    method: "POST",
    data,
    header: {
      "content-type": "application/json"
    }
  });
}

module.exports = {
  post
};
