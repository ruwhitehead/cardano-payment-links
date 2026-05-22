import request from "supertest";
import { app } from "../../../src/app";
import { prisma } from "../../../src/models/db";

jest.mock("../../../src/models/db", () => ({
  prisma: {
    paymentLink: { findUnique: jest.fn(), update: jest.fn() },
    payment: { create: jest.fn() },
  },
}));

jest.mock("../../../src/services/payment/paymentLinkService", () => ({
  ...jest.requireActual("../../../src/services/payment/paymentLinkService"),
  updateLinkStatus: jest.fn(),
}));

const VALID_TX_HASH = "c".repeat(64);

beforeEach(() => {
  jest.clearAllMocks();
});

describe("Expired link — POST /api/v1/links/:token/pay", () => {
  it("returns 410 when link status is already EXPIRED", async () => {
    (prisma.paymentLink.findUnique as jest.Mock).mockResolvedValue({
      id: "link-1",
      token: "expiredtoken",
      status: "EXPIRED",
      expiresAt: new Date(Date.now() - 1000),
      payment: null,
    });

    const res = await request(app)
      .post("/api/v1/links/expiredtoken/pay")
      .send({ tx_hash: VALID_TX_HASH });

    expect(res.status).toBe(410);
    expect(res.body.error).toBe("LINK_EXPIRED");
  });

  it("returns 410 and transitions to EXPIRED when expiresAt has passed", async () => {
    (prisma.paymentLink.findUnique as jest.Mock).mockResolvedValue({
      id: "link-1",
      token: "almostexpired",
      status: "UNPAID",
      expiresAt: new Date(Date.now() - 5000), // expired 5 seconds ago
      payment: null,
    });

    const res = await request(app)
      .post("/api/v1/links/almostexpired/pay")
      .send({ tx_hash: VALID_TX_HASH });

    expect(res.status).toBe(410);
    expect(res.body.error).toBe("LINK_EXPIRED");
  });

  it("accepts payment when expiresAt is in the future", async () => {
    (prisma.paymentLink.findUnique as jest.Mock).mockResolvedValue({
      id: "link-1",
      token: "notexpired1",
      status: "UNPAID",
      expiresAt: new Date(Date.now() + 60_000), // expires in 60s
      payment: null,
    });
    (prisma.payment.create as jest.Mock).mockResolvedValue({
      id: "payment-1",
      linkId: "link-1",
      txHash: VALID_TX_HASH,
      status: "SUBMITTED",
      submittedAt: new Date(),
      confirmedAt: null,
    });

    const res = await request(app)
      .post("/api/v1/links/notexpired1/pay")
      .send({ tx_hash: VALID_TX_HASH });

    expect(res.status).toBe(201);
  });

  it("accepts payment when no expiry is set", async () => {
    (prisma.paymentLink.findUnique as jest.Mock).mockResolvedValue({
      id: "link-2",
      token: "noexpiryyyy",
      status: "UNPAID",
      expiresAt: null,
      payment: null,
    });
    (prisma.payment.create as jest.Mock).mockResolvedValue({
      id: "payment-2",
      linkId: "link-2",
      txHash: VALID_TX_HASH,
      status: "SUBMITTED",
      submittedAt: new Date(),
      confirmedAt: null,
    });

    const res = await request(app)
      .post("/api/v1/links/noexpiryyyy/pay")
      .send({ tx_hash: VALID_TX_HASH });

    expect(res.status).toBe(201);
  });
});
