import { z } from "zod";

export const runContextSchema = z.object({
  runId: z.uuid(),
});

export type SupportContext = z.infer<typeof runContextSchema>;

export function getRunId(context: unknown) {
  const parsed = runContextSchema.safeParse(context);

  if (!parsed.success) {
    throw new Error("Invalid support run context");
  }

  return parsed.data.runId;
}
