import { prisma } from "../src/config/database.ts";

async function seed() {
  await prisma.$transaction(async (tx) => {
    await tx.order.createMany({
      data: [
        {
          id: "ORD-1001",
          plan: "Pro",
          amountCents: 999,
          currency: "EUR",
          status: "paid",
        },
        {
          id: "ORD-1002",
          plan: "Business",
          amountCents: 2499,
          currency: "EUR",
          status: "paid",
        },
        {
          id: "ORD-1003",
          plan: "Basic",
          amountCents: 499,
          currency: "EUR",
          status: "refunded",
        },
        {
          id: "ORD-1004",
          plan: "Pro",
          amountCents: 999,
          currency: "EUR",
          status: "unpaid",
        },
      ],

      skipDuplicates: true,
    });

    await tx.refund.createMany({
      data: [
        {
          orderId: "ORD-1003",
          amountCents: 499,
          currency: "EUR",
        },
      ],

      skipDuplicates: true,
    });
  });

  console.log("[DATABASE] Seed completed");
}

try {
  await seed();
} catch (error) {
  console.error("[DATABASE] Seed failed", error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
