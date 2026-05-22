/**
 * T037 — Unit tests for pollTransactionStatus
 *
 * Strategy:
 * - Mock @blockfrost/blockfrost-js so no real network calls are made.
 * - Mock prisma so no real DB calls are made.
 * - Mock updateLinkStatus from paymentLinkService.
 * - Use Jest fake timers to trigger setTimeout synchronously.
 */

jest.mock("../../../src/models/db", () => ({
  prisma: {
    payment: {
      update: jest.fn(),
    },
  },
}));

jest.mock("../../../src/services/payment/paymentLinkService", () => ({
  updateLinkStatus: jest.fn(),
}));

// We need to control what BlockFrostAPI.txs() returns per test, so we keep a
// mutable reference to the mock implementation.
const mockTxs = jest.fn();

jest.mock("@blockfrost/blockfrost-js", () => ({
  BlockFrostAPI: jest.fn().mockImplementation(() => ({
    txs: mockTxs,
  })),
}));

import { prisma } from "../../../src/models/db";
import { updateLinkStatus } from "../../../src/services/payment/paymentLinkService";
import { pollTransactionStatus } from "../../../src/services/cardano/txPoller";

const mockPrismaPayment = prisma.payment as jest.Mocked<typeof prisma.payment>;
const mockUpdateLinkStatus = updateLinkStatus as jest.MockedFunction<typeof updateLinkStatus>;

const TX_HASH = "a".repeat(64);
const PAYMENT_ID = "payment-uuid-1";
const LINK_ID = "link-uuid-1";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Advance fake timers and flush all pending promises in a loop until there
 * are no more timers queued. This lets us drive the recursive setTimeout chain
 * to a terminal state without sleeping in tests.
 */
async function runAllTimers(maxTicks = 50) {
  for (let i = 0; i < maxTicks; i++) {
    jest.runAllTimers();
    await Promise.resolve();
  }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("pollTransactionStatus", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockTxs.mockReset();
    (mockPrismaPayment.update as jest.Mock).mockResolvedValue({});
    mockUpdateLinkStatus.mockResolvedValue({} as never);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("updates Payment to CONFIRMED and PaymentLink to CONFIRMED when tx has a block", async () => {
    // First call returns a confirmed transaction
    mockTxs.mockResolvedValue({ block: "some-block-hash" });

    pollTransactionStatus(PAYMENT_ID, TX_HASH, LINK_ID, 0);
    await runAllTimers();

    expect(mockPrismaPayment.update).toHaveBeenCalledWith({
      where: { id: PAYMENT_ID },
      data: { status: "CONFIRMED", confirmedAt: expect.any(Date) },
    });
    expect(mockUpdateLinkStatus).toHaveBeenCalledWith(LINK_ID, "CONFIRMED");
  });

  it("does not confirm when tx has no block field", async () => {
    // Blockfrost returns a tx object but without a block yet (mempool only)
    mockTxs.mockResolvedValue({ block: null });

    // We only want one polling cycle for this test; max attempts forces a stop
    // Pass attempt = 29 so the next call (attempt 30) hits maxAttempts immediately
    pollTransactionStatus(PAYMENT_ID, TX_HASH, LINK_ID, 29);
    await runAllTimers();

    // Should NOT have called CONFIRMED update — instead it droped
    expect(mockPrismaPayment.update).toHaveBeenCalledWith({
      where: { id: PAYMENT_ID },
      data: { status: "DROPPED" },
    });
    expect(mockUpdateLinkStatus).not.toHaveBeenCalledWith(LINK_ID, "CONFIRMED");
  });

  it("reverts to UNPAID when tx is dropped (max attempts reached)", async () => {
    // Simulate tx never confirming: bf.txs always throws (not found)
    mockTxs.mockRejectedValue(new Error("Transaction not found"));

    // Start at attempt = maxAttempts (30) so it immediately handles dropped
    pollTransactionStatus(PAYMENT_ID, TX_HASH, LINK_ID, 30);
    // No timers needed — attempt >= maxAttempts runs handleDropped directly
    await Promise.resolve();
    await Promise.resolve();

    expect(mockPrismaPayment.update).toHaveBeenCalledWith({
      where: { id: PAYMENT_ID },
      data: { status: "DROPPED" },
    });
    expect(mockUpdateLinkStatus).toHaveBeenCalledWith(LINK_ID, "UNPAID");
  });

  it("stops polling without throwing when max attempts are reached", async () => {
    mockTxs.mockRejectedValue(new Error("Network error"));

    // Should resolve cleanly — no unhandled rejection
    await expect(
      pollTransactionStatus(PAYMENT_ID, TX_HASH, LINK_ID, 30)
    ).resolves.toBeUndefined();
  });

  it("continues polling if tx is not yet confirmed (attempt < maxAttempts)", async () => {
    // First poll: not found (throws); second poll: confirmed
    mockTxs
      .mockRejectedValueOnce(new Error("not found"))
      .mockResolvedValueOnce({ block: "block-hash" });

    pollTransactionStatus(PAYMENT_ID, TX_HASH, LINK_ID, 0);
    await runAllTimers();

    // Should eventually confirm
    expect(mockPrismaPayment.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: "CONFIRMED" }) })
    );
  });

  it("calls updateLinkStatus with UNPAID when max attempts reached", async () => {
    pollTransactionStatus(PAYMENT_ID, TX_HASH, LINK_ID, 30);
    await Promise.resolve();
    await Promise.resolve();

    expect(mockUpdateLinkStatus).toHaveBeenCalledWith(LINK_ID, "UNPAID");
  });
});
