import type { RequestHandler } from "express";
import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

const unsafeMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Browser requests carrying the session cookie must originate from the trusted
 * frontend. Bearer-token API clients remain usable because they do not rely on
 * the cookie. Requests without an Origin header (such as non-browser tooling)
 * are also allowed and still require authentication where applicable.
 */
export const csrfOriginProtection: RequestHandler = (request, _response, next) => {
  if (!unsafeMethods.has(request.method) || !request.cookies?.auth_token) {
    next();
    return;
  }

  const origin = request.get("origin");
  if (origin && origin !== env.CORS_ORIGIN) {
    next(new AppError(403, "UNTRUSTED_ORIGIN", "This request origin is not allowed."));
    return;
  }

  next();
};
