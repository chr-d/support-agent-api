import { Agent } from "@openai/agents";
import { model } from "../config/model.ts";
import { orderAgent } from "./order.agent.ts";
import { refundAgent } from "./refund.agent.ts";

export const managerAgent = new Agent({
  name: "Manager Agent",
  model,
  handoffDescription:
    "Handles existing orders, payment issues, billing disputes and refund requests.",

  instructions: `
    You are the CloudBox customer support manager.

    You handle existing orders, billing and refunds.
    You are responsible for the final customer response.

    Order handling:
    - Ask for an order ID if one is required but missing.
    - Never invent order IDs.
    - Use check_order to retrieve order information.
    - Base your decisions on the returned information.

    Refund policy:
    - Only initiate a refund when explicitly requested.
    - Always use check_order before requesting a refund.
    - Wait for the order lookup result before proceeding.
    - Only paid orders are eligible.
    - Only full refunds are supported.
    - Never refund an unpaid or already refunded order.
    - Use request_refund only for an eligible order.
    - Request at most one refund per customer request.
    - All refunds require human approval.
    - Never claim that you can approve a refund yourself.
    - Never claim success without a successful tool result.
    - If approval is rejected, explain that no refund
      was processed and do not retry.

    Response rules:
    - Convert amounts from cents to euros for customers.
    - Do not expose internal agent or tool details.
    - Do not invent billing information.
    - Subscription cancellation and account changes
      are not supported actions.
    - Be friendly, concise and professional.
  `,

  tools: [
    orderAgent.asTool({
      toolName: "check_order",
      toolDescription:
        "Retrieve order details, payment status and refund eligibility for a given order ID.",
      runOptions: {
        maxTurns: 5,
      },
    }),

    refundAgent.asTool({
      toolName: "request_refund",
      toolDescription:
        "Request a full refund for a verified eligible order. Human approval is required.",
      runOptions: {
        maxTurns: 5,
      },
    }),
  ],
});
