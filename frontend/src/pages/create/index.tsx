import { useState } from "react";
import { useSession } from "next-auth/react";
import { createLink } from "../../services/api/linksClient";

export default function CreateLinkPage() {
  const { data: session } = useSession();
  const [address, setAddress] = useState("");
  const [amountAda, setAmountAda] = useState("");
  const [memo, setMemo] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [result, setResult] = useState<{ url: string; token: string } | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!session) {
    return (
      <main>
        <h1>Create Payment Link</h1>
        <p>Please sign in to create payment links.</p>
      </main>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);

    try {
      const amountLovelace = Math.round(parseFloat(amountAda) * 1_000_000);
      if (isNaN(amountLovelace) || amountLovelace <= 0) {
        setError("Please enter a valid positive ADA amount.");
        return;
      }

      const link = await createLink(
        {
          receiving_address: address.trim(),
          amount_lovelace: amountLovelace,
          memo: memo.trim() || undefined,
          expires_at: expiresAt || undefined,
        },
        (session.user as { id?: string })?.id ?? ""
      );

      setResult({ url: link.url, token: link.token });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create link. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function copyUrl() {
    if (!result) return;
    await navigator.clipboard.writeText(result.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <main>
      <h1>Create Payment Link</h1>

      {!result ? (
        <form onSubmit={handleSubmit} aria-label="Create payment link form">
          <div>
            <label htmlFor="address">Receiving Address</label>
            <input
              id="address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="addr1..."
              required
              aria-required="true"
            />
          </div>

          <div>
            <label htmlFor="amount">Amount (ADA)</label>
            <input
              id="amount"
              type="number"
              min="0.000001"
              step="0.000001"
              value={amountAda}
              onChange={(e) => setAmountAda(e.target.value)}
              required
              aria-required="true"
            />
          </div>

          <div>
            <label htmlFor="memo">Memo (optional)</label>
            <input
              id="memo"
              type="text"
              maxLength={200}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="expires">Expiry (optional)</label>
            <input
              id="expires"
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              min={new Date().toISOString().slice(0, 16)}
            />
          </div>

          {error && <p role="alert" style={{ color: "red" }}>{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Creating..." : "Create Payment Link"}
          </button>
        </form>
      ) : (
        <div>
          <h2>Payment Link Created</h2>
          <p>Share this link with your payer:</p>
          <code>{result.url}</code>
          <button onClick={copyUrl} aria-label="Copy payment link to clipboard">
            {copied ? "Copied!" : "Copy Link"}
          </button>
          <button onClick={() => setResult(null)}>Create Another</button>
        </div>
      )}
    </main>
  );
}
