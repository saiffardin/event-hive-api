import type { Request, Response } from "express";
import { AuthService } from "./auth.service";

const signup = async (req: Request, res: Response): Promise<void> => {
  const user = await AuthService.signup(req.body);

  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: user,
  });
};

const login = async (req: Request, res: Response): Promise<void> => {
  const result = await AuthService.login(req.body);

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: result,
  });
};

export const AuthController = {
  signup,
  login,
};
