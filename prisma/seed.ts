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

    await tx.reviewer.createMany({
      data: [
        {
          id: "11111111-1111-4111-8111-111111111111",
          name: "Alice Reviewer",
          email: "alice@cloudbox.example",
          active: true,
        },
        {
          id: "22222222-2222-4222-8222-222222222222",
          name: "Bob Reviewer",
          email: "bob@cloudbox.example",
          active: true,
        },
        {
          id: "33333333-3333-4333-8333-333333333333",
          name: "John Reviewer",
          email: "john@cloudbox.example",
          active: false,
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
