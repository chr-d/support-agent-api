import { tool } from "@openai/agents";
import { z } from "zod";
import { refundOrder } from "../data/orders.ts";

export const processRefund = tool({
  name: "process_refund",

  description:
    "Process a full refund for an eligible CloudBox order. Requires human approval.",

  parameters: z.object({
    orderId: z.string().describe("The order ID to refund."),
  }),

  needsApproval: true,

  execute: async ({ orderId }) => {
    console.log(`[TOOL] process_refund executed: ${orderId}`);

    const refund = await refundOrder(orderId);

    if (!refund) {
      console.warn(`[REFUND] Order unavailable or ineligible: ${orderId}`);

      return {
        success: false,
        message: "Order not found or not eligible for a refund.",
      };
    }

    console.log("[REFUND] Successfully processed", refund);

    return {
      success: true,
      ...refund,
      message: "Refund processed successfully.",
    };
  },
});
