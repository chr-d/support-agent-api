import { run } from "@openai/agents";
import { triageAgent } from "../agents/triage.agent.ts";

export async function supportService(prompt: string) {
  const startedAt = performance.now();

  const result = await run(triageAgent, prompt, {
    maxTurns: 10,
  });

  if (process.env.NODE_ENV === "development") {
    const usage = result.state.usage;

    console.log("\n[RUN SUMMARY]");

    console.table({
      agent: result.lastAgent?.name,
      requests: usage.requests,
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      totalTokens: usage.totalTokens,
      durationMs: Math.round(performance.now() - startedAt),
    });

    console.table(
      result.rawResponses.map((response, index) => ({
        request: index + 1,
        inputTokens: response.usage.inputTokens,
        outputTokens: response.usage.outputTokens,
        totalTokens: response.usage.totalTokens,
      })),
    );

    console.log("Input:", prompt);
    console.log("Output:", result.finalOutput);

    console.dir(result.rawResponses, {
      depth: null,
      colors: true,
    });
  }

  if (result.interruptions.length > 0) {
    console.log("[APPROVAL] Refund approval required");

    return {
      status: "approval_required" as const,
      action: "process_refund",
      message: "This refund requires human approval.",
    };
  }

  if (typeof result.finalOutput !== "string" || !result.lastAgent) {
    throw new Error("Agent did not return a final answer");
  }

  if (result.lastAgent === triageAgent) {
    throw new Error("Triage agent did not perform a handoff");
  }

  return {
    status: "completed" as const,
    agent: result.lastAgent.name,
    answer: result.finalOutput,
  };
}
