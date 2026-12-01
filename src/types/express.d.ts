import type { IJwtPayload } from "../modules/auth/auth.interface";

// Adds req.user (set by the auth middleware) to Express's Request type
declare global {
  namespace Express {
    interface Request {
      user?: IJwtPayload;
    }
  }
}

export {};
