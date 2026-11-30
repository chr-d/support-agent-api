import { tool } from "@openai/agents";
import { z } from "zod";
import { orders } from "../data/orders.ts";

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

    const order = orders.get(orderId);

    if (!order) {
      return {
        success: false,
        message: "Order not found.",
      };
    }

    if (order.status !== "paid") {
      return {
        success: false,
        message: "Order is not eligible for a refund.",
      };
    }

    orders.set(orderId, {
      ...order,
      status: "refunded",
    });

    console.log(`[REFUND] Successfully refunded ${orderId}`);

    return {
      success: true,
      orderId,
      amountCents: order.amountCents,
      currency: order.currency,
      message: "Refund processed successfully.",
    };
  },
});
