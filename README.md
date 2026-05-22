# Cardano Payment Links

A web application that lets merchants and individuals generate shareable Cardano payment links. A link creator specifies a receiving wallet address, an ADA amount, and an optional memo. The resulting URL can be sent to a payer who opens it in a browser, connects their Cardano wallet, and completes the transaction on-chain.

I built this to try out using speckit to see what was possible.

---

## How it works

### For link creators

1. Sign in with a password (configured in `frontend/.env.local`)
2. Go to **Create Payment Link** and enter:
   - A receiving Cardano wallet address
   - An amount in ADA
   - An optional memo (e.g. "Invoice #42")
   - An optional expiry date
3. Copy the generated URL and share it with your payer
4. Track payment status in real time from your **Payment History** page

### For payers

1. Open the payment link URL in a browser
2. Review the payment details (amount in ADA and lovelace, memo)
3. Connect a compatible Cardano wallet (Nami, Eternl, or Lace)
4. Confirm and submit the transaction
5. The page updates automatically when the payment is confirmed on-chain

---

## Payment link states

| Status | Meaning |
|--------|---------|
| **Unpaid** | Link created, no payment submitted yet |
| **Pending** | Payer has submitted a transaction; waiting for on-chain confirmation |
| **Confirmed** | Transaction confirmed on the Cardano blockchain |
| **Expired** | The expiry time passed before payment was completed |

A pending payment that is dropped from the mempool automatically reverts to **Unpaid**.

---

## Key rules

- The application never holds private keys or signs transactions — all signing happens in the payer's wallet extension
- Amounts are always stored internally in **lovelace** (1 ADA = 1,000,000 lovelace); ADA display is for convenience only
- The Blockfrost API key is server-side only — never included in the client bundle
- Each payment link accepts one payment (v1)
- Links without an expiry remain active indefinitely
- Only valid Cardano addresses for the configured network are accepted when creating a link

---

## Local setup

See [specs/001-cardano-payment-links/quickstart.md](specs/001-cardano-payment-links/quickstart.md) for full setup instructions.

**Quick start:**

```bash
# 1. Start the database
docker compose up -d

# 2. Copy and fill in environment variables
cp .env.example .env
# edit .env — set BLOCKFROST_PROJECT_ID

# Create frontend/.env.local (see quickstart.md for full contents)
# Set AUTH_PASSWORD to a password of your choice

# 3. Install dependencies and migrate
npm install
npx prisma migrate dev

# 4. Start both servers
npm run dev:backend    # http://localhost:4000
npm run dev:frontend   # http://localhost:3001
```

Then open `http://localhost:3001` and sign in with your `AUTH_PASSWORD`.

---

## Tech stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, TypeScript, NextAuth.js (credentials) |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL 16 via Prisma 7 (driver adapter) |
| Cardano chain data | Blockfrost API |
| Wallet integration | Mesh.js (CIP-30) |
| Testing | Jest, Playwright |

---

## Network configuration

Set `BLOCKFROST_NETWORK` in your `.env` file:

| Value | Use for |
|-------|---------|
| `preprod` | Development and testing (free test ADA) |
| `preview` | Cutting-edge feature testing |
| `mainnet` | Production (real ADA) |

Get a free Blockfrost API key at [blockfrost.io](https://blockfrost.io). For development, create a **Preprod** project.

Free test ADA for Preprod: [faucet.cardano.org](https://faucet.cardano.org) — select Preprod and paste your wallet address.

---

## Project structure

```
backend/        Express API (Cardano logic, payment tracking)
frontend/       Next.js app (creator UI, payer payment page)
prisma/         Database schema and migrations
specs/          Design documents (spec, plan, tasks, data model, API contracts)
```

---

## Running tests

```bash
npm run test:unit          # unit tests (backend + frontend)
npm run test:integration   # integration tests (requires running database)
npm run test:e2e           # end-to-end tests (requires running app + wallet extension)
```
