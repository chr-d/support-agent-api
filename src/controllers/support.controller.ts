import type { RequestHandler } from "express";
import { supportSchema } from "../schemas/support.schema.ts";

export const supportController: RequestHandler = (req, res) => {
  const { prompt } = supportSchema.parse(req.body);

  res.status(200).json({
    status: "completed",
    agent: "Test Agent",
    answer: `You asked: ${prompt}`,
  });
};
