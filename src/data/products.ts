export const product = {
  name: "CloudBox",
  description: "A secure cloud storage subscription service.",
  features: {
    synchronization: "Automatic file synchronization across devices.",
    security: "AES-256 encryption at rest and TLS in transit.",
    sharing: "Share files and folders using secure links.",
    recovery: "Recover deleted files within 30 days.",
    platforms: "Windows, macOS, Linux, Android, iOS and web.",
  },
} as const;

export const plans = [
  {
    name: "Basic",
    storageGB: 100,
    priceCents: 499,
    currency: "EUR",
  },
  {
    name: "Pro",
    storageGB: 1000,
    priceCents: 999,
    currency: "EUR",
  },
  {
    name: "Business",
    storageGB: 5000,
    priceCents: 2499,
    currency: "EUR",
  },
] as const;
