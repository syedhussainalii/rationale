import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authRateLimit } from "../../middleware/rate-limit.js";
import { validateBody } from "../../utils/validate.js";
import { currentUserController, loginController, logoutController, registerController } from "./auth.controller.js";
import { loginSchema, registerSchema } from "./auth.validation.js";

export const authRouter = Router();

authRouter.post("/register", authRateLimit, validateBody(registerSchema), registerController);
authRouter.post("/login", authRateLimit, validateBody(loginSchema), loginController);
authRouter.post("/logout", logoutController);
authRouter.get("/me", authenticate, currentUserController);
