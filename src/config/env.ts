import "dotenv/config";

export const env = {
  PORT: Number(process.env.PORT ?? 5000),
  NODE_ENV: process.env.NODE_ENV ?? "development",
  CONNECTION_STRING: process.env.DATABASE_URL ?? "CONNECTION_STRING missing",
};
