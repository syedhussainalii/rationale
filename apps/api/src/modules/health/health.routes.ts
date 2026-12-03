import { Router } from "express";
import mongoose from "mongoose";

export const healthRouter = Router();

healthRouter.get("/", (_request, response) => {
  const databaseConnected = mongoose.connection.readyState === mongoose.ConnectionStates.connected;

  response.status(200).json({
    success: true,
    data: {
      status: "ok",
      service: "rationale-api",
      timestamp: new Date().toISOString(),
      database: databaseConnected ? "connected" : "not_configured_or_disconnected"
    }
  });
});
