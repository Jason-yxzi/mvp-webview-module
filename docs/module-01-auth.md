# 模块 01: 认证承接模块（已编码）

## 目标

- H5 不维护独立登录。
- 主通道使用 JSBridge 获取 `token + userId`。
- 请求时走 Header 鉴权，URL Query 仅兜底。
- 当 API 返回 401 时，由 H5 通知 App 拉起原生登录。

## 后端接口

### `GET /api/v1/auth/context`

- 鉴权来源优先级:
  1. `Authorization: Bearer <token>`
  2. `x-app-token`
  3. URL Query `token`
- 用户来源:
  1. `x-app-user-id`
  2. URL Query `userId`

#### 成功返回

```json
{
  "code": "OK",
  "message": "ok",
  "data": {
    "appUserId": "U1001",
    "internalUserId": 12,
    "mobile": null,
    "status": 1,
    "token": "xxxx"
  }
}
```

## 前端联调行为

- 启动时调用 `app.getAuthContext`。
- 自动将 `token/userId` 注入请求头。
- 收到 401 时调用 `app.onAuthExpired`。
- 联调页: `/`（`AuthBootstrapPage.vue`）。

## 后续模块依赖

- 模块 02（我的首页）直接复用本模块的鉴权与 `auth/context`。

