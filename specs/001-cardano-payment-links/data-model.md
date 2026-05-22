# Data Model: Cardano Payment Links

**Date**: 2026-05-21 | **Phase**: 1

## Entities

### Creator

Represents an authenticated user who creates and manages payment links.

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| id | UUID | PK, non-null | Auto-generated |
| email | String | Unique, non-null | Used for magic link auth |
| created_at | Timestamp | Non-null | UTC |

**Relationships**: One Creator has many PaymentLinks.

---

### PaymentLink

Represents a shareable payment request.

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| id | UUID | PK, non-null | Auto-generated |
| token | String(12) | Unique, non-null, indexed | URL-safe random token used in shareable URL |
| creator_id | UUID | FK → Creator, non-null | Owner of the link |
| receiving_address | String | Non-null | Validated Cardano mainnet Bech32 address |
| amount_lovelace | BigInt | Non-null, > 0 | Always stored in lovelace; display layer converts to ADA |
| memo | String(200) | Nullable | Optional human-readable payment note |
| status | Enum | Non-null, default: UNPAID | One of: UNPAID, PENDING, CONFIRMED, EXPIRED |
| expires_at | Timestamp | Nullable | If null, link never expires |
| created_at | Timestamp | Non-null | UTC |
| updated_at | Timestamp | Non-null | UTC, updated on status change |

**Relationships**: One PaymentLink has at most one Payment (v1 — single payment per link).

**Validation rules**:
- `receiving_address` must pass CSL mainnet Bech32 validation before insert.
- `amount_lovelace` must be > 0 and representable as a BigInt.
- `expires_at` must be in the future at time of creation if provided.
- `memo` maximum 200 characters.

**State transitions**:
```
UNPAID → PENDING     (transaction submitted by payer)
PENDING → CONFIRMED  (transaction confirmed on-chain)
PENDING → UNPAID     (transaction dropped from mempool)
UNPAID → EXPIRED     (expires_at reached, via scheduled check)
PENDING → EXPIRED    (expires_at reached while pending — treated as dropped)
```

---

### Payment

Represents a transaction submitted against a PaymentLink.

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| id | UUID | PK, non-null | Auto-generated |
| link_id | UUID | FK → PaymentLink, non-null, unique | One payment per link (v1) |
| tx_hash | String(64) | Non-null, unique | Cardano transaction hash |
| status | Enum | Non-null | One of: SUBMITTED, CONFIRMED, DROPPED |
| submitted_at | Timestamp | Non-null | UTC |
| confirmed_at | Timestamp | Nullable | Set when on-chain confirmation detected |

**Relationships**: One Payment belongs to one PaymentLink.

**Validation rules**:
- `tx_hash` must be a valid 64-character hex string.
- Only one Payment record per PaymentLink (enforced via unique constraint on `link_id`).

---

## Key Constraints

- All monetary amounts stored as `BigInt` in lovelace. Display conversion (÷ 1,000,000) happens in the presentation layer only.
- All timestamps stored as UTC.
- `PaymentLink.token` is indexed for fast lookup on the pay page (high-read path).
- Expiry enforcement runs as a background job; it transitions UNPAID links to EXPIRED when `expires_at` is passed.
