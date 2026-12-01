import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";
import { verifyToken } from "../utils/jwtHelpers";
import type { UserRole } from "../constants/enums";

// Accepts both "Bearer <token>" and "<token>" (spec)
const extractToken = (header: string): string => {
  const parts = header.trim().split(/\s+/);

  if (parts.length === 1 && parts[0]) {
    return parts[0];
  }

  if (parts.length === 2 && parts[0]?.toLowerCase() === "bearer" && parts[1]) {
    return parts[1];
  }

  throw new AppError(401, "Malformed authorization header");
};

export const checkAuth = (...allowedRoles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    const bearerToken = req.headers.authorization;

    if (!bearerToken) {
      throw new AppError(401, "Authorization token is missing");
    }

    const token = extractToken(bearerToken);

    try {
      req.user = verifyToken(token);
    } catch {
      throw new AppError(401, "Invalid or expired token");
    }

    if (allowedRoles.length && !allowedRoles.includes(req.user.role)) {
      throw new AppError(
        403,
        "Forbidden: you do not have permission to perform this action",
      );
    }

    next();
  };
};
