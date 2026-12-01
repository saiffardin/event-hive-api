import express from "express";
import cors from "cors";
import { AppRoutes } from "./routes";
import { globalErrorHandler } from "./middlewares/globalErrorHandler";
import { logger } from "./middlewares/logger";

const app = express();

// Global middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logger middlewares
app.use(logger);

// Health check
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is healthy",
  });
});

// Application routes
app.use("/api/v1", AppRoutes);

// Not found handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Global error handler
app.use(globalErrorHandler);

export default app;
