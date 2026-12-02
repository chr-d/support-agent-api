export const refundPolicy = {
  eligibleOrderStatus: "paid",
  fullRefundsOnly: true,
  requiresHumanApproval: true,
  maxRefundsPerRequest: 1,
  retryWithinRunAfterRejectionAllowed: false,
} as const;
