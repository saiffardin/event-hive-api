import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import { UserRole } from "../constants/enums";
import type { IJwtPayload } from "../modules/auth/auth.interface";

export const generateToken = (payload: IJwtPayload): string => {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as NonNullable<SignOptions["expiresIn"]>,
  });
};

export const verifyToken = (token: string): IJwtPayload => {
  const decoded = jwt.verify(token, env.JWT_SECRET);

  if (
    typeof decoded !== "object" ||
    typeof decoded.id !== "number" ||
    !Object.values(UserRole).includes(decoded.role)
  ) {
    throw new Error("Invalid token payload");
  }

  return { id: decoded.id, role: decoded.role };
};
