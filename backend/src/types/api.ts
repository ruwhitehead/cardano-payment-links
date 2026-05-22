export interface CreateLinkRequest {
  receiving_address: string;
  amount_lovelace: number;
  memo?: string;
  expires_at?: string;
}

export interface CreateLinkResponse {
  id: string;
  token: string;
  url: string;
  receiving_address: string;
  amount_lovelace: string;
  amount_ada: string;
  memo: string | null;
  status: string;
  expires_at: string | null;
  created_at: string;
}

export interface GetLinkResponse {
  token: string;
  receiving_address: string;
  amount_lovelace: string;
  amount_ada: string;
  memo: string | null;
  status: string;
  expires_at: string | null;
}

export interface SubmitPaymentRequest {
  tx_hash: string;
}

export interface SubmitPaymentResponse {
  tx_hash: string;
  status: string;
}

export interface GetStatusResponse {
  status: string;
  tx_hash: string | null;
  confirmed_at: string | null;
}

export interface GetHistoryResponse {
  links: GetLinkResponse[];
  total: number;
  page: number;
  limit: number;
}

export interface ApiError {
  error: string;
  message: string;
}
