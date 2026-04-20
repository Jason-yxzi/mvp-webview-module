import { Router } from "express";
import { z } from "zod";
import { authMiddleware } from "../auth/auth-middleware.js";
import { getOrCreateAuthContext } from "../auth/auth-service.js";
import { ok } from "../../shared/types/http.js";
import { bindBankCard, listBankCards, applyWithdraw, listWithdrawOrders, reviewWithdraw } from "./withdraw-service.js";
import { HttpError } from "../../shared/types/http.js";

// Router for withdraw + bank card module.
export const withdrawRouter = Router();

const bindCardSchema = z.object({
  bankName: z.string().min(1),
  cardNo: z.string().min(8),
  reservedMobile: z.string().min(6).max(20)
});

const applySchema = z.object({
  bankCardId: z.number().int().positive(),
  amountYuan: z.number().positive(),
  smsCode: z.string().length(6)
});

const reviewSchema = z.object({
  orderNo: z.string().min(1),
  pass: z.boolean(),
  reason: z.string().optional()
});

// POST /api/v1/withdraw/bankcard/bind
// Bind user bank card.
withdrawRouter.post("/bankcard/bind", authMiddleware, async (req, res, next) => {
  try {
    const body = bindCardSchema.parse(req.body);
    const auth = req.auth!;
    const context = await getOrCreateAuthContext(auth.appUserId);
    const result = await bindBankCard(
      context.internalUserId,
      body.bankName,
      body.cardNo,
      body.reservedMobile
    );
    res.json(ok(result));
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/withdraw/bankcard/list
// Query user bank cards.
withdrawRouter.get("/bankcard/list", authMiddleware, async (req, res, next) => {
  try {
    const auth = req.auth!;
    const context = await getOrCreateAuthContext(auth.appUserId);
    const cards = await listBankCards(context.internalUserId);
    res.json(ok(cards));
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/withdraw/apply
// Submit withdraw application.
withdrawRouter.post("/apply", authMiddleware, async (req, res, next) => {
  try {
    const body = applySchema.parse(req.body);
    const auth = req.auth!;
    const context = await getOrCreateAuthContext(auth.appUserId);
    const result = await applyWithdraw(context.internalUserId, body.bankCardId, body.amountYuan, body.smsCode);
    res.json(ok(result));
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/withdraw/list
// Query user's withdraw records.
withdrawRouter.get("/list", authMiddleware, async (req, res, next) => {
  try {
    const auth = req.auth!;
    const context = await getOrCreateAuthContext(auth.appUserId);
    const result = await listWithdrawOrders(context.internalUserId);
    res.json(ok(result));
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/withdraw/admin/review
// Review withdraw application and trigger payout.
// Note: MVP uses simple admin key auth, replace with real admin auth in production.
withdrawRouter.post("/admin/review", async (req, res, next) => {
  try {
    const adminKey = req.header("x-admin-key");
    if (!adminKey || adminKey !== "mvp-admin-key") {
      throw new HttpError(401, "ADMIN_AUTH_REQUIRED", "Invalid admin key");
    }
    const body = reviewSchema.parse(req.body);
    const result = await reviewWithdraw(body.orderNo, body.pass, "admin", body.reason);
    res.json(ok(result));
  } catch (error) {
    next(error);
  }
});

