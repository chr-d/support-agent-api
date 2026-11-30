import type { RequestHandler } from "express";

import {
  approvalSchema,
  approvalParamsSchema,
} from "../schemas/approval.schema.ts";

export const approvalController: RequestHandler = (req, res) => {
  approvalParamsSchema.parse(req.params);
  approvalSchema.parse(req.body);

  res.status(404).json({
    error: "Approval not found",
  });
};
