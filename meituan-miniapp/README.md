# 美团小程序前端（原生）

目录：`meituan-miniapp/`

## 页面
- `pages/index/index`: 输入约束并发起推荐
- `pages/result/result`: 展示 Top3 推荐并提交反馈

## 运行方式
1. 启动后端服务（仓库根目录）：
   - `npm install`
   - `copy .env.example .env`
   - `npm run dev`
2. 打开美团小程序开发者工具，导入 `meituan-miniapp` 目录。
3. 按你的本地联调地址修改 `meituan-miniapp/app.js` 中 `apiBaseUrl`。

## 说明
- 前端封装了平台 API 兼容层：`utils/platform.js`，优先使用 `mt`，其次兼容 `wx`/`my`。
- 推荐接口：`POST /recommend/query`
- 反馈接口：`POST /feedback`

## 典型联调请求
首页默认示例：
- `30元以内，不辣，25分钟内送到，想吃高蛋白`

推荐结果页会显示：
- 推荐来源（GLM重排/算法）
- 候选池数量
- 价格、营养、时效、推荐理由
- 点赞/点踩反馈
