export type OrderStatus = "paid" | "refunded" | "unpaid";

export type Order = {
  id: string;
  plan: string;
  amountCents: number;
  currency: string;
  status: OrderStatus;
};

export const orders = new Map<string, Order>([
  [
    "Order-01",
    {
      id: "Order-01",
      plan: "Pro",
      amountCents: 999,
      currency: "EUR",
      status: "paid",
    },
  ],
  [
    "Order-02",
    {
      id: "Order-02",
      plan: "Business",
      amountCents: 2499,
      currency: "EUR",
      status: "paid",
    },
  ],
  [
    "Order-03",
    {
      id: "Order-03",
      plan: "Basic",
      amountCents: 499,
      currency: "EUR",
      status: "refunded",
    },
  ],
  [
    "Order-04",
    {
      id: "Order-04",
      plan: "Pro",
      amountCents: 999,
      currency: "EUR",
      status: "unpaid",
    },
  ],
]);
