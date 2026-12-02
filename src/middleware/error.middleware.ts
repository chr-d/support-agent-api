import type { ErrorRequestHandler } from "express";
import { STATUS_CODES } from "node:http";
import { ZodError } from "zod";
import {
  InputGuardrailTripwireTriggered,
  OutputGuardrailTripwireTriggered,
} from "@openai/agents";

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

  if (error instanceof InputGuardrailTripwireTriggered) {
    res.status(422).json({
      error:
        "I can only assist with CloudBox-related requests that comply with our support policies.",
    });
    return;
  }

  if (error instanceof OutputGuardrailTripwireTriggered) {
    console.warn("[OUTPUT GUARDRAIL] Response withheld");

    res.status(500).json({
      error: "Unable to provide a verified response.",
      message: "Please check your order status before retrying.",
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
