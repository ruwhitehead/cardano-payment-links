/**
 * T027 — Integration tests for GET /api/v1/links/:token
 *
 * Uses supertest against the real Express app.
 * Mocks prisma — no real DB connections.
 */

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

const mockFindUnique = prisma.paymentLink.findUnique as jest.Mock;

const VALID_ADDRESS = "addr1qxckmainnetaddress";
const TOKEN = "tok1234567ab";

function makeLink(overrides: Record<string, unknown> = {}) {
  return {
    id: "link-uuid-1",
    token: TOKEN,
    userId: "user-1",
    receivingAddress: VALID_ADDRESS,
    amountLovelace: BigInt(2_000_000),
    memo: null,
    status: "UNPAID",
    expiresAt: null,
    createdAt: new Date("2025-01-01T00:00:00Z"),
    payment: null,
    ...overrides,
  };
}

describe("GET /api/v1/links/:token", () => {
  beforeEach(() => {
    mockFindUnique.mockReset();
  });

  // -------------------------------------------------------------------------
  // Happy path
  // -------------------------------------------------------------------------

  it("200 — returns correct shape for an existing token", async () => {
    mockFindUnique.mockResolvedValue(makeLink());

    const res = await request(app).get(`/api/v1/links/${TOKEN}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      token: TOKEN,
      receiving_address: VALID_ADDRESS,
      amount_lovelace: "2000000",
      amount_ada: "2.000000",
      memo: null,
      status: "UNPAID",
      expires_at: null,
      tx_hash: null,
      confirmed_at: null,
    });
  });

  it("200 — includes memo when it is set", async () => {
    mockFindUnique.mockResolvedValue(makeLink({ memo: "Thank you!" }));

    const res = await request(app).get(`/api/v1/links/${TOKEN}`);

    expect(res.status).toBe(200);
    expect(res.body.memo).toBe("Thank you!");
  });

  it("200 — includes expires_at as ISO string when set", async () => {
    const expiresAt = new Date("2099-12-31T23:59:59Z");
    mockFindUnique.mockResolvedValue(makeLink({ expiresAt }));

    const res = await request(app).get(`/api/v1/links/${TOKEN}`);

    expect(res.status).toBe(200);
    expect(res.body.expires_at).toBe("2099-12-31T23:59:59.000Z");
  });

  it("200 — includes tx_hash and confirmed_at for a CONFIRMED link", async () => {
    const confirmedAt = new Date("2025-06-15T10:00:00Z");
    const txHash = "b".repeat(64);
    mockFindUnique.mockResolvedValue(
      makeLink({
        status: "CONFIRMED",
        payment: { txHash, confirmedAt },
      })
    );

    const res = await request(app).get(`/api/v1/links/${TOKEN}`);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("CONFIRMED");
    expect(res.body.tx_hash).toBe(txHash);
    expect(res.body.confirmed_at).toBe("2025-06-15T10:00:00.000Z");
  });

  it("200 — response does NOT expose userId or internal id", async () => {
    mockFindUnique.mockResolvedValue(makeLink());

    const res = await request(app).get(`/api/v1/links/${TOKEN}`);

    expect(res.status).toBe(200);
    expect(res.body).not.toHaveProperty("userId");
    expect(res.body).not.toHaveProperty("id");
    expect(res.body).not.toHaveProperty("createdAt");
  });

  // -------------------------------------------------------------------------
  // Not found (404)
  // -------------------------------------------------------------------------

  it("404 — LINK_NOT_FOUND for an unknown token", async () => {
    mockFindUnique.mockResolvedValue(null);

    const res = await request(app).get("/api/v1/links/unknowntoken");

    expect(res.status).toBe(404);
    expect(res.body.error).toBe("LINK_NOT_FOUND");
  });

  it("404 — response body includes message for unknown token", async () => {
    mockFindUnique.mockResolvedValue(null);

    const res = await request(app).get("/api/v1/links/doesnotexist");

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty("message");
    expect(typeof res.body.message).toBe("string");
  });
});
