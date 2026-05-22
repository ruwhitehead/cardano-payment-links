import { Router, Request, Response, NextFunction } from "express";
import { getUserLinks } from "../../services/payment/paymentLinkService";
import { AppError } from "../middleware/errorHandler";

export const historyRouter = Router();

historyRouter.get(
  "/me/links",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) throw new AppError(401, "UNAUTHORIZED", "Authentication required.");

      const page = Math.max(1, Number(req.query.page ?? 1));
      const limit = Math.min(100, Math.max(1, Number(req.query.limit ?? 20)));

      const result = await getUserLinks(userId, page, limit);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }
);
