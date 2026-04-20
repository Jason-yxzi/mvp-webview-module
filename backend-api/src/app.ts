import express from "express";
import { requestContext } from "./shared/middleware/request-context.js";
import { errorHandler, notFoundHandler } from "./shared/middleware/error-handler.js";
import { authRouter } from "./modules/auth/auth-routes.js";
import { meRouter } from "./modules/me/me-routes.js";
import { rechargeRouter } from "./modules/recharge/recharge-routes.js";
import { smsRouter } from "./modules/sms/sms-routes.js";
import { withdrawRouter } from "./modules/withdraw/withdraw-routes.js";
import { ok } from "./shared/types/http.js";

// 创建并配置后端 API 应用实例。
// 当前一期仅挂载认证模块路由，其他业务模块后续接入。
export function createApp() {
  const app = express();
  // 解析 JSON 请求体。
  app.use(express.json());
  // 注入请求上下文（如 reqId）。
  app.use(requestContext);

  // 健康检查接口，供部署探活和联调排查使用。
  app.get("/healthz", (_req, res) => {
    res.json(ok({ status: "UP" }));
  });

  // 挂载认证模块路由：/api/v1/auth/*
  app.use("/api/v1/auth", authRouter);
  // 挂载“我的首页”模块路由：/api/v1/me/*
  app.use("/api/v1/me", meRouter);
  // 挂载充值模块路由：/api/v1/recharge/*
  app.use("/api/v1/recharge", rechargeRouter);
  // 挂载短信模块路由：/api/v1/sms/*
  app.use("/api/v1/sms", smsRouter);
  // 挂载提现模块路由：/api/v1/withdraw/*
  app.use("/api/v1/withdraw", withdrawRouter);

  // 兜底 404 与统一异常处理。
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
