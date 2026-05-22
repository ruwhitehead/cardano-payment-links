import { isValidMainnetAddress, isValidAddress } from "../../../src/services/cardano/addressValidator";

const TESTNET_ADDR = "addr_test1qz2fxv2umyhttkxyxp8x0dlpdt3k6cwng5pxj3jhsydzer3jcu5d8ps7zex2k2xt3uqxgjqnnj83ws8lhrn648jjxtwq2ytjqp";
const MAINNET_ADDR = "addr1qx2fxv2umyhttkxyxp8x0dlpdt3k6cwng5pxj3jhsydzer3jcu5d8ps7zex2k2xt3uqxgjqnnj83ws8lhrn648jjxtwqfjkjv7";

describe("addressValidator", () => {
  afterEach(() => {
    delete process.env.BLOCKFROST_NETWORK;
  });

  it("returns false for an empty string", () => {
    expect(isValidMainnetAddress("")).toBe(false);
  });

  it("returns false for a plaintext string", () => {
    expect(isValidMainnetAddress("not-an-address")).toBe(false);
  });

  it("rejects a testnet address when configured for mainnet", () => {
    process.env.BLOCKFROST_NETWORK = "mainnet";
    expect(isValidMainnetAddress(TESTNET_ADDR)).toBe(false);
  });

  it("accepts a testnet address when configured for preprod", () => {
    process.env.BLOCKFROST_NETWORK = "preprod";
    expect(isValidMainnetAddress(TESTNET_ADDR)).toBe(true);
  });

  it("rejects a mainnet address when configured for preprod", () => {
    process.env.BLOCKFROST_NETWORK = "preprod";
    expect(isValidMainnetAddress(MAINNET_ADDR)).toBe(false);
  });

  it("accepts a mainnet address when configured for mainnet", () => {
    process.env.BLOCKFROST_NETWORK = "mainnet";
    expect(isValidMainnetAddress(MAINNET_ADDR)).toBe(true);
  });

  it("isValidAddress accepts testnet address with explicit networkId 0", () => {
    expect(isValidAddress(TESTNET_ADDR, 0)).toBe(true);
  });

  it("isValidAddress rejects testnet address with explicit networkId 1", () => {
    expect(isValidAddress(TESTNET_ADDR, 1)).toBe(false);
  });
});
