import { run } from "@openai/agents";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { triageAgent } from "../agents/triage.agent.ts";
import { orders } from "../data/orders.ts";

function startRun(prompt: string) {
  return run(triageAgent, prompt, { maxTurns: 10 });
}

type SupportRun = Awaited<ReturnType<typeof startRun>>;

const pendingApprovals = new Map<string, SupportRun>();

function logRun(
  result: SupportRun,
  startedAt: number,
  phase: string,
  prompt?: string,
  previousResponseCount = 0,
) {
  if (process.env.NODE_ENV !== "development") {
    return;
  }

  const responses = result.rawResponses.slice(previousResponseCount);

  const usage = result.state.usage;

  console.log(`\n[RUN SUMMARY] ${phase}`);

  console.table({
    status: result.interruptions.length ? "approval_required" : "completed",
    agent: result.lastAgent?.name,
    totalRequests: usage.requests,
    visibleResponses: result.rawResponses.length,
    newResponses: responses.length,
    totalInputTokens: usage.inputTokens,
    totalOutputTokens: usage.outputTokens,
    totalTokens: usage.totalTokens,
    phaseDurationMs: Math.round(performance.now() - startedAt),
    interruptions: result.interruptions.length,
    pendingApprovals: pendingApprovals.size,
  });

  console.log("\n[MODEL RESPONSES]");

  console.table(
    responses.map((response, index) => ({
      request: previousResponseCount + index + 1,
      action: response.output
        .map((item) => (item.type === "function_call" ? item.name : item.type))
        .join(", "),
      inputTokens: response.usage.inputTokens,
      outputTokens: response.usage.outputTokens,
      totalTokens: response.usage.totalTokens,
    })),
  );

  if (prompt !== undefined) {
    console.log("Input:", prompt);
  }

  if (result.interruptions.length === 0) {
    console.log("Output:", result.finalOutput);
  }

  if (result.interruptions.length > 0) {
    console.log("\n[INTERRUPTIONS]");

    console.table(
      result.interruptions.map((interruption) => ({
        agent: interruption.agent.name,
        tool: interruption.name,
        arguments: interruption.arguments,
      })),
    );
  }

  if (process.env.DEBUG_RAW_RESPONSES === "true") {
    console.log("\n[RAW RESPONSES]");

    console.dir(responses, {
      depth: null,
      colors: true,
    });
  }
}

function handleResult(result: SupportRun) {
  const interruption = result.interruptions[0];

  if (interruption) {
    const args = z
      .object({
        orderId: z.string(),
      })
      .safeParse(JSON.parse(interruption.arguments ?? "{}"));

    if (!args.success || interruption.name !== "process_refund") {
      throw new Error("Invalid refund approval request");
    }

    const order = orders.get(args.data.orderId);

    if (!order) {
      throw new Error("Order not found");
    }

    const approvalId = randomUUID();

    pendingApprovals.set(approvalId, result);

    const action = {
      tool: interruption.name,
      agent: interruption.agent.name,
      orderId: order.id,
      amountCents: order.amountCents,
      currency: order.currency,
    };

    console.log("\n[APPROVAL] Created", {
      approvalId,
      ...action,
      pendingApprovals: pendingApprovals.size,
    });

    return {
      status: "approval_required" as const,
      approvalId,
      action,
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

export async function supportService(prompt: string) {
  const startedAt = performance.now();

  const result = await startRun(prompt);
  const response = handleResult(result);

  logRun(result, startedAt, "Initial run", prompt);

  return response;
}

export async function approvalService(id: string, approved: boolean) {
  const pending = pendingApprovals.get(id);
  const interruption = pending?.interruptions[0];

  if (!pending || !interruption) {
    console.warn(`[APPROVAL] Not found: ${id}`);
    return null;
  }

  pendingApprovals.delete(id);

  const startedAt = performance.now();
  const state = pending.state;

  if (approved) {
    state.approve(interruption);
  } else {
    state.reject(interruption, { alwaysReject: true });
  }

  console.log(`\n[APPROVAL] ${approved ? "Approved" : "Rejected"}`, {
    approvalId: id,
    tool: interruption.name,
    agent: interruption.agent.name,
    pendingApprovals: pendingApprovals.size,
  });

  const previousResponseCount = pending.rawResponses.length;

  const result = await run(triageAgent, state, {
    maxTurns: 10,
  });

  const response = handleResult(result);

  logRun(
    result,
    startedAt,
    `Resumed run: ${id}`,
    undefined,
    previousResponseCount,
  );

  return response;
}
