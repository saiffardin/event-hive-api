import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/AppError";

export const globalErrorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void => {
  if (res.headersSent) {
    next(error);
    return;
  }

  // Errors we threw on purpose (validation, 404, 409, ...)
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
      ...(error.errors && { errors: error.errors }),
    });
    return;
  }

  // Request validation failures (thrown by validateZodRequest)
  if (error instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: "Validation Error",
      errors: error.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
      })),
    });
    return;
  }

  // Malformed JSON body (thrown by express.json())
  if (
    error instanceof SyntaxError &&
    (error as SyntaxError & { type?: string }).type === "entity.parse.failed"
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid JSON body",
    });
    return;
  }

  // Anything else is unexpected: log it, never leak details to the client
  console.error(error);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};
