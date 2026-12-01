import type { RequestHandler } from "express";
import {
  approvalSchema,
  approvalParamsSchema,
} from "../schemas/approval.schema.ts";
import { approvalService } from "../services/support.service.ts";

export const approvalController: RequestHandler = async (req, res) => {
  const { id } = approvalParamsSchema.parse(req.params);
  const { approved } = approvalSchema.parse(req.body);

  const result = await approvalService(id, approved);

  if (!result) {
    res.status(404).json({
      error: "Approval not found",
    });
    return;
  }

  res.status(result.status === "approval_required" ? 202 : 200).json(result);
};
