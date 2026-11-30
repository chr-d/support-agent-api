import { tool } from "@openai/agents";
import { z } from "zod";
import { product } from "../data/products.ts";

export const getProductInfo = tool({
  name: "get_product_info",

  description:
    "Retrieve official CloudBox product information and supported features.",

  parameters: z.object({}),

  execute: async () => {
    console.log("[TOOL] get_product_info executed");

    return product;
  },
});
