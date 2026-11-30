import type { RequestHandler } from "express";
import { supportSchema } from "../schemas/support.schema.ts";
import { supportService } from "../services/support.service.ts";

export const supportController: RequestHandler = async (req, res) => {
  const { prompt } = supportSchema.parse(req.body);

  const result = await supportService(prompt);

  if (result.status === "approval_required") {
    res.status(202).json(result);
    return;
  }

  res.status(200).json(result);
};
