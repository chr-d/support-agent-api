import type { RequestHandler } from "express";
import { supportSchema } from "../schemas/support.schema.ts";
import { supportService } from "../services/support.service.ts";

export const supportController: RequestHandler = async (req, res) => {
  const { prompt } = supportSchema.parse(req.body);

  const result = await supportService(prompt);

  res.status(result.status === "approval_required" ? 202 : 200).json(result);
};
