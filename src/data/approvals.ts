import { prisma } from "../config/database.ts";
type NewApproval = {
  id: string;
  orderId: string;
  serializedState: string;
  amountCents: number;
  currency: string;
};

export function saveApproval(approval: NewApproval) {
  return prisma.approval.create({
    data: {
      ...approval,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });
}

export async function claimApproval(
  id: string,
  approved: boolean,
  reviewerId: string,
) {
  const [approval] = await prisma.approval.updateManyAndReturn({
    where: {
      id,
      status: "pending",
      expiresAt: {
        gt: new Date(),
      },
    },
    data: {
      status: "processing",
      approved,
      reviewerId,
      reviewedAt: new Date(),
    },
  });

  return approval;
}

export function finishApproval(id: string, status: "completed" | "failed") {
  return prisma.approval.update({
    where: {
      id,
      status: "processing",
    },
    data: {
      status,
      finishedAt: new Date(),
    },
  });
}
