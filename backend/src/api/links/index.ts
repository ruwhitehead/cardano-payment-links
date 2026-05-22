import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { createPaymentLink, getLinkByToken } from "../../services/payment/paymentLinkService";
import { validate } from "../middleware/validate";
import { AppError } from "../middleware/errorHandler";

export const linksRouter = Router();

const createLinkSchema = z.object({
  receiving_address: z.string().min(1),
  amount_lovelace: z.number().int().positive(),
  memo: z.string().max(200).optional(),
  expires_at: z.string().datetime().optional(),
});

linksRouter.post(
  "/",
  validate(createLinkSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Auth: NextAuth session forwards the user ID via this header from the frontend
      const userId = req.headers["x-user-id"] as string;
      if (!userId) throw new AppError(401, "UNAUTHORIZED", "Authentication required.");

      const baseUrl = `${req.protocol}://${req.get("host")}`.replace(":4000", ":3001");
      const link = await createPaymentLink(userId, req.body, baseUrl);
      res.status(201).json(link);
    } catch (err) {
      next(err);
    }
  }
);

linksRouter.get(
  "/:token",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const link = await getLinkByToken(req.params.token);
      res.json(link);
    } catch (err) {
      next(err);
    }
  }
);
