import { tool } from "@openai/agents";
import { z } from "zod";
import { refundOrder } from "../data/orders.ts";
import { getRunId } from "../schemas/run-context.schema.ts";

export const processRefund = tool({
  name: "process_refund",

  description: `Record a full refund for an eligible CloudBox order. Requires human approval. 
    Does not provide information about payment methods, settlement or receipt of funds.`,

  parameters: z.object({
    orderId: z.string().describe("The order ID to refund."),
  }),

  needsApproval: true,

  execute: async ({ orderId }, context) => {
    const approvalId = getRunId(context?.context);

    console.log("[TOOL] process_refund executed", {
      orderId,
      approvalId,
    });

    const refund = await refundOrder(orderId, approvalId);

    if (!refund) {
      console.warn(
        `[REFUND] Order unavailable, unauthorized or ineligible: ${orderId}`,
      );

      return {
        success: false,
        message: "Refund could not be processed.",
      };
    }

    console.log("[REFUND] Successfully processed", {
      ...refund,
      approvalId,
    });

    return {
      success: true,
      ...refund,
      message: "Refund processed successfully.",
    };
  },
});
