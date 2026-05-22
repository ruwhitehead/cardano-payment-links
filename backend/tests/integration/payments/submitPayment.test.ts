import request from "supertest";
import { app } from "../../../src/app";
import { prisma } from "../../../src/models/db";
import * as txPoller from "../../../src/services/cardano/txPoller";

jest.mock("../../../src/models/db", () => ({
  prisma: {
    paymentLink: { findUnique: jest.fn() },
    payment: { create: jest.fn() },
    paymentLink_update: jest.fn(),
  },
}));

jest.mock("../../../src/services/cardano/txPoller", () => ({
  pollTransactionStatus: jest.fn(),
}));

jest.mock("../../../src/services/payment/paymentLinkService", () => ({
  ...jest.requireActual("../../../src/services/payment/paymentLinkService"),
  updateLinkStatus: jest.fn(),
}));

const VALID_TX_HASH = "a".repeat(64);

const mockLink = {
  id: "link-id-1",
  token: "validtoken12",
  userId: "user-1",
  receivingAddress: "addr_test1qz2fxv2umyhttkxyxp8x0dlpdt3k6cwng5pxj3jhsydzer3jcu5d8ps7zex2k2xt3uqxgjqnnj83ws8lhrn648jjxtwq2ytjqp",
  amountLovelace: BigInt(2000000),
  memo: null,
  status: "UNPAID",
  expiresAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  payment: null,
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe("POST /api/v1/links/:token/pay", () => {
  it("returns 201 and PENDING status for a valid payment submission", async () => {
    (prisma.paymentLink.findUnique as jest.Mock).mockResolvedValue(mockLink);
    (prisma.payment.create as jest.Mock).mockResolvedValue({
      id: "payment-1",
      linkId: mockLink.id,
      txHash: VALID_TX_HASH,
      status: "SUBMITTED",
      submittedAt: new Date(),
      confirmedAt: null,
    });

    const res = await request(app)
      .post(`/api/v1/links/${mockLink.token}/pay`)
      .send({ tx_hash: VALID_TX_HASH });

    expect(res.status).toBe(201);
    expect(res.body.tx_hash).toBe(VALID_TX_HASH);
    expect(res.body.status).toBe("PENDING");
    expect(txPoller.pollTransactionStatus).toHaveBeenCalledTimes(1);
  });

  it("returns 400 for an invalid tx_hash format", async () => {
    const res = await request(app)
      .post("/api/v1/links/validtoken12/pay")
      .send({ tx_hash: "not-a-valid-hash" });

    expect(res.status).toBe(400);
  });

  it("returns 400 for a tx_hash that is not 64 hex chars", async () => {
    const res = await request(app)
      .post("/api/v1/links/validtoken12/pay")
      .send({ tx_hash: "abc123" });

    expect(res.status).toBe(400);
  });

  it("returns 404 for an unknown token", async () => {
    (prisma.paymentLink.findUnique as jest.Mock).mockResolvedValue(null);

    const res = await request(app)
      .post("/api/v1/links/unknowntoken1/pay")
      .send({ tx_hash: VALID_TX_HASH });

    expect(res.status).toBe(404);
    expect(res.body.error).toBe("LINK_NOT_FOUND");
  });

  it("returns 410 for an already-expired link", async () => {
    (prisma.paymentLink.findUnique as jest.Mock).mockResolvedValue({
      ...mockLink,
      status: "EXPIRED",
    });

    const res = await request(app)
      .post(`/api/v1/links/${mockLink.token}/pay`)
      .send({ tx_hash: VALID_TX_HASH });

    expect(res.status).toBe(410);
    expect(res.body.error).toBe("LINK_EXPIRED");
  });

  it("returns 409 if the link already has a payment", async () => {
    (prisma.paymentLink.findUnique as jest.Mock).mockResolvedValue({
      ...mockLink,
      payment: { id: "existing-payment", txHash: VALID_TX_HASH },
    });

    const res = await request(app)
      .post(`/api/v1/links/${mockLink.token}/pay`)
      .send({ tx_hash: VALID_TX_HASH });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe("ALREADY_PAID");
  });
});
