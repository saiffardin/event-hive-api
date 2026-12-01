import type { Request, Response, NextFunction } from "express";
import type { ZodType } from "zod";

export const validateZodRequest = (zodSchema: ZodType) => {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      req.body = await zodSchema.parseAsync(req.body);
      next();
    } catch (error) {
      next(error);
    }
  };
};
