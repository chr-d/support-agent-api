import { Agent, handoff } from "@openai/agents";

import { model } from "../config/model.ts";
import { productAgent } from "./product.agent.ts";
import { salesAgent } from "./sales.agent.ts";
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

    Product Agent:
    - Product features and functionality.
    - Technical support and troubleshooting.
    - Device compatibility.
    - File synchronization, encryption and sharing.

    Sales Agent:
    - Subscription pricing.
    - Storage limits.
    - Plan comparisons.
    - Purchase and upgrade recommendations.

    When a request matches both specialists:
    - Choose Sales if the main goal is making a
      purchase or choosing a subscription.
    - Choose Product if the main goal is understanding
      or using a product feature.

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
  ],
});
