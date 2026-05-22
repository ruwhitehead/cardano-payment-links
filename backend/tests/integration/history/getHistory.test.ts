/**
 * T051 — Integration tests for GET /api/v1/creators/me/links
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

const mockFindMany = prisma.paymentLink.findMany as jest.Mock;
const mockCount = prisma.paymentLink.count as jest.Mock;

const VALID_ADDRESS = "addr1qxckmainnetaddress";

function makeLink(token: string, overrides: Record<string, unknown> = {}) {
  return {
    id: `link-uuid-${token}`,
    token,
    userId: "user-1",
    receivingAddress: VALID_ADDRESS,
    amountLovelace: BigInt(1_000_000),
    memo: null,
    status: "UNPAID",
    expiresAt: null,
    createdAt: new Date("2025-02-01T00:00:00Z"),
    ...overrides,
  };
}

describe("GET /api/v1/creators/me/links", () => {
  beforeEach(() => {
    mockFindMany.mockReset();
    mockCount.mockReset();
  });

  // -------------------------------------------------------------------------
  // Happy path — authenticated
  // -------------------------------------------------------------------------

  it("200 — returns paginated results for a valid x-user-id", async () => {
    const links = [makeLink("tokenAAA"), makeLink("tokenBBB")];
    mockFindMany.mockResolvedValue(links);
    mockCount.mockResolvedValue(2);

    const res = await request(app)
      .get("/api/v1/creators/me/links")
      .set("x-user-id", "user-1");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      total: 2,
      page: 1,
      limit: 20,
    });
    expect(res.body.links).toHaveLength(2);
    expect(res.body.links[0]).toMatchObject({
      token: "tokenAAA",
      receiving_address: VALID_ADDRESS,
      amount_lovelace: "1000000",
      status: "UNPAID",
    });
  });

  it("200 — returns correct pagination metadata with explicit page/limit params", async () => {
    mockFindMany.mockResolvedValue([makeLink("tokenCCC")]);
    mockCount.mockResolvedValue(15);

    const res = await request(app)
      .get("/api/v1/creators/me/links?page=2&limit=5")
      .set("x-user-id", "user-1");

    expect(res.status).toBe(200);
    expect(res.body.page).toBe(2);
    expect(res.body.limit).toBe(5);
    expect(res.body.total).toBe(15);
  });

  it("200 — passes userId filter to prisma.findMany", async () => {
    mockFindMany.mockResolvedValue([]);
    mockCount.mockResolvedValue(0);

    await request(app)
      .get("/api/v1/creators/me/links")
      .set("x-user-id", "my-specific-user");

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "my-specific-user" } })
    );
    expect(mockCount).toHaveBeenCalledWith({ where: { userId: "my-specific-user" } });
  });

  it("200 — returns empty links array when user has no links", async () => {
    mockFindMany.mockResolvedValue([]);
    mockCount.mockResolvedValue(0);

    const res = await request(app)
      .get("/api/v1/creators/me/links")
      .set("x-user-id", "user-with-no-links");

    expect(res.status).toBe(200);
    expect(res.body.links).toEqual([]);
    expect(res.body.total).toBe(0);
  });

  it("200 — response links do NOT expose userId or internal id", async () => {
    mockFindMany.mockResolvedValue([makeLink("tokenDDD")]);
    mockCount.mockResolvedValue(1);

    const res = await request(app)
      .get("/api/v1/creators/me/links")
      .set("x-user-id", "user-1");

    expect(res.status).toBe(200);
    const firstLink = res.body.links[0];
    expect(firstLink).not.toHaveProperty("userId");
    expect(firstLink).not.toHaveProperty("id");
  });

  it("200 — clamps page to minimum of 1 when page=0", async () => {
    mockFindMany.mockResolvedValue([]);
    mockCount.mockResolvedValue(0);

    const res = await request(app)
      .get("/api/v1/creators/me/links?page=0")
      .set("x-user-id", "user-1");

    expect(res.status).toBe(200);
    expect(res.body.page).toBe(1);
  });

  it("200 — clamps limit to maximum of 100 when limit=999", async () => {
    mockFindMany.mockResolvedValue([]);
    mockCount.mockResolvedValue(0);

    const res = await request(app)
      .get("/api/v1/creators/me/links?limit=999")
      .set("x-user-id", "user-1");

    expect(res.status).toBe(200);
    expect(res.body.limit).toBe(100);
  });

  // -------------------------------------------------------------------------
  // Auth errors (401)
  // -------------------------------------------------------------------------

  it("401 — UNAUTHORIZED when x-user-id header is missing", async () => {
    const res = await request(app).get("/api/v1/creators/me/links");

    expect(res.status).toBe(401);
    expect(res.body.error).toBe("UNAUTHORIZED");
  });

  it("401 — UNAUTHORIZED when x-user-id header is empty string", async () => {
    const res = await request(app)
      .get("/api/v1/creators/me/links")
      .set("x-user-id", "");

    expect(res.status).toBe(401);
    expect(res.body.error).toBe("UNAUTHORIZED");
  });

  it("401 — does not call prisma when unauthenticated", async () => {
    await request(app).get("/api/v1/creators/me/links");

    expect(mockFindMany).not.toHaveBeenCalled();
    expect(mockCount).not.toHaveBeenCalled();
  });
});
