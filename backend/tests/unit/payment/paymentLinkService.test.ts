import {
  createPaymentLink,
  getLinkByToken,
  getUserLinks,
  updateLinkStatus,
} from "../../../src/services/payment/paymentLinkService";
import { AppError } from "../../../src/api/middleware/errorHandler";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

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

// nanoid generates a token — stub it so we get a predictable value
jest.mock("nanoid", () => ({
  customAlphabet: () => () => "testtoken0001",
}));

import { prisma } from "../../../src/models/db";
import { isValidMainnetAddress } from "../../../src/services/cardano/addressValidator";

const mockPrisma = prisma as jest.Mocked<typeof prisma>;
const mockIsValid = isValidMainnetAddress as jest.MockedFunction<typeof isValidMainnetAddress>;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const VALID_ADDRESS = "addr1qxckmainnetaddress";

function makeLink(overrides: Record<string, unknown> = {}) {
  return {
    id: "link-uuid-1",
    token: "testtoken0001",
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

// ---------------------------------------------------------------------------
// createPaymentLink
// ---------------------------------------------------------------------------

describe("createPaymentLink", () => {
  beforeEach(() => {
    mockIsValid.mockReturnValue(true);
    (mockPrisma.paymentLink.create as jest.Mock).mockResolvedValue(makeLink());
  });

  it("returns the correct shape for a valid payload", async () => {
    const result = await createPaymentLink(
      "user-1",
      { receiving_address: VALID_ADDRESS, amount_lovelace: 2_000_000 },
      "http://localhost:3001"
    );

    expect(result).toMatchObject({
      id: "link-uuid-1",
      token: "testtoken0001",
      url: "http://localhost:3001/pay/testtoken0001",
      receiving_address: VALID_ADDRESS,
      amount_lovelace: "2000000",
      amount_ada: "2.000000",
      memo: null,
      status: "UNPAID",
      expires_at: null,
      created_at: "2025-01-01T00:00:00.000Z",
    });
  });

  it("calls prisma.paymentLink.create with the right data", async () => {
    await createPaymentLink(
      "user-1",
      { receiving_address: VALID_ADDRESS, amount_lovelace: 5_000_000, memo: "Thanks!" },
      "http://localhost:3001"
    );

    expect(mockPrisma.paymentLink.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "user-1",
          receivingAddress: VALID_ADDRESS,
          amountLovelace: BigInt(5_000_000),
          memo: "Thanks!",
        }),
      })
    );
  });

  it("throws AppError 400 INVALID_ADDRESS when address fails validation", async () => {
    mockIsValid.mockReturnValue(false);

    await expect(
      createPaymentLink(
        "user-1",
        { receiving_address: "bad_addr", amount_lovelace: 1_000_000 },
        "http://localhost:3001"
      )
    ).rejects.toMatchObject({ statusCode: 400, code: "INVALID_ADDRESS" });
  });

  it("throws AppError 400 INVALID_AMOUNT for zero amount", async () => {
    await expect(
      createPaymentLink(
        "user-1",
        { receiving_address: VALID_ADDRESS, amount_lovelace: 0 },
        "http://localhost:3001"
      )
    ).rejects.toMatchObject({ statusCode: 400, code: "INVALID_AMOUNT" });
  });

  it("throws AppError 400 INVALID_AMOUNT for negative amount", async () => {
    await expect(
      createPaymentLink(
        "user-1",
        { receiving_address: VALID_ADDRESS, amount_lovelace: -1 },
        "http://localhost:3001"
      )
    ).rejects.toMatchObject({ statusCode: 400, code: "INVALID_AMOUNT" });
  });

  it("throws AppError 400 MEMO_TOO_LONG when memo exceeds 200 chars", async () => {
    const longMemo = "x".repeat(201);

    await expect(
      createPaymentLink(
        "user-1",
        { receiving_address: VALID_ADDRESS, amount_lovelace: 1_000_000, memo: longMemo },
        "http://localhost:3001"
      )
    ).rejects.toMatchObject({ statusCode: 400, code: "MEMO_TOO_LONG" });
  });

  it("accepts a memo of exactly 200 chars", async () => {
    const exactMemo = "x".repeat(200);
    await expect(
      createPaymentLink(
        "user-1",
        { receiving_address: VALID_ADDRESS, amount_lovelace: 1_000_000, memo: exactMemo },
        "http://localhost:3001"
      )
    ).resolves.toBeDefined();
  });

  it("throws AppError 400 INVALID_EXPIRY when expiry is in the past", async () => {
    const pastDate = new Date(Date.now() - 1000).toISOString();

    await expect(
      createPaymentLink(
        "user-1",
        { receiving_address: VALID_ADDRESS, amount_lovelace: 1_000_000, expires_at: pastDate },
        "http://localhost:3001"
      )
    ).rejects.toMatchObject({ statusCode: 400, code: "INVALID_EXPIRY" });
  });

  it("throws AppError 400 INVALID_EXPIRY for an invalid date string", async () => {
    await expect(
      createPaymentLink(
        "user-1",
        { receiving_address: VALID_ADDRESS, amount_lovelace: 1_000_000, expires_at: "not-a-date" },
        "http://localhost:3001"
      )
    ).rejects.toMatchObject({ statusCode: 400, code: "INVALID_EXPIRY" });
  });

  it("accepts a valid future expiry date", async () => {
    const futureDate = new Date(Date.now() + 86_400_000).toISOString();
    await expect(
      createPaymentLink(
        "user-1",
        { receiving_address: VALID_ADDRESS, amount_lovelace: 1_000_000, expires_at: futureDate },
        "http://localhost:3001"
      )
    ).resolves.toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// getLinkByToken
// ---------------------------------------------------------------------------

describe("getLinkByToken", () => {
  it("returns the correct shape for an existing token", async () => {
    (mockPrisma.paymentLink.findUnique as jest.Mock).mockResolvedValue(makeLink());

    const result = await getLinkByToken("testtoken0001");

    expect(result).toMatchObject({
      token: "testtoken0001",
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

  it("includes tx_hash and confirmed_at when a payment exists", async () => {
    const confirmedAt = new Date("2025-06-01T12:00:00Z");
    const txHash = "a".repeat(64);
    (mockPrisma.paymentLink.findUnique as jest.Mock).mockResolvedValue(
      makeLink({
        status: "CONFIRMED",
        payment: { txHash, confirmedAt },
      })
    );

    const result = await getLinkByToken("testtoken0001");

    expect(result.tx_hash).toBe(txHash);
    expect(result.confirmed_at).toBe("2025-06-01T12:00:00.000Z");
  });

  it("throws AppError 404 LINK_NOT_FOUND for an unknown token", async () => {
    (mockPrisma.paymentLink.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(getLinkByToken("unknowntoken")).rejects.toMatchObject({
      statusCode: 404,
      code: "LINK_NOT_FOUND",
    });
  });

  it("throws an instance of AppError for an unknown token", async () => {
    (mockPrisma.paymentLink.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(getLinkByToken("no-such-token")).rejects.toBeInstanceOf(AppError);
  });
});

// ---------------------------------------------------------------------------
// getUserLinks
// ---------------------------------------------------------------------------

describe("getUserLinks", () => {
  it("returns paginated results with correct shape", async () => {
    const links = [makeLink(), makeLink({ token: "testtoken0002", id: "link-uuid-2" })];
    (mockPrisma.paymentLink.findMany as jest.Mock).mockResolvedValue(links);
    (mockPrisma.paymentLink.count as jest.Mock).mockResolvedValue(2);

    const result = await getUserLinks("user-1", 1, 20);

    expect(result.total).toBe(2);
    expect(result.page).toBe(1);
    expect(result.limit).toBe(20);
    expect(result.links).toHaveLength(2);
    expect(result.links[0]).toMatchObject({
      token: "testtoken0001",
      amount_lovelace: "2000000",
      status: "UNPAID",
    });
  });

  it("calls findMany with correct pagination skip/take", async () => {
    (mockPrisma.paymentLink.findMany as jest.Mock).mockResolvedValue([]);
    (mockPrisma.paymentLink.count as jest.Mock).mockResolvedValue(0);

    await getUserLinks("user-1", 3, 10);

    expect(mockPrisma.paymentLink.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 20, take: 10 })
    );
  });

  it("returns empty links array when user has no links", async () => {
    (mockPrisma.paymentLink.findMany as jest.Mock).mockResolvedValue([]);
    (mockPrisma.paymentLink.count as jest.Mock).mockResolvedValue(0);

    const result = await getUserLinks("user-no-links", 1, 20);

    expect(result.links).toEqual([]);
    expect(result.total).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// updateLinkStatus
// ---------------------------------------------------------------------------

describe("updateLinkStatus", () => {
  it("calls prisma.paymentLink.update with correct arguments", async () => {
    (mockPrisma.paymentLink.update as jest.Mock).mockResolvedValue(makeLink({ status: "CONFIRMED" }));

    await updateLinkStatus("link-uuid-1", "CONFIRMED");

    expect(mockPrisma.paymentLink.update).toHaveBeenCalledWith({
      where: { id: "link-uuid-1" },
      data: { status: "CONFIRMED" },
    });
  });

  it("returns the updated link from prisma", async () => {
    const updated = makeLink({ status: "EXPIRED" });
    (mockPrisma.paymentLink.update as jest.Mock).mockResolvedValue(updated);

    const result = await updateLinkStatus("link-uuid-1", "EXPIRED");

    expect(result).toEqual(updated);
  });
});
