import { prisma } from "../config/database.ts";

export function getOrder(orderId: string) {
  return prisma.order.findUnique({
    where: {
      id: orderId,
    },
  });
}

export async function refundOrder(orderId: string) {
  return prisma.$transaction(async (tx) => {
    const [order] = await tx.order.updateManyAndReturn({
      where: {
        id: orderId,
        status: "paid",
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
      },
      select: {
        orderId: true,
        amountCents: true,
        currency: true,
      },
    });
  });
}
