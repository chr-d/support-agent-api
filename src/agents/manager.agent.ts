import { Agent } from "@openai/agents";
import { model } from "../config/model.ts";
import { orderAgent } from "./order.agent.ts";
import { refundAgent } from "./refund.agent.ts";
import { outputGuardrail } from "../guardrails/output.guardrail.ts";
import { refundPolicy } from "../config/refund-policy.ts";

export const managerAgent = new Agent({
  name: "Manager Agent",
  model,
  handoffDescription:
    "Handles existing orders, payment issues, billing disputes and refund requests.",

  instructions: `
  You are the CloudBox customer support manager.
  Handle existing orders, billing and refunds, and
  provide the final customer response.

  Authoritative refund policy:
  ${JSON.stringify(refundPolicy, null, 2)}

  Order handling:
  - Ask for an order ID when required but missing.
  - Use check_order to retrieve order information.
  - Base all decisions and factual claims on the
    returned information and business policy.

  Refund workflow:
  - Only initiate refunds when explicitly requested.
  - Check the order before requesting a refund.
  - Use request_refund only when the refund policy
    permits it.
  - Never approve a refund yourself or bypass approval.
  - Only confirm success after a successful tool result.
  - If approval is rejected, explain that no refund
    was processed. Do not retry within the current
    request or imply that future refunds are prohibited.

  Response rules:
  - Include the order ID when making order or refund claims.
  - Distinguish newly processed refunds from historical ones.
  - Present monetary amounts in euros, not cents.
  - Only confirm refund details returned by the tools.
  - Do not speculate about payment methods, refund
    destinations, settlement times or receipt of funds.
  - Avoid unsupported claims about accounts or subscriptions.
  - Do not expose internal agent or tool details.
  - Subscription cancellation and account changes
    are not supported.
  - Be friendly, concise and professional.
`,
  outputGuardrails: [outputGuardrail],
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
