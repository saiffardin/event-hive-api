import { Router } from "express";
import { AuthController } from "./auth.controller";
import { validateZodRequest } from "../../middlewares/validateZodRequest";
import { signupZodSchema } from "./auth.validation";

const router = Router();

router.post(
  "/signup",
  validateZodRequest(signupZodSchema),
  AuthController.signup,
);

export const AuthRoutes = router;
