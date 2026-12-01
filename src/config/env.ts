import dotenv from "dotenv";
import path from "path";

dotenv.config({
  path: path.join(process.cwd(), ".env"),
});

const required = (key: string): string => {
  const value = process.env[key];

  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }

  return value;
};

export const env = {
  PORT: Number(process.env.PORT ?? 5000),
  NODE_ENV: process.env.NODE_ENV ?? "development",
  CONNECTION_STRING: required("DATABASE_URL"),
  // JWT_SECRET: required("JWT_SECRET"),
  // JWT_EXPIRES_IN: required("JWT_EXPIRES_IN"),
};
