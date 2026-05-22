# Quickstart: Cardano Payment Links

**Updated**: 2026-05-22

## Prerequisites

- Node.js 20+
- Docker Desktop (for local PostgreSQL)
- A Blockfrost project API key — create one free at [blockfrost.io](https://blockfrost.io), select **Preprod** network
- A CIP-30 compatible Cardano wallet browser extension (Nami, Eternl, or Lace) for end-to-end testing

## Local Setup

1. **Clone and install dependencies**
   ```bash
   git clone <repo>
   cd cardano-payment-links
   npm install
   ```

2. **Start the database**
   ```bash
   docker compose up -d
   ```

3. **Configure root environment variables**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and set:
   - `BLOCKFROST_PROJECT_ID` — your Blockfrost Preprod project ID (starts with `preprod`)
   - `BLOCKFROST_NETWORK` — `preprod`
   - `NEXTAUTH_SECRET` — any random string
   - Everything else is pre-filled for the local Docker setup

4. **Configure frontend environment variables**
   ```bash
   cp frontend/.env.local.example frontend/.env.local
   ```
   > If `.env.local.example` doesn't exist, create `frontend/.env.local` with:
   ```
   DATABASE_URL="postgresql://cardano_pay:cardano_pay@localhost:5432/cardano_payment_links"
   NEXTAUTH_SECRET="same-value-as-root-env"
   NEXTAUTH_URL="http://localhost:3001"
   AUTH_EMAIL="your@email.com"
   AUTH_PASSWORD="choose-a-password"
   NEXT_PUBLIC_API_URL="http://localhost:4000/api/v1"
   ```

5. **Run database migrations**
   ```bash
   npx prisma migrate dev
   ```

6. **Start the development servers**
   ```bash
   # In one terminal — backend API (port 4000)
   npm run dev:backend

   # In another terminal — frontend (port 3001)
   npm run dev:frontend
   ```

7. **Open the app**
   Navigate to `http://localhost:3001`

## Running Tests

```bash
# Unit tests
npm run test:unit

# Integration tests (requires running database)
npm run test:integration

# End-to-end tests (requires running app + wallet extension)
npm run test:e2e
```

## Creating a Test Payment Link

1. Go to `http://localhost:3001` and click **Sign in**
2. Enter the password you set in `AUTH_PASSWORD`
3. Click **Create Payment Link**
4. Enter a Preprod testnet receiving address, an amount in ADA, and an optional memo
5. Copy the generated link and open it in a new browser tab
6. Connect your testnet wallet and submit the payment
7. Return to **Payment History** to see the status update to CONFIRMED

## Getting Free Testnet ADA

For testing payments on Preprod, request free test ADA from the Cardano faucet:
[faucet.cardano.org](https://faucet.cardano.org) — select **Preprod** and paste your wallet address.
