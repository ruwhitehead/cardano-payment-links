import { customAlphabet } from "nanoid";
import { prisma } from "../../models/db";
import { isValidMainnetAddress } from "../cardano/addressValidator";
import { AppError } from "../../api/middleware/errorHandler";
import { CreateLinkRequest } from "../../types/api";

const generateToken = customAlphabet("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", 12);

function lovelaceToAda(lovelace: bigint): string {
  const ada = Number(lovelace) / 1_000_000;
  return ada.toFixed(6);
}

export async function createPaymentLink(userId: string, data: CreateLinkRequest, baseUrl: string) {
  if (!isValidMainnetAddress(data.receiving_address)) {
    throw new AppError(400, "INVALID_ADDRESS", "The receiving address is not a valid Cardano mainnet address.");
  }

  if (data.amount_lovelace <= 0) {
    throw new AppError(400, "INVALID_AMOUNT", "Amount must be greater than zero.");
  }

  if (data.memo && data.memo.length > 200) {
    throw new AppError(400, "MEMO_TOO_LONG", "Memo must be 200 characters or fewer.");
  }

  if (data.expires_at) {
    const expiry = new Date(data.expires_at);
    if (isNaN(expiry.getTime()) || expiry <= new Date()) {
      throw new AppError(400, "INVALID_EXPIRY", "Expiry must be a valid date in the future.");
    }
  }

  const token = generateToken();
  const link = await prisma.paymentLink.create({
    data: {
      token,
      userId,
      receivingAddress: data.receiving_address,
      amountLovelace: BigInt(data.amount_lovelace),
      memo: data.memo ?? null,
      expiresAt: data.expires_at ? new Date(data.expires_at) : null,
    },
  });

  return {
    id: link.id,
    token: link.token,
    url: `${baseUrl}/pay/${link.token}`,
    receiving_address: link.receivingAddress,
    amount_lovelace: link.amountLovelace.toString(),
    amount_ada: lovelaceToAda(link.amountLovelace),
    memo: link.memo,
    status: link.status,
    expires_at: link.expiresAt?.toISOString() ?? null,
    created_at: link.createdAt.toISOString(),
  };
}

export async function getLinkByToken(token: string) {
  const link = await prisma.paymentLink.findUnique({
    where: { token },
    include: { payment: true },
  });

  if (!link) throw new AppError(404, "LINK_NOT_FOUND", "Payment link not found.");

  return {
    token: link.token,
    receiving_address: link.receivingAddress,
    amount_lovelace: link.amountLovelace.toString(),
    amount_ada: lovelaceToAda(link.amountLovelace),
    memo: link.memo,
    status: link.status,
    expires_at: link.expiresAt?.toISOString() ?? null,
    tx_hash: link.payment?.txHash ?? null,
    confirmed_at: link.payment?.confirmedAt?.toISOString() ?? null,
  };
}

export async function getUserLinks(userId: string, page: number, limit: number) {
  const [links, total] = await Promise.all([
    prisma.paymentLink.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.paymentLink.count({ where: { userId } }),
  ]);

  return {
    links: links.map((l) => ({
      token: l.token,
      receiving_address: l.receivingAddress,
      amount_lovelace: l.amountLovelace.toString(),
      amount_ada: lovelaceToAda(l.amountLovelace),
      memo: l.memo,
      status: l.status,
      expires_at: l.expiresAt?.toISOString() ?? null,
      created_at: l.createdAt.toISOString(),
    })),
    total,
    page,
    limit,
  };
}

export async function updateLinkStatus(
  linkId: string,
  status: "UNPAID" | "PENDING" | "CONFIRMED" | "EXPIRED"
) {
  return prisma.paymentLink.update({ where: { id: linkId }, data: { status } });
}
