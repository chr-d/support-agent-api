import { z } from "zod";

export const supportSchema = z.strictObject({
  prompt: z.string().trim().min(1).max(2000),
});

export type SupportRequest = z.infer<typeof supportSchema>;
