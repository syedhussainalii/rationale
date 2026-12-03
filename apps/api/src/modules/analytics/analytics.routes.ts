import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { getDashboardAnalyticsController } from "./analytics.controller.js";

export const analyticsRouter = Router();
analyticsRouter.use(authenticate);
analyticsRouter.route("/").get(getDashboardAnalyticsController);