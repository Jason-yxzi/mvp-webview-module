import { Router } from "express";
import { authMiddleware } from "./auth-middleware.js";
import { getOrCreateAuthContext } from "./auth-service.js";
import { ok } from "../../shared/types/http.js";

// 认证模块路由容器。
export const authRouter = Router();

// 获取当前登录上下文：
// 1) 先通过 authMiddleware 校验并解析 token/userId
// 2) 再获取（不存在则创建）内部用户映射
authRouter.get("/context", authMiddleware, async (req, res, next) => {
  try {
    // auth 字段由 authMiddleware 注入。
    const auth = req.auth!;
    const context = await getOrCreateAuthContext(auth.appUserId);
    res.json(
      ok({
        appUserId: context.userId,
        internalUserId: context.internalUserId,
        mobile: context.mobile,
        status: context.status,
        token: auth.token
      })
    );
  } catch (error) {
    next(error);
  }
});
