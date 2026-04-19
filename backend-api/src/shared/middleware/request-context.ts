/**
 * 请求上下文中间件（当前文件已被你清空，仅保留说明注释）。
 *
 * 原始设计职责：
 * 1. 为每个请求生成/透传 reqId。
 * 2. 将 reqId 写入响应头，便于链路追踪。
 *
 * 与现存代码的关联：
 * - src/app.ts 在全局中间件链中调用 requestContext。
 */
import { NextFunction, Request, Response } from "express";
import crypto from "node:crypto";

declare global {
  namespace Express {
    interface Request {
      // 全链路请求 ID，用于日志关联与问题排查。
      reqId?: string;
      // 认证中间件注入的当前用户上下文。
      auth?: {
        appUserId: string;
        token: string;
      };
    }
  }
}

// 请求上下文中间件：
// 1) 读取上游传入的 x-request-id
// 2) 若不存在则生成 UUID
// 3) 写回响应头，方便前后端联调追踪
export function requestContext(req: Request, res: Response, next: NextFunction): void {
  const reqId = req.header("x-request-id") || crypto.randomUUID();
  req.reqId = reqId;
  res.setHeader("x-request-id", reqId);
  next();
}
