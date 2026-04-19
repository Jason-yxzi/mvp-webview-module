# 一期 MVP 架构设计（仅结构，不含业务逻辑实现）

## 1. 技术栈推荐（H5 嵌入 App 场景）

### 前端（轻量、可迭代）

- 框架: Vue 3 + TypeScript + Vite
- 路由: Vue Router（支持 Tab 容器 + 业务子页面）
- 状态: Pinia（仅会话态，不维护独立登录体系）
- 请求: Axios（统一拦截器处理 Header 鉴权、401）
- UI: Vant（移动端成熟，适合 WebView）

### 后端（MVP 快速上线 + 可扩展）

- 运行时: Node.js 20 LTS
- 框架: NestJS（模块化清晰，便于后续服务拆分）
- 数据库: MySQL 8.0
- 缓存/短时状态: Redis（验证码、幂等键、限流键）
- 反向代理: Nginx

### 第三方接入策略（可替换）

- 微信支付: 一期 H5 支付；预留 JSAPI 扩展接口
- 银行卡打款: 抽象 `PayoutProvider` 适配层，先放 Mock/占位适配器
- 短信: 一期阿里云短信，抽象 `SmsProvider` 接口方便替换

## 2. 工程目录结构（Tree）

```text
mvp-webview-module/
├─ README.md
├─ docs/
│  └─ architecture.md
├─ frontend-h5/
│  └─ src/
│     ├─ app/              # 应用启动、路由注册、全局守卫
│     ├─ pages/            # 页面层（我的首页、充值、提现、订单列表、Tab占位页）
│     ├─ components/       # 可复用 UI 组件
│     ├─ modules/          # 按业务域拆分（wallet/order/auth）
│     ├─ bridge/           # JSBridge 封装与事件监听
│     ├─ services/         # API 请求层（按模块拆分）
│     ├─ styles/           # 全局样式与主题变量
│     └─ types/            # TS 类型定义
├─ backend-api/
│  └─ src/
│     ├─ modules/
│     │  ├─ auth/          # App token 鉴权承接
│     │  ├─ wallet/        # 余额账户与账本
│     │  ├─ order/         # 订单状态聚合与列表
│     │  ├─ sms/           # 验证码
│     │  ├─ withdraw/      # 提现申请与审核流
│     │  └─ audit/         # 操作审计日志
│     └─ shared/
│        ├─ config/        # 配置加载
│        ├─ db/            # DB 连接与基础仓储
│        ├─ middleware/    # 请求追踪、异常处理、鉴权中间件
│        ├─ types/         # 通用类型
│        └─ adapters/
│           ├─ payment/    # 支付适配层（wechat_h5 / future_jsapi）
│           ├─ payout/     # 打款适配层（可替换供应商）
│           └─ sms/        # 短信适配层（aliyun / future_vendor）
├─ database/
│  ├─ schema/
│  │  └─ mvp_schema.sql    # 一期表结构草案
│  └─ migrations/          # 后续变更脚本
└─ ops/
   ├─ nginx/               # 反向代理配置
   ├─ env/                 # 环境变量模板
   └─ scripts/             # 部署/初始化脚本
```

## 3. 前端核心可复用组件划分

### 3.1 容器与导航类

- `AppShell`: 顶部导航 + 底部 Tab 容器
- `TabBar`: 4 个 Tab 占位（首页/电影票/点餐/我的）
- `PageHeader`: 统一标题栏、返回按钮、右侧操作位

### 3.2 账户与资金展示类

- `UserProfileCard`: 头像、昵称、用户ID展示
- `BalanceCard`: 余额显示与入口按钮（充值/提现）
- `AmountStatItem`: 金额类单项展示（标题 + 值）

### 3.3 订单与列表类

- `OrderStatusPanel`: 订单状态聚合入口（5状态）
- `OrderStatusItem`: 单状态图标+文案+角标
- `OrderListItem`: 订单号、金额、状态、时间
- `EmptyState`: 空数据占位

### 3.4 输入与表单类

- `MoneyInput`: 金额输入（两位小数、上限校验）
- `SmsCodeInput`: 验证码输入+倒计时按钮
- `BankCardForm`: 银行卡基础信息录入表单
- `SubmitBar`: 固定底部提交区

### 3.5 通用交互类

- `LoadingOverlay`: 页面级加载
- `ConfirmDialog`: 二次确认弹窗
- `ToastCenter`: 统一轻提示

## 4. MySQL 表结构设计（一期）

> 说明: 按你当前范围，一期不做实名功能，因此不设计实名表；后续可新增 `user_kyc` 相关表并通过外键扩展。

### 4.1 账户与钱包

- `user_account`
  - 作用: 用户基础账户映射（承接 App userId）
  - 关键字段: `id`, `app_user_id`, `mobile`, `status`, `created_at`

- `wallet_account`
  - 作用: 用户余额主账户（人民币，非负）
  - 关键字段: `id`, `user_id`, `balance_cent`, `version`, `updated_at`
  - 约束: `balance_cent >= 0`

- `wallet_ledger`
  - 作用: 资金流水账本（充值/消费/退款/提现）
  - 关键字段: `id`, `user_id`, `biz_type`, `biz_order_no`, `direction`, `amount_cent`, `balance_after_cent`, `created_at`

### 4.2 充值与支付

- `recharge_order`
  - 作用: 充值订单主表
  - 关键字段: `order_no`, `user_id`, `amount_cent`, `status`, `expire_at`, `paid_at`
  - 规则: 单笔 <= 20000.00，支付有效期 15 分钟

- `payment_transaction`
  - 作用: 第三方支付交易记录
  - 关键字段: `biz_order_no`, `channel`, `channel_trade_no`, `status`, `callback_payload`, `paid_at`
  - 说明: 支持未来扩展 JSAPI

### 4.3 提现与银行卡

- `user_bank_card`
  - 作用: 用户绑卡信息
  - 关键字段: `id`, `user_id`, `bank_name`, `card_no_cipher`, `card_no_mask`, `reserved_mobile`, `status`

- `withdraw_order`
  - 作用: 提现申请单
  - 关键字段: `order_no`, `user_id`, `amount_cent`, `status`, `bank_card_id`, `reviewed_by`, `reviewed_at`, `paid_at`
  - 状态: `SUBMITTED/REVIEW_PASS/REVIEW_REJECT/PAYING/PAID/FAILED`

- `payout_transaction`
  - 作用: 打款供应商交互记录
  - 关键字段: `withdraw_order_no`, `provider`, `provider_txn_no`, `status`, `response_payload`

### 4.4 订单域

- `mall_order`
  - 作用: 自营商城订单主表
  - 关键字段: `order_no`, `user_id`, `amount_cent`, `status`, `created_at`
  - 状态枚举: `PENDING_PAY`, `PENDING_SHIP`, `PENDING_RECEIVE`, `COMPLETED`, `REFUND_AFTERSALE`

- `mall_order_status_log`
  - 作用: 订单状态流转日志
  - 关键字段: `order_id`, `from_status`, `to_status`, `changed_at`, `operator`

### 4.5 安全与审计

- `sms_code`
  - 作用: 提现验证码记录
  - 关键字段: `mobile`, `scene`, `code_hash`, `expire_at`, `used_at`, `send_ip`

- `operation_audit_log`
  - 作用: 操作审计日志
  - 关键字段: `user_id`, `action`, `target_type`, `target_id`, `req_id`, `ip`, `ua`, `payload_json`, `created_at`

## 5. 主要关联关系（ER 视角）

- `user_account (1) -> (1) wallet_account`
- `user_account (1) -> (N) wallet_ledger`
- `user_account (1) -> (N) recharge_order`
- `recharge_order (1) -> (N) payment_transaction`
- `user_account (1) -> (N) user_bank_card`
- `user_account (1) -> (N) withdraw_order`
- `withdraw_order (1) -> (N) payout_transaction`
- `user_account (1) -> (N) mall_order`
- `mall_order (1) -> (N) mall_order_status_log`
- `user_account (1) -> (N) operation_audit_log`

