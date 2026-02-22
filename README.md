# AI 外卖推荐服务（MVP）

基于你确认的方案实现：
- 硬约束过滤（预算、时效、忌口）
- 算法打分排序（营养、性价比、时效、偏好）
- 智谱 GLM 辅助意图解析 + Top20 重排
- GLM 失败自动回退到纯算法
- 用户反馈闭环（like/dislike 更新画像）

## 1. 安装与启动

```bash
npm install
copy .env.example .env
npm run dev
```

生产构建：

```bash
npm run build
npm run start
```

## 2. 环境变量

`.env`：

```env
PORT=3000
GLM_API_BASE=https://open.bigmodel.cn/api/paas/v4
GLM_API_KEY=你的智谱API Key
GLM_MODEL=glm-4-flash
```

如果 `GLM_API_KEY` 未配置，会自动走算法模式。

## 3. API

### 健康检查

`GET /health`

### 推荐

`POST /recommend/query`

请求示例：

```json
{
  "userId": "user_demo",
  "query": "30元以内，不辣，25分钟内送到，想吃高蛋白",
  "constraints": {
    "minProtein": 30
  }
}
```

响应字段：
- `intent`: 结构化用户意图
- `candidatesCount`: 候选数量
- `source`: `glm_rerank` 或 `algorithm`
- `recommendations`: Top3 推荐与解释

### 反馈

`POST /feedback`

```json
{
  "userId": "user_demo",
  "mealId": "m1",
  "feedback": "like"
}
```

## 4. 目录结构

- `src/services/scoring.ts`: 过滤 + 打分
- `src/services/glmClient.ts`: GLM 调用（意图解析、重排）
- `src/services/recommendService.ts`: 主推荐流程与回退逻辑
- `src/data/mockData.ts`: 示例菜单与用户画像
- `meituan-miniapp/`: 原生美团小程序前端（输入页 + 结果页 + 反馈）

## 5. 小程序对接建议

小程序端至少对接两个接口：
1. `/recommend/query`: 输入自然语言，返回 Top3
2. `/feedback`: 用餐后反馈用于个性化学习

后续可扩展：
- 实时接入美团/淘宝外卖开放平台数据
- 优惠券组合优化器
- 用户营养周报

前端联调说明见：`meituan-miniapp/README.md`
