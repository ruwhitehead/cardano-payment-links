# Cardano Payment Links

A web application that lets merchants and individuals generate shareable Cardano payment links. A link creator specifies a receiving wallet address, an ADA amount, and an optional memo. The resulting URL can be sent to a payer who opens it in a browser, connects their Cardano wallet, and completes the transaction on-chain.

---

## How it works

### For link creators

1. Sign in with a magic link (passwordless — an email is sent to you)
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
- Each payment link accepts one payment (v1)
- Links without an expiry remain active indefinitely
- Only valid Cardano addresses for the configured network are accepted when creating a link

---

## Local setup

See [specs/001-cardano-payment-links/quickstart.md](specs/001-cardano-payment-links/quickstart.md) for full setup instructions.

**Quick start:**

```powershell
copy .env.example .env        # fill in BLOCKFROST_PROJECT_ID
docker-compose up -d          # start PostgreSQL
npm install                   # install all dependencies
npx prisma migrate dev --name init   # create database tables
npm run dev:backend           # backend API on port 4000
npm run dev:frontend          # frontend on port 3000
```

Then open `http://localhost:3000`.

---

## Tech stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, TypeScript, NextAuth.js |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL 16 via Prisma ORM |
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

```powershell
npm run test:unit          # unit tests (backend + frontend)
npm run test:integration   # integration tests (requires running database)
npm run test:e2e           # end-to-end tests (requires running app + wallet extension)
```
