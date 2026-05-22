import { prisma } from "../../models/db";

export async function expireOverdueLinks(): Promise<number> {
  const result = await prisma.paymentLink.updateMany({
    where: {
      status: { in: ["UNPAID", "PENDING"] },
      expiresAt: { lte: new Date() },
    },
    data: { status: "EXPIRED" },
  });
  return result.count;
}

export function startExpiryJob(intervalMs = 60_000): NodeJS.Timeout {
  return setInterval(async () => {
    try {
      const count = await expireOverdueLinks();
      if (count > 0) console.log(`Expired ${count} overdue payment links.`);
    } catch (err) {
      console.error("Expiry job error:", err);
    }
  }, intervalMs);
}
