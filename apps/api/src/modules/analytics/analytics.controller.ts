import { asyncHandler } from "../../utils/async-handler.js";
import { getDashboardAnalytics } from "./analytics.service.js";

export const getDashboardAnalyticsController = asyncHandler(async (request, response) => {
  const analytics = await getDashboardAnalytics(request.auth!.userId);
  response.status(200).json({ success: true, data: { analytics } });
});