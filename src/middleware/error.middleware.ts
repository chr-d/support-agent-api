import type { ErrorRequestHandler } from "express";
import { STATUS_CODES } from "node:http";
import { ZodError } from "zod";

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      error: "Validation failed",
      details: error.issues,
    });
    return;
  }

  if (
    error instanceof Error &&
    "status" in error &&
    typeof error.status === "number" &&
    Number.isInteger(error.status) &&
    error.status >= 400 &&
    error.status < 500
  ) {
    res.status(error.status).json({
      error: STATUS_CODES[error.status] ?? "Client error",
    });
    return;
  }

  console.error(error);

  res.status(500).json({
    error: "Internal server error",
  });
};
