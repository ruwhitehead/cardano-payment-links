/**
 * T020 — Integration tests for POST /api/v1/links
 *
 * Uses supertest against the real Express app.
 * Mocks prisma (no real DB) and isValidMainnetAddress.
 */

// Must be mocked before app is imported so the module cache uses the mock.
jest.mock("../../../src/models/db", () => ({
  prisma: {
    paymentLink: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
    },
  },
}));

jest.mock("../../../src/services/cardano/addressValidator", () => ({
  isValidMainnetAddress: jest.fn(),
}));

import request from "supertest";
import { app } from "../../../src/app";
import { prisma } from "../../../src/models/db";
import { isValidMainnetAddress } from "../../../src/services/cardano/addressValidator";

const mockCreate = prisma.paymentLink.create as jest.Mock;
const mockIsValid = isValidMainnetAddress as jest.MockedFunction<typeof isValidMainnetAddress>;

const VALID_ADDRESS = "addr1qxckmainnetaddress";

function makeCreatedLink(overrides: Record<string, unknown> = {}) {
  return {
    id: "link-uuid-1",
    token: "tok1234567ab",
    userId: "user-1",
    receivingAddress: VALID_ADDRESS,
    amountLovelace: BigInt(2_000_000),
    memo: null,
    status: "UNPAID",
    expiresAt: null,
    createdAt: new Date("2025-01-01T00:00:00Z"),
    ...overrides,
  };
}

const VALID_PAYLOAD = {
  receiving_address: VALID_ADDRESS,
  amount_lovelace: 2_000_000,
};

describe("POST /api/v1/links", () => {
  beforeEach(() => {
    mockIsValid.mockReturnValue(true);
    mockCreate.mockResolvedValue(makeCreatedLink());
  });

  // -------------------------------------------------------------------------
  // Happy path
  // -------------------------------------------------------------------------

  it("201 — returns the created link with valid payload and x-user-id header", async () => {
    const res = await request(app)
      .post("/api/v1/links")
      .set("x-user-id", "user-1")
      .send(VALID_PAYLOAD);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: "link-uuid-1",
      token: "tok1234567ab",
      receiving_address: VALID_ADDRESS,
      amount_lovelace: "2000000",
      amount_ada: "2.000000",
      status: "UNPAID",
    });
    expect(res.body).toHaveProperty("url");
    expect(res.body.url).toContain("/pay/tok1234567ab");
  });

  it("201 — includes memo when provided", async () => {
    mockCreate.mockResolvedValue(makeCreatedLink({ memo: "Invoice #42" }));

    const res = await request(app)
      .post("/api/v1/links")
      .set("x-user-id", "user-1")
      .send({ ...VALID_PAYLOAD, memo: "Invoice #42" });

    expect(res.status).toBe(201);
    expect(res.body.memo).toBe("Invoice #42");
  });

  // -------------------------------------------------------------------------
  // Validation errors (400)
  // -------------------------------------------------------------------------

  it("400 — INVALID_ADDRESS when address fails validation", async () => {
    mockIsValid.mockReturnValue(false);

    const res = await request(app)
      .post("/api/v1/links")
      .set("x-user-id", "user-1")
      .send({ ...VALID_PAYLOAD, receiving_address: "bad_address" });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("INVALID_ADDRESS");
  });

  it("400 — VALIDATION_ERROR when amount_lovelace is zero (Zod rejects non-positive)", async () => {
    const res = await request(app)
      .post("/api/v1/links")
      .set("x-user-id", "user-1")
      .send({ ...VALID_PAYLOAD, amount_lovelace: 0 });

    expect(res.status).toBe(400);
  });

  it("400 — VALIDATION_ERROR when amount_lovelace is negative", async () => {
    const res = await request(app)
      .post("/api/v1/links")
      .set("x-user-id", "user-1")
      .send({ ...VALID_PAYLOAD, amount_lovelace: -100 });

    expect(res.status).toBe(400);
  });

  it("400 — MEMO_TOO_LONG when memo exceeds 200 chars", async () => {
    const longMemo = "x".repeat(201);

    const res = await request(app)
      .post("/api/v1/links")
      .set("x-user-id", "user-1")
      .send({ ...VALID_PAYLOAD, memo: longMemo });

    // Zod schema has max(200), so this is caught at the validation layer
    expect(res.status).toBe(400);
  });

  it("400 — VALIDATION_ERROR when receiving_address is missing", async () => {
    const res = await request(app)
      .post("/api/v1/links")
      .set("x-user-id", "user-1")
      .send({ amount_lovelace: 1_000_000 });

    expect(res.status).toBe(400);
  });

  it("400 — VALIDATION_ERROR when amount_lovelace is missing", async () => {
    const res = await request(app)
      .post("/api/v1/links")
      .set("x-user-id", "user-1")
      .send({ receiving_address: VALID_ADDRESS });

    expect(res.status).toBe(400);
  });

  it("400 — INVALID_EXPIRY when expires_at is in the past", async () => {
    const pastDate = new Date(Date.now() - 60_000).toISOString();

    const res = await request(app)
      .post("/api/v1/links")
      .set("x-user-id", "user-1")
      .send({ ...VALID_PAYLOAD, expires_at: pastDate });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("INVALID_EXPIRY");
  });

  // -------------------------------------------------------------------------
  // Auth errors (401)
  // -------------------------------------------------------------------------

  it("401 — UNAUTHORIZED when x-user-id header is missing", async () => {
    const res = await request(app)
      .post("/api/v1/links")
      .send(VALID_PAYLOAD);

    expect(res.status).toBe(401);
    expect(res.body.error).toBe("UNAUTHORIZED");
  });

  it("401 — UNAUTHORIZED when x-user-id header is empty string", async () => {
    const res = await request(app)
      .post("/api/v1/links")
      .set("x-user-id", "")
      .send(VALID_PAYLOAD);

    expect(res.status).toBe(401);
    expect(res.body.error).toBe("UNAUTHORIZED");
  });
});
