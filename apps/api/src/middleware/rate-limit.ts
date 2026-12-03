import rateLimit from "express-rate-limit";
import { env } from "../config/env.js";

const commonOptions = {
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  standardHeaders: "draft-8" as const,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMITED",
      message: "Too many requests. Please try again later."
    }
  }
};

export const apiRateLimit = rateLimit({
  ...commonOptions,
  limit: env.RATE_LIMIT_MAX,
  skip: (request) => request.path === "/api/v1/health"
});

export const authRateLimit = rateLimit({
  ...commonOptions,
  limit: env.AUTH_RATE_LIMIT_MAX,
  skipSuccessfulRequests: true
});
