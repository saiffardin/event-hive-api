import { Router } from "express";
import { AuthController } from "./auth.controller";
import { validateZodRequest } from "../../middlewares/validateZodRequest";
import { loginZodSchema, signupZodSchema } from "./auth.validation";

const router = Router();

router.post(
  "/signup",
  validateZodRequest(signupZodSchema),
  AuthController.signup,
);

router.post("/login", validateZodRequest(loginZodSchema), AuthController.login);

export const AuthRoutes = router;
