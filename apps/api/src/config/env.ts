import dotenv from "dotenv";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { z } from "zod";

const environmentFileCandidates = [
  resolve(process.cwd(), "../../.env"),
  resolve(process.cwd(), ".env"),
  resolve(process.cwd(), "apps/api/.env")
];
const environmentFile = environmentFileCandidates.find(existsSync);

if (environmentFile) {
  dotenv.config({ path: environmentFile });
}

const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1).optional(),
  CORS_ORIGIN: z.string().url().default("http://localhost:3000"),
  JWT_SECRET: z.string().min(32).optional(),
  JWT_EXPIRES_IN: z.string().default("7d"),
  GEMINI_API_KEY: z.string().optional(),
  COOKIE_SAME_SITE: z.enum(["lax", "none", "strict"]).optional(),
  COOKIE_SECURE: z.enum(["true", "false"]).optional(),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10)
});

const parsedEnvironment = environmentSchema.safeParse(process.env);

if (!parsedEnvironment.success) {
  throw new Error(`Invalid environment configuration: ${parsedEnvironment.error.message}`);
}

const configuredEnvironment = parsedEnvironment.data;

export const env = {
  ...configuredEnvironment,
  COOKIE_SAME_SITE: configuredEnvironment.COOKIE_SAME_SITE ?? (configuredEnvironment.NODE_ENV === "production" ? "none" : "lax"),
  COOKIE_SECURE: configuredEnvironment.COOKIE_SECURE
    ? configuredEnvironment.COOKIE_SECURE === "true"
    : configuredEnvironment.NODE_ENV === "production"
};

if (env.COOKIE_SAME_SITE === "none" && !env.COOKIE_SECURE) {
  throw new Error("COOKIE_SECURE must be true when COOKIE_SAME_SITE is none.");
}
