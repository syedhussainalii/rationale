import type { CookieOptions, RequestHandler } from "express";
import { env } from "../../config/env.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { findPublicUserById, login, register } from "./auth.service.js";

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.COOKIE_SECURE,
  sameSite: env.COOKIE_SAME_SITE,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/"
};

function respondWithSession(response: Parameters<RequestHandler>[1], result: Awaited<ReturnType<typeof login>>, statusCode: number): void {
  response.cookie("auth_token", result.token, cookieOptions).status(statusCode).json({
    success: true,
    data: { user: result.user }
  });
}

export const registerController = asyncHandler(async (request, response) => {
  const result = await register(request.body);
  respondWithSession(response, result, 201);
});

export const loginController = asyncHandler(async (request, response) => {
  const result = await login(request.body);
  respondWithSession(response, result, 200);
});

export const logoutController: RequestHandler = (_request, response) => {
  response.clearCookie("auth_token", cookieOptions).status(204).send();
};

export const currentUserController = asyncHandler(async (request, response) => {
  const user = await findPublicUserById(request.auth!.userId);
  response.status(200).json({ success: true, data: { user } });
});
