# Quickstart: Cardano Payment Links

**Date**: 2026-05-21

## Prerequisites

- Node.js 20+
- Docker (for local PostgreSQL)
- A Blockfrost project API key (testnet) — create one at blockfrost.io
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
   docker-compose up -d
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and set:
   - `DATABASE_URL` — PostgreSQL connection string (pre-filled for docker-compose default)
   - `BLOCKFROST_PROJECT_ID` — your Blockfrost testnet project ID
   - `NEXTAUTH_SECRET` — a random secret string
   - `NEXTAUTH_URL` — `http://localhost:3000`

4. **Run database migrations**
   ```bash
   npx prisma migrate dev
   ```

5. **Start the development servers**
   ```bash
   # In one terminal — backend API
   npm run dev:backend

   # In another terminal — frontend
   npm run dev:frontend
   ```

6. **Open the app**
   Navigate to `http://localhost:3000`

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

1. Sign in with a magic link (email sent to your configured test email)
2. Click **Create Payment Link**
3. Enter a testnet receiving address, an amount in ADA, and an optional memo
4. Copy the generated link and open it in a new browser tab
5. Connect your testnet wallet and submit the payment
6. Return to your history view to see the status update to CONFIRMED
