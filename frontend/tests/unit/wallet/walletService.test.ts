import { detectWallets, connectWallet } from "../../../src/services/wallet/walletService";

const mockEnable = jest.fn();
const mockIsEnabled = jest.fn();

function setCardano(wallets: string[]) {
  const cardano: Record<string, unknown> = {};
  for (const w of wallets) {
    cardano[w] = { enable: mockEnable, isEnabled: mockIsEnabled };
  }
  Object.defineProperty(window, "cardano", { value: cardano, writable: true, configurable: true });
}

function clearCardano() {
  Object.defineProperty(window, "cardano", { value: undefined, writable: true, configurable: true });
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("detectWallets", () => {
  it("returns empty array when window.cardano is not set", () => {
    clearCardano();
    expect(detectWallets()).toEqual([]);
  });

  it("returns only the wallets that are present in window.cardano", () => {
    setCardano(["nami", "eternl"]);
    expect(detectWallets()).toEqual(["nami", "eternl"]);
  });

  it("returns all three when nami, eternl, and lace are all present", () => {
    setCardano(["nami", "eternl", "lace"]);
    expect(detectWallets()).toEqual(["nami", "eternl", "lace"]);
  });

  it("ignores unsupported wallet extensions in window.cardano", () => {
    setCardano(["nami", "typhon", "flint"]); // typhon and flint are not supported
    expect(detectWallets()).toEqual(["nami"]);
  });

  it("returns empty array when window.cardano exists but has no supported wallets", () => {
    setCardano(["typhon"]);
    expect(detectWallets()).toEqual([]);
  });
});

describe("connectWallet", () => {
  it("calls enable() on the requested wallet and returns the API", async () => {
    const mockApi = { getUsedAddresses: jest.fn(), signTx: jest.fn(), submitTx: jest.fn() };
    mockEnable.mockResolvedValue(mockApi);
    setCardano(["nami"]);

    const api = await connectWallet("nami");

    expect(mockEnable).toHaveBeenCalledTimes(1);
    expect(api).toBe(mockApi);
  });

  it("throws a helpful error when the requested wallet is not installed", async () => {
    setCardano(["eternl"]); // nami not present

    await expect(connectWallet("nami")).rejects.toThrow(/No wallet named "nami"/);
  });

  it("throws when window.cardano is undefined", async () => {
    clearCardano();
    await expect(connectWallet("lace")).rejects.toThrow(/No wallet named "lace"/);
  });
});
