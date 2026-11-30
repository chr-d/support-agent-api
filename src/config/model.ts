import OpenAI from "openai";
import {
  setDefaultOpenAIClient,
  setOpenAIAPI,
  setTracingDisabled,
} from "@openai/agents";

const apiKey = process.env.ANTHROPIC_API_KEY;

if (!apiKey) {
  throw new Error("ANTHROPIC_API_KEY is missing");
}

setDefaultOpenAIClient(
  new OpenAI({
    apiKey,
    baseURL: "https://api.anthropic.com/v1/",
  }),
);

setOpenAIAPI("chat_completions");
setTracingDisabled(true);

export const model = process.env.LLM_MODEL ?? "claude-haiku-5-5";
