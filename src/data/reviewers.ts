import { prisma } from "../config/database.ts";

export function getReviewer(id: string) {
  return prisma.reviewer.findUnique({
    where: { id },
    select: {
      id: true,
      active: true,
    },
  });
}
