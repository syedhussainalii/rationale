import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { AppError } from "./app-error.js";

export const validateBody = <T>(schema: ZodType<T>): RequestHandler => {
  return (request, _response, next) => {
    const result = schema.safeParse(request.body);

    if (!result.success) {
      next(new AppError(400, "VALIDATION_ERROR", "Request validation failed."));
      return;
    }

    request.body = result.data;
    next();
  };
};

export const validateParams = <T>(schema: ZodType<T>): RequestHandler => {
  return (request, _response, next) => {
    const result = schema.safeParse(request.params);

    if (!result.success) {
      next(new AppError(400, "VALIDATION_ERROR", "Request validation failed."));
      return;
    }

    request.params = result.data as typeof request.params;
    next();
  };
};

export const validateQuery = <T>(schema: ZodType<T>): RequestHandler => {
  return (request, _response, next) => {
    const result = schema.safeParse(request.query);
    if (!result.success) {
      next(new AppError(400, "VALIDATION_ERROR", "Request validation failed."));
      return;
    }
    request.query = result.data as typeof request.query;
    next();
  };
};
