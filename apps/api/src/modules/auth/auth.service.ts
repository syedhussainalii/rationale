import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/app-error.js";
import { User } from "../users/user.model.js";
import type { AuthResult, JwtPayload, PublicUser } from "./auth.types.js";
import type { LoginInput, RegisterInput } from "./auth.validation.js";

const passwordSaltRounds = 12;

function getJwtSecret(): string {
  if (!env.JWT_SECRET) {
    throw new AppError(500, "AUTH_CONFIGURATION_ERROR", "JWT_SECRET is not configured.");
  }

  return env.JWT_SECRET;
}

function toPublicUser(user: { _id: { toString(): string }; name: string; email: string; createdAt: Date }): PublicUser {
  return { id: user._id.toString(), name: user.name, email: user.email, createdAt: user.createdAt };
}

function createToken(user: PublicUser): string {
  return jwt.sign({ email: user.email }, getJwtSecret(), {
    subject: user.id,
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"]
  });
}

export async function register(input: RegisterInput): Promise<AuthResult> {
  const existingUser = await User.exists({ email: input.email });
  if (existingUser) {
    throw new AppError(409, "EMAIL_ALREADY_REGISTERED", "An account already exists for this email address.");
  }

  const passwordHash = await bcrypt.hash(input.password, passwordSaltRounds);
  const user = await User.create({ name: input.name, email: input.email, passwordHash });
  const publicUser = toPublicUser(user);

  return { user: publicUser, token: createToken(publicUser) };
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const user = await User.findOne({ email: input.email }).select("+passwordHash");
  const validPassword = user ? await bcrypt.compare(input.password, user.passwordHash) : false;

  if (!user || !validPassword) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
  }

  const publicUser = toPublicUser(user);
  return { user: publicUser, token: createToken(publicUser) };
}

export async function findPublicUserById(userId: string): Promise<PublicUser> {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError(401, "UNAUTHENTICATED", "Authentication is required.");
  }

  return toPublicUser(user);
}

export function verifyToken(token: string): JwtPayload {
  try {
    const payload = jwt.verify(token, getJwtSecret());
    if (typeof payload === "string" || !payload.sub || typeof payload.email !== "string") {
      throw new Error("Invalid JWT payload.");
    }

    return { sub: payload.sub, email: payload.email };
  } catch {
    throw new AppError(401, "UNAUTHENTICATED", "Authentication is required.");
  }
}
