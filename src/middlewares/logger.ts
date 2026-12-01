import type { NextFunction, Request, Response } from "express";
import fs from "fs";
import { env } from "../config/env";

const LOG_FILE = "logger.txt";

// Fixed timezone so logs read the same locally (UTC+6) and on Render (UTC)
const LOG_TIMEZONE = "Asia/Dhaka";

// e.g. "1 Dec 2026, 15:34:01"
const formatTime = (date: Date): string =>
  date.toLocaleString("en-GB", {
    timeZone: LOG_TIMEZONE,
    dateStyle: "medium",
    timeStyle: "medium",
  });

// Logs method, full URL, status code and response time once the response is sent.
// Request bodies are intentionally NOT logged (they can contain passwords).
export const logger = (req: Request, res: Response, next: NextFunction) => {
  const startTime = new Date();
  const startMs = performance.now();

  res.on("finish", () => {
    const durationMs = (performance.now() - startMs).toFixed(1);
    const log = `[${formatTime(startTime)}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${durationMs} ms)`;

    // Console: always (Render only shows stdout)
    console.log(log);

    // File: local only (Render's filesystem is wiped on every deploy/restart)
    if (env.NODE_ENV !== "production") {
      fs.appendFile(LOG_FILE, log + "\n", (err) => {
        if (err) {
          console.error("Failed to write to log file:", err);
        }
      });
    }
  });

  next();
};
