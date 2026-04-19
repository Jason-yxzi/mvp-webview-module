
/**
 * 认证中间件（当前文件已被你清空，仅保留说明注释）。
 *
 * 原始设计职责：
 * 1. 从 Header 读取鉴权信息（主通道）：
 *    - Authorization: Bearer <token>
 *    - x-app-user-id: <userId>
 * 2. 从 URL Query 兜底读取 token/userId（仅开发/兜底场景）。
 * 3. 校验失败时抛出 401，由统一错误处理中间件返回标准响应。
 * 4. 校验成功后在 req.auth 注入 appUserId/token，供路由层使用。
 *
 * 与现存代码的关联：
 * - src/modules/auth/auth-routes.ts 依赖该中间件给 req.auth 赋值。
 */
import { NextFunction, Request, Response } from "express";
import { env } from "../../shared/config/env.js";
import { HttpError } from "../../shared/types/http.js";

// 从 Authorization 头提取 Bearer token。
function extractBearerToken(req: Request): string | null {
  const authHeader = req.header("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return null;
}

// 认证中间件（优先级：Header > 自定义 Header > Query 兜底）。
// 说明：
// - 按你的设计，H5 主用 App 注入后通过 Header 透传 token/userId。
// - Query 仅作为兜底，不建议线上长期依赖。
export function authMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const token =
    extractBearerToken(req) ||
    req.header("x-app-token") ||
    (typeof req.query.token === "string" ? req.query.token : null);

  const appUserId =
    req.header("x-app-user-id") ||
    (typeof req.query.userId === "string" ? req.query.userId : null);

  if (!token || !appUserId) {
    throw new HttpError(401, "AUTH_REQUIRED", "Missing token or userId");
  }

  // 本地开发兜底 token，便于联调（生产环境不建议使用）。
  if (env.NODE_ENV !== "production" && token === env.AUTH_FALLBACK_TOKEN) {
    req.auth = { appUserId, token };
    next();
    return;
  }

  // TODO: 这里后续替换为真实 SSO token introspection。
  if (token.length < 10) {
    throw new HttpError(401, "AUTH_INVALID", "Invalid token");
  }

  req.auth = { appUserId, token };
  next();
}
