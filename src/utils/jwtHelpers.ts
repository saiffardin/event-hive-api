import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import type { IJwtPayload } from "../modules/auth/auth.interface";

export const generateToken = (payload: IJwtPayload): string => {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as NonNullable<SignOptions["expiresIn"]>,
  });
};
