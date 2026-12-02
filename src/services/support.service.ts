import {
  OutputGuardrailTripwireTriggered,
  run,
  RunState,
} from "@openai/agents";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { getRunId } from "../schemas/run-context.schema.ts";
import { triageAgent } from "../agents/triage.agent.ts";
import { getOrder } from "../data/orders.ts";
import {
  saveApproval,
  claimApproval,
  finishApproval,
} from "../data/approvals.ts";

function runSupportAgent(
  input: string | RunState<unknown, typeof triageAgent>,
) {
  if (typeof input === "string") {
    return run<typeof triageAgent, unknown>(triageAgent, input, {
      maxTurns: 10,
      context: {
        runId: randomUUID(),
      },
    });
  }

  return run<typeof triageAgent, unknown>(triageAgent, input, { maxTurns: 10 });
}

type SupportRun = Awaited<ReturnType<typeof runSupportAgent>>;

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

function getRefundArgs(interruption: SupportRun["interruptions"][number]) {
  const args = z
    .object({
      orderId: z.string(),
    })
    .safeParse(JSON.parse(interruption.arguments ?? "{}"));

  if (!args.success || interruption.name !== "process_refund") {
    throw new Error("Invalid refund approval request");
  }

  return args.data;
}

async function handleResult(result: SupportRun) {
  const interruption = result.interruptions[0];

  if (interruption) {
    if (result.interruptions.length !== 1) {
      throw new Error("Multiple approval requests are not supported");
    }

    const { orderId } = getRefundArgs(interruption);
    const order = await getOrder(orderId);

    if (!order || order.status !== "paid") {
      throw new Error("Order is not eligible for a refund");
    }

    const approval = await saveApproval({
      id: getRunId(result.runContext.context),
      orderId,
      serializedState: result.state.toString(),
      amountCents: order.amountCents,
      currency: order.currency,
    });

    const action = {
      tool: interruption.name,
      agent: interruption.agent.name,
      orderId,
      amountCents: order.amountCents,
      currency: order.currency,
    };

    console.log("\n[APPROVAL] Persisted", {
      approvalId: approval.id,
      ...action,
      expiresAt: approval.expiresAt,
    });

    return {
      status: "approval_required" as const,
      approvalId: approval.id,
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

  const result = await runSupportAgent(prompt);
  const response = await handleResult(result);

  logRun(result, startedAt, "Initial run", prompt);

  return response;
}

export async function approvalService(
  id: string,
  approved: boolean,
  reviewerId: string,
) {
  const startedAt = performance.now();

  const pending = await claimApproval(id, approved, reviewerId);

  if (!pending) {
    console.warn("[APPROVAL] Not found or unavailable", {
      approvalId: id,
      reviewerId,
    });

    return null;
  }

  console.log(`\n[APPROVAL] ${approved ? "Approved" : "Rejected"}`, {
    approvalId: id,
    orderId: pending.orderId,
    reviewerId,
  });

  try {
    const state = await RunState.fromString(
      triageAgent,
      pending.serializedState,
    );

    const interruptions = state.getInterruptions();
    const interruption = interruptions[0];

    if (!interruption || interruptions.length !== 1) {
      throw new Error("Invalid stored interruption");
    }

    const { orderId } = getRefundArgs(interruption);

    if (orderId !== pending.orderId) {
      throw new Error("Stored approval does not match refund");
    }

    if (approved) {
      const order = await getOrder(orderId);

      if (
        !order ||
        order.amountCents !== pending.amountCents ||
        order.currency !== pending.currency
      ) {
        throw new Error("Refund details have changed");
      }

      state.approve(interruption);
    } else {
      state.reject(interruption, {
        alwaysReject: true,
      });
    }

    console.log(`[APPROVAL] Resuming stored run: ${id}`);

    const result = await runSupportAgent(state);

    if (result.interruptions.length > 0) {
      throw new Error("Additional refund requests are not supported");
    }

    const response = await handleResult(result);

    await finishApproval(id, "completed");

    console.log(`[APPROVAL] Completed: ${id}`);

    logRun(result, startedAt, `Resumed run: ${id}`);

    return response;
  } catch (error) {
    if (error instanceof OutputGuardrailTripwireTriggered) {
      console.warn("[APPROVAL] Output blocked", {
        approvalId: id,
        reviewerId,
      });
    } else {
      console.error(
        "[APPROVAL] Resumption failed",
        { approvalId: id, reviewerId },
        error,
      );
    }

    await finishApproval(id, "failed").catch((databaseError) => {
      console.error(
        "[DATABASE] Could not update approval status",
        databaseError,
      );
    });

    throw error;
  }
}
