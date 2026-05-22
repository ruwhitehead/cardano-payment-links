# API Contract: Cardano Payment Links

**Date**: 2026-05-21 | **Phase**: 1

All endpoints are prefixed with `/api/v1`. Requests and responses use `application/json`. Authentication uses a session cookie issued by NextAuth.js.

---

## POST /api/v1/links

Create a new payment link.

**Authentication**: Required (Creator session)

**Request body**:
```json
{
  "receiving_address": "addr1...",
  "amount_lovelace": 5000000,
  "memo": "Invoice #42",
  "expires_at": "2026-06-01T00:00:00Z"
}
```

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| receiving_address | string | Yes | Validated Cardano mainnet Bech32 address |
| amount_lovelace | integer | Yes | Must be > 0 |
| memo | string | No | Max 200 characters |
| expires_at | ISO 8601 timestamp | No | Must be in the future |

**Response 201**:
```json
{
  "id": "uuid",
  "token": "abc123xyz789",
  "url": "https://example.com/pay/abc123xyz789",
  "receiving_address": "addr1...",
  "amount_lovelace": 5000000,
  "amount_ada": "5.000000",
  "memo": "Invoice #42",
  "status": "UNPAID",
  "expires_at": "2026-06-01T00:00:00Z",
  "created_at": "2026-05-21T10:00:00Z"
}
```

**Error responses**:
| Status | Reason |
|--------|--------|
| 400 | Invalid address, amount ≤ 0, memo too long, expires_at in the past |
| 401 | Not authenticated |

---

## GET /api/v1/links/:token

Get payment link details. Used by the pay page (no auth required).

**Authentication**: None

**Response 200**:
```json
{
  "token": "abc123xyz789",
  "receiving_address": "addr1...",
  "amount_lovelace": 5000000,
  "amount_ada": "5.000000",
  "memo": "Invoice #42",
  "status": "UNPAID",
  "expires_at": "2026-06-01T00:00:00Z"
}
```

**Error responses**:
| Status | Reason |
|--------|--------|
| 404 | Token not found |

---

## POST /api/v1/links/:token/pay

Record a payment submission for a link.

**Authentication**: None (payer does not need an account)

**Request body**:
```json
{
  "tx_hash": "a1b2c3...64hexchars"
}
```

**Response 201**:
```json
{
  "tx_hash": "a1b2c3...64hexchars",
  "status": "PENDING"
}
```

**Error responses**:
| Status | Reason |
|--------|--------|
| 400 | Invalid tx_hash format |
| 404 | Token not found |
| 409 | Link already has a submitted or confirmed payment |
| 410 | Link is expired |

---

## GET /api/v1/links/:token/status

Poll the current status of a payment link.

**Authentication**: None

**Response 200**:
```json
{
  "status": "PENDING",
  "tx_hash": "a1b2c3...64hexchars",
  "confirmed_at": null
}
```

**Error responses**:
| Status | Reason |
|--------|--------|
| 404 | Token not found |

---

## GET /api/v1/creators/me/links

Get the authenticated creator's payment link history.

**Authentication**: Required (Creator session)

**Query parameters**:
| Param | Type | Default | Notes |
|-------|------|---------|-------|
| page | integer | 1 | Pagination |
| limit | integer | 20 | Max 100 |

**Response 200**:
```json
{
  "links": [
    {
      "token": "abc123xyz789",
      "amount_lovelace": 5000000,
      "amount_ada": "5.000000",
      "memo": "Invoice #42",
      "status": "CONFIRMED",
      "expires_at": null,
      "created_at": "2026-05-21T10:00:00Z"
    }
  ],
  "total": 42,
  "page": 1,
  "limit": 20
}
```

**Error responses**:
| Status | Reason |
|--------|--------|
| 401 | Not authenticated |
