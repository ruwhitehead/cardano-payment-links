import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../../models/db";
import { getLinkByToken, updateLinkStatus } from "../../services/payment/paymentLinkService";
import { pollTransactionStatus } from "../../services/cardano/txPoller";
import { validate } from "../middleware/validate";
import { AppError } from "../middleware/errorHandler";

export const paymentsRouter = Router();

const submitPaymentSchema = z.object({
  tx_hash: z.string().regex(/^[0-9a-f]{64}$/, "tx_hash must be a 64-character hex string"),
});

paymentsRouter.post(
  "/:token/pay",
  validate(submitPaymentSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const link = await prisma.paymentLink.findUnique({
        where: { token: req.params.token },
        include: { payment: true },
      });

      if (!link) throw new AppError(404, "LINK_NOT_FOUND", "Payment link not found.");

      if (link.status === "EXPIRED") {
        throw new AppError(410, "LINK_EXPIRED", "This payment link has expired.");
      }

      if (link.payment) {
        throw new AppError(409, "ALREADY_PAID", "This payment link already has a submitted payment.");
      }

      if (link.expiresAt && link.expiresAt <= new Date()) {
        await updateLinkStatus(link.id, "EXPIRED");
        throw new AppError(410, "LINK_EXPIRED", "This payment link has expired.");
      }

      const payment = await prisma.payment.create({
        data: { linkId: link.id, txHash: req.body.tx_hash },
      });

      await updateLinkStatus(link.id, "PENDING");
      pollTransactionStatus(payment.id, payment.txHash, link.id);

      res.status(201).json({ tx_hash: payment.txHash, status: "PENDING" });
    } catch (err) {
      next(err);
    }
  }
);

paymentsRouter.get(
  "/:token/status",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const link = await prisma.paymentLink.findUnique({
        where: { token: req.params.token },
        include: { payment: true },
      });

      if (!link) throw new AppError(404, "LINK_NOT_FOUND", "Payment link not found.");

      res.json({
        status: link.status,
        tx_hash: link.payment?.txHash ?? null,
        confirmed_at: link.payment?.confirmedAt?.toISOString() ?? null,
      });
    } catch (err) {
      next(err);
    }
  }
);
