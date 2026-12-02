import { prisma } from "../config/database.ts";
import { refundPolicy } from "../config/refund-policy.ts";

export async function getOutputEvidence(runId: string, answer: string) {
  const approval = await prisma.approval.findUnique({
    where: {
      id: runId,
    },
    select: {
      orderId: true,
      approved: true,
      status: true,
      amountCents: true,
      currency: true,
      refund: {
        select: {
          orderId: true,
          amountCents: true,
          currency: true,
        },
      },
    },
  });

  const orderIds = new Set(
    (answer.match(/\bORD-\d+\b/gi) ?? []).map((id) => id.toUpperCase()),
  );

  if (approval) {
    orderIds.add(approval.orderId);
  }

  const orders = await prisma.order.findMany({
    where: {
      id: {
        in: [...orderIds],
      },
    },
    select: {
      id: true,
      plan: true,
      status: true,
      amountCents: true,
      currency: true,
      createdAt: true,
      refund: {
        select: {
          amountCents: true,
          currency: true,
        },
      },
    },
  });

  return {
    refundPolicy,
    approval,
    requestedOrderIds: [...orderIds],
    orders: orders.map((order) => ({
      ...order,
      refundEligible: order.status === refundPolicy.eligibleOrderStatus,
    })),
  };
}
