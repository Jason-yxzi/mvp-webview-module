
/**
 * 全局错误处理中间件（当前文件已被你清空，仅保留说明注释）。
 *
 * 原始设计职责：
 * 1. 统一处理 404 路由未命中。
 * 2. 统一处理业务异常/参数异常/未知异常。
 * 3. 返回标准化响应结构（code/message/data/reqId）。
 *
 * 与现存代码的关联：
 * - src/app.ts 在路由末尾挂载 notFoundHandler 与 errorHandler。
 */
import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { HttpError } from "../types/http.js";

// 未匹配路由统一返回 404。
export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({
    code: "NOT_FOUND",
    message: "Route not found",
    data: null
  });
}

// 全局错误处理中间件：
// - 参数校验错误 -> 400
// - 业务错误 HttpError -> 对应状态码
// - 其他未知错误 -> 500
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      code: "VALIDATION_ERROR",
      message: "Invalid request payload",
      data: err.flatten(),
      reqId: req.reqId
    });
    return;
  }

  if (err instanceof HttpError) {
    res.status(err.statusCode).json({
      code: err.code,
      message: err.message,
      data: err.details ?? null,
      reqId: req.reqId
    });
    return;
  }

  console.error("Unhandled error", err);
  res.status(500).json({
    code: "INTERNAL_ERROR",
    message: "Internal server error",
    data: null,
    reqId: req.reqId
  });
}
