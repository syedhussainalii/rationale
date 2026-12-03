import type { RequestHandler } from "express";
import { verifyToken } from "../modules/auth/auth.service.js";
import { AppError } from "../utils/app-error.js";

export const authenticate: RequestHandler = (request, _response, next) => {
  const header = request.headers.authorization;
  const bearerToken = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
  const token = request.cookies?.auth_token ?? bearerToken;

  if (!token) {
    next(new AppError(401, "UNAUTHENTICATED", "Authentication is required."));
    return;
  }

  const payload = verifyToken(token);
  request.auth = { userId: payload.sub, email: payload.email };
  next();
};
