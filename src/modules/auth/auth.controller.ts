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

export const AuthController = {
  signup,
};
