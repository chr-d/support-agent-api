import type { RequestHandler } from "express";
import {
  approvalSchema,
  approvalParamsSchema,
} from "../schemas/approval.schema.ts";
import { approvalService } from "../services/support.service.ts";

export const approvalController: RequestHandler = async (req, res) => {
  const { id } = approvalParamsSchema.parse(req.params);
  const { approved } = approvalSchema.parse(req.body);

  const reviewerId: unknown = res.locals.reviewerId;

  if (typeof reviewerId !== "string") {
    throw new Error("Missing authenticated reviewer");
  }

  const result = await approvalService(id, approved, reviewerId);

  if (!result) {
    res.status(404).json({
      error: "Approval not found",
    });

    return;
  }

  res.status(result.status === "approval_required" ? 202 : 200).json(result);
};
