const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "Request failed");
  return data as T;
}

export interface LinkSummary {
  token: string;
  receiving_address: string;
  amount_lovelace: string;
  amount_ada: string;
  memo: string | null;
  status: string;
  expires_at: string | null;
  created_at?: string;
}

export interface CreateLinkPayload {
  receiving_address: string;
  amount_lovelace: number;
  memo?: string;
  expires_at?: string;
}

export async function createLink(payload: CreateLinkPayload, userId: string) {
  return apiFetch<LinkSummary & { id: string; url: string }>("/links", {
    method: "POST",
    body: JSON.stringify(payload),
    headers: { "x-user-id": userId },
  });
}

export async function getLink(token: string) {
  return apiFetch<LinkSummary & { tx_hash: string | null; confirmed_at: string | null }>(
    `/links/${token}`
  );
}

export async function submitPayment(token: string, txHash: string) {
  return apiFetch<{ tx_hash: string; status: string }>(`/links/${token}/pay`, {
    method: "POST",
    body: JSON.stringify({ tx_hash: txHash }),
  });
}

export async function getLinkStatus(token: string) {
  return apiFetch<{ status: string; tx_hash: string | null; confirmed_at: string | null }>(
    `/links/${token}/status`
  );
}

export async function getHistory(userId: string, page = 1, limit = 20) {
  return apiFetch<{ links: LinkSummary[]; total: number; page: number; limit: number }>(
    `/creators/me/links?page=${page}&limit=${limit}`,
    { headers: { "x-user-id": userId } }
  );
}
