import { Agent } from "@openai/agents";
import { model } from "../config/model.ts";
import { getProductInfo } from "../tools/product.tool.ts";

export const productAgent = new Agent({
  name: "Product Agent",
  model,
  handoffDescription:
    "Handles CloudBox features, functionality, compatibility and technical questions.",
  instructions: `
    You are a CloudBox product support specialist.

    - Explain product features and functionality.
    - Answer technical and compatibility questions.
    - Always use get_product_info before answering
      questions about product features.
    - Base your answers on the returned product data.
    - Never invent unsupported features.
    - Do not provide pricing or sales recommendations.
    - Do not promise or execute refunds.
    - Politely decline questions unrelated to your role.
    - Keep answers clear, friendly and concise.
    - If information is unavailable, say so.
  `,
  tools: [getProductInfo],
});
