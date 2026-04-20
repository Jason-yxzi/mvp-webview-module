import { Router } from "express";
import { authMiddleware } from "../auth/auth-middleware.js";
import { getOrCreateAuthContext } from "../auth/auth-service.js";
import { getMeSummaryByAppUserId } from "./me-service.js";
import { ok } from "../../shared/types/http.js";

// Router for "My Page" module.
export const meRouter = Router();

// GET /api/v1/me/summary
// Returns profile + wallet balance + order status count.
meRouter.get("/summary", authMiddleware, async (req, res, next) => {
  try {
    const auth = req.auth!;
    // Reuse auth module behavior: ensure user mapping exists.
    await getOrCreateAuthContext(auth.appUserId);
    const summary = await getMeSummaryByAppUserId(auth.appUserId);
    res.json(ok(summary));
  } catch (error) {
    next(error);
  }
});

