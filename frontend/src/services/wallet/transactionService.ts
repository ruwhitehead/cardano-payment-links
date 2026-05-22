import { Transaction, AppWallet } from "@meshsdk/core";
import { CardanoApi } from "./walletService";
import { mapWalletError } from "./errorMapper";

export async function buildAndSubmitPayment(
  api: CardanoApi,
  receivingAddress: string,
  amountLovelace: string
): Promise<string> {
  try {
    const addresses = await api.getUsedAddresses();
    if (!addresses.length) throw new Error("No used addresses found in wallet.");

    const tx = new Transaction({ initiator: { getUsedAddresses: () => Promise.resolve(addresses) } as unknown as AppWallet });
    tx.sendLovelace(receivingAddress, amountLovelace);

    const unsignedTx = await tx.build();
    const signedTx = await api.signTx(unsignedTx);
    const txHash = await api.submitTx(signedTx);
    return txHash;
  } catch (err) {
    throw new Error(mapWalletError(err));
  }
}
