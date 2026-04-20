# MVP WebView Module

用于承载「App 内嵌 H5（WebView）+ 后端 API + MySQL」的一期 MVP 架构设计与后续实现。

## 目录用途

- `frontend-h5/`: H5 前端工程（Vue3）目录骨架，负责 WebView 页面、JSBridge、UI 组件与接口调用。
- `backend-api/`: 后端服务（Node.js）目录骨架，负责鉴权、钱包、充值、提现、订单、短信、审计。
- `database/`: 数据库设计与迁移目录，包含 DDL 草案与后续变更脚本。
- `docs/`: 架构设计文档与接口说明文档。
- `ops/`: 部署与运维相关配置（Nginx、环境变量模板、脚本）。

## 当前状态

- 已完成：项目目录初始化与一期架构设计文档。
- 已完成模块 01：认证承接模块（后端鉴权 + 前端 JSBridge/401 处理）。
- 已完成模块 02：我的首页模块（`/api/v1/me/summary` + 前端“我的”页与订单状态聚合展示）。
- 已完成模块 03：充值模块（后端充值订单/支付回调入账 + 前端充值页）。
- 已完成模块 04：提现模块（绑卡、短信验证码、提现申请、提现记录、后台审核打款）。
- 未开始：订单列表详情等后续业务模块。

## 模块 01 运行方式

### 1) 后端

在 `backend-api` 目录创建 `.env`（可按下面示例）：

```env
PORT=3000
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=root
MYSQL_DATABASE=mvp_webview
AUTH_FALLBACK_TOKEN=dev-token
```

执行：

```bash
npm install
npm run dev
```

### 2) 前端

执行：

```bash
npm install
npm run dev
```

前端联调页为 `/`，用于验证：

- JSBridge 获取鉴权上下文
- Header 注入
- 调用 `/api/v1/auth/context`
- 401 时通知 App
