import { tool } from "@openai/agents";
import { z } from "zod";
import { plans } from "../data/products.ts";

export const getPlans = tool({
  name: "get_plans",

  description:
    "Retrieve CloudBox subscription plans, storage limits and monthly prices.",

  parameters: z.object({
    plan: z
      .enum(["Basic", "Pro", "Business", "all"])
      .describe("The requested plan, or 'all' to compare plans."),
  }),

  execute: async ({ plan }) => {
    console.log(`[TOOL] get_plans executed: ${plan}`);

    if (plan === "all") {
      return plans;
    }

    return plans.filter((item) => item.name === plan);
  },
});
