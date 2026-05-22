/**
 * T044 — Unit tests for expireOverdueLinks
 */

jest.mock("../../../src/models/db", () => ({
  prisma: {
    paymentLink: {
      updateMany: jest.fn(),
    },
  },
}));

import { prisma } from "../../../src/models/db";
import { expireOverdueLinks } from "../../../src/services/payment/expiryService";

const mockUpdateMany = prisma.paymentLink.updateMany as jest.Mock;

describe("expireOverdueLinks", () => {
  beforeEach(() => {
    mockUpdateMany.mockReset();
  });

  it("calls updateMany with correct where clause (status in UNPAID/PENDING, expiresAt <= now)", async () => {
    mockUpdateMany.mockResolvedValue({ count: 3 });

    const before = new Date();
    await expireOverdueLinks();
    const after = new Date();

    expect(mockUpdateMany).toHaveBeenCalledTimes(1);

    const callArg = mockUpdateMany.mock.calls[0][0];

    // Status filter
    expect(callArg.where.status).toEqual({ in: ["UNPAID", "PENDING"] });

    // expiresAt lte should be a Date between before and after
    const lteDate: Date = callArg.where.expiresAt.lte;
    expect(lteDate).toBeInstanceOf(Date);
    expect(lteDate.getTime()).toBeGreaterThanOrEqual(before.getTime());
    expect(lteDate.getTime()).toBeLessThanOrEqual(after.getTime());

    // Data update
    expect(callArg.data).toEqual({ status: "EXPIRED" });
  });

  it("returns the count of expired links", async () => {
    mockUpdateMany.mockResolvedValue({ count: 5 });

    const result = await expireOverdueLinks();

    expect(result).toBe(5);
  });

  it("returns 0 when no links are overdue", async () => {
    mockUpdateMany.mockResolvedValue({ count: 0 });

    const result = await expireOverdueLinks();

    expect(result).toBe(0);
  });

  it("does not expire links that are not yet past their expiresAt", async () => {
    // The query itself enforces this via { lte: new Date() }; we verify the
    // where clause does NOT use { gte: ... } or exclude future dates.
    mockUpdateMany.mockResolvedValue({ count: 0 });

    await expireOverdueLinks();

    const callArg = mockUpdateMany.mock.calls[0][0];
    expect(callArg.where.expiresAt).toHaveProperty("lte");
    expect(callArg.where.expiresAt).not.toHaveProperty("gte");
  });

  it("does not include a null expiresAt filter (links with null expiresAt are excluded by DB semantics)", async () => {
    // prisma's lte filter on a nullable field naturally excludes NULLs in
    // Postgres. We assert that the where clause has no explicit null check,
    // meaning the service relies on DB behaviour rather than double-filtering.
    mockUpdateMany.mockResolvedValue({ count: 0 });

    await expireOverdueLinks();

    const callArg = mockUpdateMany.mock.calls[0][0];
    expect(callArg.where.expiresAt).not.toHaveProperty("not");
    expect(callArg.where).not.toHaveProperty("expiresAtNot");
  });

  it("does not update links with CONFIRMED or EXPIRED status", async () => {
    mockUpdateMany.mockResolvedValue({ count: 0 });

    await expireOverdueLinks();

    const callArg = mockUpdateMany.mock.calls[0][0];
    const allowedStatuses: string[] = callArg.where.status.in;

    expect(allowedStatuses).not.toContain("CONFIRMED");
    expect(allowedStatuses).not.toContain("EXPIRED");
  });

  it("resolves without throwing even when prisma returns 0 affected rows", async () => {
    mockUpdateMany.mockResolvedValue({ count: 0 });

    await expect(expireOverdueLinks()).resolves.toBe(0);
  });
});
