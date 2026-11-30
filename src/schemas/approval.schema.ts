import { z } from "zod";

export const approvalSchema = z.strictObject({
  approved: z.boolean(),
});

export const approvalParamsSchema = z.object({
  id: z.uuid(),
});

export type ApprovalRequest = z.infer<typeof approvalSchema>;
