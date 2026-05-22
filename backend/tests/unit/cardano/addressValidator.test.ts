import { isValidMainnetAddress, isValidAddress } from "../../../src/services/cardano/addressValidator";

describe("addressValidator", () => {
  it("returns false for an empty string", () => {
    expect(isValidMainnetAddress("")).toBe(false);
  });

  it("returns false for a plaintext string", () => {
    expect(isValidMainnetAddress("not-an-address")).toBe(false);
  });

  it("returns false for a testnet address on mainnet check", () => {
    // testnet bech32 prefix is addr_test1
    const testnetAddr = "addr_test1qz2fxv2umyhttkxyxp8x0dlpdt3k6cwng5pxj3jhsydzer3jcu5d8ps7zex2k2xt3uqxgjqnnj83ws8lhrn648jjxtwq2ytjqp";
    expect(isValidMainnetAddress(testnetAddr)).toBe(false);
  });

  it("isValidAddress accepts testnet address with networkId 0", () => {
    const testnetAddr = "addr_test1qz2fxv2umyhttkxyxp8x0dlpdt3k6cwng5pxj3jhsydzer3jcu5d8ps7zex2k2xt3uqxgjqnnj83ws8lhrn648jjxtwq2ytjqp";
    expect(isValidAddress(testnetAddr, 0)).toBe(true);
  });
});
