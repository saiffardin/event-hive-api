import type { Request, Response } from "express";
import { UserService } from "./user.service.ts";

const getAllUsers = async (req: Request, res: Response): Promise<void> => {
  const users = await UserService.getAllUsers();

  res.status(200).json({
    success: true,
    message: "Users retrieved successfully",
    data: users,
  });
};

export const UserController = {
  getAllUsers,
};
