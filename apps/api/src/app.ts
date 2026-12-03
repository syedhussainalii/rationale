import cors from "cors";
import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { csrfOriginProtection } from "./middleware/csrf-origin.js";
import { errorHandler } from "./middleware/error-handler.js";
import { apiRateLimit } from "./middleware/rate-limit.js";
import { healthRouter } from "./modules/health/health.routes.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { projectRouter } from "./modules/projects/project.routes.js";
import { decisionRouter } from "./modules/decisions/decision.routes.js";
import { analyticsRouter } from "./modules/analytics/analytics.routes.js";

export const app = express();

app.set("trust proxy", 1);
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({
  origin: (origin, callback) => callback(null, !origin || origin === env.CORS_ORIGIN),
  credentials: true
}));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(apiRateLimit);
app.use(csrfOriginProtection);
app.use("/api/v1/health", healthRouter);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/projects", projectRouter);
app.use("/api/v1/decisions", decisionRouter);
app.use("/api/v1/analytics", analyticsRouter);
app.use(errorHandler);
