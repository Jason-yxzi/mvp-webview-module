import { Router } from "express";
import { z } from "zod";
import { authMiddleware } from "../auth/auth-middleware.js";
import { ok } from "../../shared/types/http.js";
import { sendSmsCode } from "./sms-service.js";

// Router for SMS module.
export const smsRouter = Router();

const sendSchema = z.object({
  mobile: z.string().min(6).max(20),
  scene: z.literal("WITHDRAW")
});

// POST /api/v1/sms/send
// Send verification code for specific business scene.
smsRouter.post("/send", authMiddleware, async (req, res, next) => {
  try {
    const body = sendSchema.parse(req.body);
    const result = await sendSmsCode(body.mobile, body.scene, req.ip);
    res.json(ok(result));
  } catch (error) {
    next(error);
  }
});

