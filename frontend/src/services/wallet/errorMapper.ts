export function mapWalletError(err: unknown): string {
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    if (msg.includes("user declined") || msg.includes("cancelled")) {
      return "Payment was cancelled. Please try again when ready.";
    }
    if (msg.includes("insufficient") || msg.includes("not enough")) {
      return "Insufficient funds. Please add more ADA to your wallet and try again.";
    }
    if (msg.includes("no wallet") || msg.includes("not found")) {
      return "No compatible wallet found. Please install Nami, Eternl, or Lace.";
    }
    if (msg.includes("network")) {
      return "Network error. Please check your connection and try again.";
    }
  }
  return "An unexpected error occurred. Please try again or contact support.";
}
