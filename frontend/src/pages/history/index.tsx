import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { getHistory, LinkSummary } from "../../services/api/linksClient";

const STATUS_LABELS: Record<string, string> = {
  UNPAID: "Unpaid",
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  EXPIRED: "Expired",
};

export default function HistoryPage() {
  const { data: session } = useSession();
  const [links, setLinks] = useState<LinkSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const creatorId = (session?.user as { id?: string })?.id ?? "";
  const limit = 20;

  useEffect(() => {
    if (!creatorId) return;
    setLoading(true);
    getHistory(creatorId, page, limit)
      .then((data) => {
        setLinks(data.links);
        setTotal(data.total);
      })
      .catch(() => setError("Failed to load payment history."))
      .finally(() => setLoading(false));
  }, [creatorId, page]);

  if (!session) return <main><p>Please sign in to view your payment history.</p></main>;
  if (loading) return <main><p>Loading history...</p></main>;
  if (error) return <main><p role="alert">{error}</p></main>;

  if (links.length === 0) {
    return (
      <main>
        <h1>Payment History</h1>
        <p>You haven't created any payment links yet.</p>
        <a href="/create">Create your first payment link</a>
      </main>
    );
  }

  return (
    <main>
      <h1>Payment History</h1>
      <p>{total} total link{total !== 1 ? "s" : ""}</p>
      <table aria-label="Payment links history">
        <thead>
          <tr>
            <th scope="col">Amount</th>
            <th scope="col">Memo</th>
            <th scope="col">Status</th>
            <th scope="col">Created</th>
            <th scope="col">Expires</th>
            <th scope="col">Link</th>
          </tr>
        </thead>
        <tbody>
          {links.map((l) => (
            <tr key={l.token}>
              <td>{l.amount_ada} ADA</td>
              <td>{l.memo ?? "—"}</td>
              <td>{STATUS_LABELS[l.status] ?? l.status}</td>
              <td>{l.created_at ? new Date(l.created_at).toLocaleDateString() : "—"}</td>
              <td>{l.expires_at ? new Date(l.expires_at).toLocaleDateString() : "Never"}</td>
              <td><a href={`/pay/${l.token}`} target="_blank" rel="noreferrer">View</a></td>
            </tr>
          ))}
        </tbody>
      </table>

      <nav aria-label="Pagination">
        <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>Previous</button>
        <span>Page {page} of {Math.ceil(total / limit)}</span>
        <button onClick={() => setPage((p) => p + 1)} disabled={page * limit >= total}>Next</button>
      </nav>
    </main>
  );
}
