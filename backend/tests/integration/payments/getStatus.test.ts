import request from "supertest";
import { app } from "../../../src/app";
import { prisma } from "../../../src/models/db";

jest.mock("../../../src/models/db", () => ({
  prisma: {
    paymentLink: { findUnique: jest.fn() },
  },
}));

const VALID_TX_HASH = "b".repeat(64);

beforeEach(() => {
  jest.clearAllMocks();
});

describe("GET /api/v1/links/:token/status", () => {
  it("returns UNPAID with no tx_hash for an unpaid link", async () => {
    (prisma.paymentLink.findUnique as jest.Mock).mockResolvedValue({
      id: "link-1",
      token: "validtoken12",
      status: "UNPAID",
      payment: null,
    });

    const res = await request(app).get("/api/v1/links/validtoken12/status");

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("UNPAID");
    expect(res.body.tx_hash).toBeNull();
    expect(res.body.confirmed_at).toBeNull();
  });

  it("returns PENDING with tx_hash for a pending link", async () => {
    (prisma.paymentLink.findUnique as jest.Mock).mockResolvedValue({
      id: "link-1",
      token: "validtoken12",
      status: "PENDING",
      payment: {
        txHash: VALID_TX_HASH,
        confirmedAt: null,
      },
    });

    const res = await request(app).get("/api/v1/links/validtoken12/status");

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("PENDING");
    expect(res.body.tx_hash).toBe(VALID_TX_HASH);
    expect(res.body.confirmed_at).toBeNull();
  });

  it("returns CONFIRMED with tx_hash and confirmed_at for a confirmed link", async () => {
    const confirmedAt = new Date("2026-05-22T10:00:00Z");
    (prisma.paymentLink.findUnique as jest.Mock).mockResolvedValue({
      id: "link-1",
      token: "validtoken12",
      status: "CONFIRMED",
      payment: {
        txHash: VALID_TX_HASH,
        confirmedAt,
      },
    });

    const res = await request(app).get("/api/v1/links/validtoken12/status");

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("CONFIRMED");
    expect(res.body.tx_hash).toBe(VALID_TX_HASH);
    expect(res.body.confirmed_at).toBe(confirmedAt.toISOString());
  });

  it("returns EXPIRED status for an expired link", async () => {
    (prisma.paymentLink.findUnique as jest.Mock).mockResolvedValue({
      id: "link-1",
      token: "validtoken12",
      status: "EXPIRED",
      payment: null,
    });

    const res = await request(app).get("/api/v1/links/validtoken12/status");

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("EXPIRED");
  });

  it("returns 404 for an unknown token", async () => {
    (prisma.paymentLink.findUnique as jest.Mock).mockResolvedValue(null);

    const res = await request(app).get("/api/v1/links/unknowntoken1/status");

    expect(res.status).toBe(404);
    expect(res.body.error).toBe("LINK_NOT_FOUND");
  });
});
