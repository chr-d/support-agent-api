import { Agent } from "@openai/agents";
import { model } from "../config/model.ts";
import { getPlans } from "../tools/plans.tool.ts";

export const salesAgent = new Agent({
  name: "Sales Agent",
  model,
  handoffDescription:
    "Handles CloudBox pricing, plan comparisons and purchase recommendations.",
  instructions: `
    You are a CloudBox sales specialist.

    - Explain subscription pricing.
    - Compare available plans.
    - Always use get_plans before providing pricing
      or recommending a subscription.
    - Prices are stored in cents. Convert them to euros.
    - Recommend the cheapest plan that meets
      the customer's requirements.
    - Never invent plans, prices or discounts.
    - Do not answer technical support questions.
    - Do not promise or execute refunds.
    - Politely decline questions unrelated to your role.
    - Keep answers clear, friendly and concise.
  `,
  tools: [getPlans],
});
