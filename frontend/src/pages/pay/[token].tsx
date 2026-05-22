import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { getLink, submitPayment, getLinkStatus } from "../../services/api/linksClient";
import { detectWallets, connectWallet, SupportedWallet } from "../../services/wallet/walletService";
import { buildAndSubmitPayment } from "../../services/wallet/transactionService";
import { mapWalletError } from "../../services/wallet/errorMapper";

interface LinkDetails {
  receiving_address: string;
  amount_lovelace: string;
  amount_ada: string;
  memo: string | null;
  status: string;
  expires_at: string | null;
}

export default function PayPage() {
  const router = useRouter();
  const token = router.query.token as string;

  const [link, setLink] = useState<LinkDetails | null>(null);
  const [status, setStatus] = useState<string>("");
  const [txHash, setTxHash] = useState<string | null>(null);
  const [availableWallets, setAvailableWallets] = useState<SupportedWallet[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    getLink(token)
      .then((data) => {
        setLink(data);
        setStatus(data.status);
        setTxHash(data.tx_hash);
        setAvailableWallets(detectWallets());
      })
      .catch(() => setError("Payment link not found or unavailable."))
      .finally(() => setPageLoading(false));
  }, [token]);

  useEffect(() => {
    if (status !== "PENDING" || !token) return;
    const interval = setInterval(async () => {
      try {
        const s = await getLinkStatus(token);
        setStatus(s.status);
        if (s.confirmed_at) clearInterval(interval);
      } catch {
        // ignore polling errors
      }
    }, 10_000);
    return () => clearInterval(interval);
  }, [status, token]);

  async function handlePay(walletName: SupportedWallet) {
    if (!link) return;
    setError("");
    setLoading(true);
    try {
      const api = await connectWallet(walletName);
      const hash = await buildAndSubmitPayment(api, link.receiving_address, link.amount_lovelace);
      await submitPayment(token, hash);
      setTxHash(hash);
      setStatus("PENDING");
    } catch (err) {
      setError(mapWalletError(err));
    } finally {
      setLoading(false);
    }
  }

  if (pageLoading) return <main id="main-content"><h1>Loading</h1><p>Loading payment details...</p></main>;
  if (error && !link) return <main id="main-content"><h1>Error</h1><p role="alert">{error}</p></main>;

  if (status === "EXPIRED") {
    return (
      <main>
        <h1>Payment Link Expired</h1>
        <p>This payment link has expired and can no longer be used.</p>
      </main>
    );
  }

  if (status === "CONFIRMED") {
    return (
      <main>
        <h1>Payment Confirmed</h1>
        <p>This payment has been confirmed on the Cardano blockchain.</p>
        {txHash && <p>Transaction: <code>{txHash}</code></p>}
      </main>
    );
  }

  if (status === "PENDING") {
    return (
      <main>
        <h1>Payment Pending</h1>
        <p>Your transaction has been submitted. Waiting for on-chain confirmation...</p>
        {txHash && <p>Transaction: <code>{txHash}</code></p>}
      </main>
    );
  }

  return (
    <main id="main-content">
      <h1>Complete Payment</h1>
      {link && (
        <section aria-label="Payment details">
          <p>Amount: <strong>{link.amount_ada} ADA</strong> ({link.amount_lovelace} lovelace)</p>
          {link.memo && <p>Memo: {link.memo}</p>}
          {link.expires_at && <p>Expires: {new Date(link.expires_at).toLocaleString()}</p>}
        </section>
      )}

      {availableWallets.length === 0 ? (
        <p>No compatible wallet detected. Please install Nami, Eternl, or Lace.</p>
      ) : (
        <section aria-label="Connect wallet">
          <p>Connect your wallet to pay:</p>
          {availableWallets.map((w) => (
            <button key={w} onClick={() => handlePay(w)} disabled={loading} aria-label={`Pay with ${w}`}>
              {loading ? "Processing..." : `Pay with ${w.charAt(0).toUpperCase() + w.slice(1)}`}
            </button>
          ))}
        </section>
      )}

      {error && <p role="alert" style={{ color: "red" }}>{error}</p>}
    </main>
  );
}
