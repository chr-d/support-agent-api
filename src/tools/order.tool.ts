import { tool } from "@openai/agents";
import { z } from "zod";
import { orders } from "../data/orders.ts";

export const lookupOrder = tool({
  name: "lookup_order",

  description:
    "Look up a CloudBox order by its ID and determine refund eligibility.",

  parameters: z.object({
    orderId: z.string().describe("The order ID, for example Order-01."),
  }),

  execute: async ({ orderId }) => {
    console.log(`[TOOL] lookup_order executed: ${orderId}`);

    const order = orders.get(orderId);

    if (!order) {
      return {
        found: false,
        message: "Order not found.",
      };
    }

    return {
      found: true,
      order,
      refundEligible: order.status === "paid",
    };
  },
});
