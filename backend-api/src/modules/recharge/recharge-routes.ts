import { Router } from "express";
import { z } from "zod";
import { authMiddleware } from "../auth/auth-middleware.js";
import { getOrCreateAuthContext } from "../auth/auth-service.js";
import {
  createRechargeOrder,
  createWechatPay,
  getRechargeOrderDetail,
  handleWechatPaymentCallback
} from "./recharge-service.js";
import { ok } from "../../shared/types/http.js";

// Router for recharge module.
export const rechargeRouter = Router();

const createOrderSchema = z.object({
  amountYuan: z.number()
});

const createPaySchema = z.object({
  orderNo: z.string().min(1)
});

const callbackSchema = z.object({
  orderNo: z.string().min(1),
  success: z.boolean(),
  channelTradeNo: z.string().optional()
});

// POST /api/v1/recharge/create
// Create recharge order with amount and 15-minute TTL.
rechargeRouter.post("/create", authMiddleware, async (req, res, next) => {
  try {
    const body = createOrderSchema.parse(req.body);
    const auth = req.auth!;
    const context = await getOrCreateAuthContext(auth.appUserId);
    const output = await createRechargeOrder({
      internalUserId: context.internalUserId,
      amountYuan: body.amountYuan
    });
    res.json(ok(output));
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/recharge/pay/wechat
// Generate H5 payment URL for an existing recharge order.
rechargeRouter.post("/pay/wechat", authMiddleware, async (req, res, next) => {
  try {
    const body = createPaySchema.parse(req.body);
    const auth = req.auth!;
    const context = await getOrCreateAuthContext(auth.appUserId);
    const output = await createWechatPay({
      internalUserId: context.internalUserId,
      orderNo: body.orderNo,
      clientIp: req.ip
    });
    res.json(ok(output));
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/recharge/:orderNo
// Query recharge order status for polling.
rechargeRouter.get("/:orderNo", authMiddleware, async (req, res, next) => {
  try {
    const auth = req.auth!;
    const context = await getOrCreateAuthContext(auth.appUserId);
    const output = await getRechargeOrderDetail(context.internalUserId, req.params.orderNo);
    res.json(ok(output));
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/recharge/callback/wechat
// Payment callback endpoint:
// - no auth middleware, called by payment gateway.
// - signature validation should be added in production.
rechargeRouter.post("/callback/wechat", async (req, res, next) => {
  try {
    const body = callbackSchema.parse(req.body);
    const output = await handleWechatPaymentCallback({
      orderNo: body.orderNo,
      success: body.success,
      channelTradeNo: body.channelTradeNo
    });
    res.json(ok(output));
  } catch (error) {
    next(error);
  }
});

