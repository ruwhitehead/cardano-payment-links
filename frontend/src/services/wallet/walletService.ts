export type SupportedWallet = "nami" | "eternl" | "lace";

declare global {
  interface Window {
    cardano?: Record<string, { enable: () => Promise<CardanoApi>; isEnabled: () => Promise<boolean> }>;
  }
}

export interface CardanoApi {
  getUsedAddresses: () => Promise<string[]>;
  signTx: (tx: string, partialSign?: boolean) => Promise<string>;
  submitTx: (tx: string) => Promise<string>;
}

export function detectWallets(): SupportedWallet[] {
  if (typeof window === "undefined" || !window.cardano) return [];
  const supported: SupportedWallet[] = ["nami", "eternl", "lace"];
  return supported.filter((w) => !!window.cardano?.[w]);
}

export async function connectWallet(name: SupportedWallet): Promise<CardanoApi> {
  if (!window.cardano?.[name]) {
    throw new Error(`No wallet named "${name}" found. Is the extension installed?`);
  }
  return window.cardano[name].enable();
}
