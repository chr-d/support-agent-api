import { run } from "@openai/agents";
import { productAgent } from "../agents/product.agent.ts";

export async function supportService(prompt: string) {
  const result = await run(productAgent, prompt, {
    maxTurns: 5,
  });

  if (typeof result.finalOutput !== "string" || !result.lastAgent) {
    throw new Error("Agent did not return a final answer");
  }

  return {
    status: "completed",
    agent: result.lastAgent.name,
    answer: result.finalOutput,
  };
}
