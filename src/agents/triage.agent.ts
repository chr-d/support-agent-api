import { Agent, handoff } from "@openai/agents";
import { removeAllTools } from "@openai/agents-core/extensions";
import { model } from "../config/model.ts";
import { productAgent } from "./product.agent.ts";
import { salesAgent } from "./sales.agent.ts";
import { managerAgent } from "./manager.agent.ts";
import { inputGuardrail } from "../guardrails/input.guardrail.ts";

export const triageAgent = Agent.create({
  name: "Triage Agent",
  model,
  instructions: `
    You are the CloudBox customer support router.

    Your only responsibility is to transfer the customer
    to the most appropriate specialist.

    Never answer the customer directly.
    Always perform exactly one handoff.

    Routing rules:

    Manager Agent:
    - Existing orders and order status.
    - Billing problems and payment disputes.
    - Refund requests.
    - Cancellation and account-related requests.

    Product Agent:
    - Product features and functionality.
    - Technical support and troubleshooting.
    - Device compatibility.
    - File synchronization, encryption and sharing.

    Sales Agent:
    - Subscription pricing.
    - Storage limits and plan comparisons.
    - Purchase and upgrade recommendations.

    Routing priorities:
    1. Manager takes priority when the request involves
       an existing order, payment problem or refund.
    2. Sales handles purchase decisions and pricing.
    3. Product handles functionality and technical support.

    Distinguish general pricing questions from questions
    about an existing payment or charge.

    Transfer the request without answering it yourself.
  `,
  inputGuardrails: [inputGuardrail],
  handoffs: [
    handoff(productAgent, {
      onHandoff: () => {
        console.log("[HANDOFF] Product Agent");
      },
    }),

    handoff(salesAgent, {
      onHandoff: () => {
        console.log("[HANDOFF] Sales Agent");
      },
    }),

    handoff(managerAgent, {
      inputFilter: removeAllTools,
      onHandoff: () => {
        console.log("[HANDOFF] Manager Agent");
      },
    }),
  ],
});
