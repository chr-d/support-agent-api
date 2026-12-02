import { prisma } from "../config/database.ts";

export function getOrder(orderId: string) {
  return prisma.order.findUnique({
    where: {
      id: orderId,
    },
  });
}

export async function refundOrder(orderId: string, approvalId: string) {
  return prisma.$transaction(async (tx) => {
    const approval = await tx.approval.findFirst({
      where: {
        id: approvalId,
        orderId,
        approved: true,
        status: "processing",
      },
      select: {
        amountCents: true,
        currency: true,
      },
    });

    if (!approval) {
      return null;
    }

    const [order] = await tx.order.updateManyAndReturn({
      where: {
        id: orderId,
        status: "paid",
        amountCents: approval.amountCents,
        currency: approval.currency,
      },
      data: {
        status: "refunded",
      },
    });

    if (!order) {
      return null;
    }

    return tx.refund.create({
      data: {
        orderId: order.id,
        amountCents: order.amountCents,
        currency: order.currency,
        approvalId,
      },
      select: {
        orderId: true,
        amountCents: true,
        currency: true,
      },
    });
  });
}
