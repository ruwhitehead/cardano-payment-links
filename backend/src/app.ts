import "dotenv/config";
import express from "express";
import cors from "cors";
import { requestLogger } from "./api/middleware/requestLogger";
import { errorHandler } from "./api/middleware/errorHandler";
import { linksRouter } from "./api/links";
import { paymentsRouter } from "./api/payments";
import { historyRouter } from "./api/history";

const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL ?? "http://localhost:3001" }));
app.use(express.json());
app.use(requestLogger);

app.use("/api/v1/links", linksRouter);
app.use("/api/v1/links", paymentsRouter);
app.use("/api/v1/creators", historyRouter);

app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.use(errorHandler);

const port = Number(process.env.BACKEND_PORT ?? 4000);
app.listen(port, () => console.log(`Backend listening on port ${port}`));

export { app };
