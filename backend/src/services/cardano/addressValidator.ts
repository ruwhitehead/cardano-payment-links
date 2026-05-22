import CardanoWasm from "@emurgo/cardano-serialization-lib-nodejs";

// mainnet = 1, preprod/preview = 0
function expectedNetworkId(): 0 | 1 {
  return process.env.BLOCKFROST_NETWORK === "mainnet" ? 1 : 0;
}

export function isValidMainnetAddress(address: string): boolean {
  return isValidAddress(address, expectedNetworkId());
}

export function isValidAddress(address: string, networkId: 0 | 1 = expectedNetworkId()): boolean {
  try {
    const addr = CardanoWasm.Address.from_bech32(address);
    return addr.network_id() === networkId;
  } catch {
    return false;
  }
}
