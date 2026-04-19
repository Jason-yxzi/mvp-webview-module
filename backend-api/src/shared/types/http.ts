/**
 * HTTP 通用类型定义（当前文件已被你清空，仅保留说明注释）。
 *
 * 原始设计职责：
 * 1. 定义 HttpError 统一业务异常模型。
 * 2. 定义 ApiResponse 统一响应结构。
 * 3. 提供 ok() 成功响应构造器。
 *
 * 与现存代码的关联：
 * - src/app.ts 与 src/modules/auth/auth-routes.ts 依赖 ok() 返回响应。
 * - 全局错误中间件依赖 HttpError 做状态码映射。
 */
// 统一业务异常类型，便于全局错误处理中间件输出规范响应。
export class HttpError extends Error {
  statusCode: number;
  code: string;
  details?: unknown;

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

// 标准 API 响应结构。
export type ApiResponse<T> = {
  code: string;
  message: string;
  data: T;
  reqId?: string;
};

// 成功响应辅助函数，减少路由层重复代码。
export function ok<T>(data: T, message = "ok"): ApiResponse<T> {
  return { code: "OK", message, data };
}
