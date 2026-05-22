import { BlockFrostAPI } from "@blockfrost/blockfrost-js";
import { prisma } from "../../models/db";
import { updateLinkStatus } from "../payment/paymentLinkService";

let blockfrost: BlockFrostAPI | null = null;

function getBlockfrost(): BlockFrostAPI {
  if (!blockfrost) {
    blockfrost = new BlockFrostAPI({ projectId: process.env.BLOCKFROST_PROJECT_ID! });
  }
  return blockfrost;
}

export async function pollTransactionStatus(
  paymentId: string,
  txHash: string,
  linkId: string,
  attempt = 0
): Promise<void> {
  const maxAttempts = 30;
  const baseDelay = 10_000;

  if (attempt >= maxAttempts) {
    await handleDropped(paymentId, linkId);
    return;
  }

  const delay = attempt < 5 ? baseDelay : baseDelay * Math.min(Math.pow(2, attempt - 5), 6);

  setTimeout(async () => {
    try {
      const bf = getBlockfrost();
      const tx = await bf.txs(txHash);

      if (tx?.block) {
        await prisma.payment.update({
          where: { id: paymentId },
          data: { status: "CONFIRMED", confirmedAt: new Date() },
        });
        await updateLinkStatus(linkId, "CONFIRMED");
        return;
      }
    } catch {
      // tx not found yet or network error — continue polling
    }

    await pollTransactionStatus(paymentId, txHash, linkId, attempt + 1);
  }, delay);
}

async function handleDropped(paymentId: string, linkId: string): Promise<void> {
  await prisma.payment.update({ where: { id: paymentId }, data: { status: "DROPPED" } });
  await updateLinkStatus(linkId, "UNPAID");
}
