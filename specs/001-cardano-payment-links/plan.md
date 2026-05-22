# Implementation Plan: Cardano Payment Links

**Branch**: `001-cardano-payment-links` | **Date**: 2026-05-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-cardano-payment-links/spec.md`

## Summary

A web application that allows authenticated link creators to generate shareable Cardano payment URLs, and unauthenticated payers to connect a CIP-30 wallet and complete payment. Built as a full-stack TypeScript web application with a Next.js frontend, a Node.js/Express backend API, PostgreSQL for persistence, and Blockfrost as the Cardano chain data provider. Payment status is tracked by polling Blockfrost for transaction confirmation.

## Technical Context

**Language/Version**: TypeScript 5.x (frontend + backend)

**Primary Dependencies**: Next.js 14 (web framework), Express 4 (backend API), Prisma (ORM), Blockfrost SDK (Cardano chain queries), Mesh.js (CIP-30 wallet integration + transaction building), NextAuth.js (authentication)

**Storage**: PostgreSQL 16 — payment links, payment records, creator accounts

**Testing**: Jest (unit + integration), Playwright (end-to-end), Supertest (API integration)

**Target Platform**: Web (Node.js server + browser); mobile browser support required

**Project Type**: web-application (full-stack monorepo)

**Performance Goals**: Payment link generation < 500ms p95; transaction status resolution < 2s p95; page load < 1s p95

**Constraints**: No custody of funds — app never holds private keys or signs transactions; WCAG 2.1 AA accessibility; secrets never in logs or client bundles; Blockfrost API key server-side only

**Scale/Scope**: Multi-user, single-tenant for v1; Cardano mainnet + testnet support

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Code Quality | PASS | ESLint + TypeScript strict mode enforced in CI; zero-warnings policy applied |
| II. Test-First Development | PASS | TDD enforced; 80% coverage gate in CI; integration tests required for all Cardano transaction flows |
| III. UX Consistency | PASS | Single design system (shadcn/ui); WCAG 2.1 AA required; all blockchain errors mapped to human-readable messages |
| IV. Performance Requirements | PASS | 500ms p95 link generation, 2s p95 tx status, 1s page load defined as CI performance budget gates |
| V. Security & Correctness | PASS | No key custody; Cardano address validation at API boundary; Blockfrost key never in client bundle |

No violations. No complexity justification required.

## Project Structure

### Documentation (this feature)

```text
specs/001-cardano-payment-links/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── api.md           # Phase 1 output
└── tasks.md             # Phase 2 output (/speckit-tasks)
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── models/          # Prisma schema + domain types
│   ├── services/
│   │   ├── cardano/     # Blockfrost queries, tx status polling
│   │   └── payment/     # Payment link creation, status management
│   └── api/
│       ├── links/       # POST /links, GET /links/:token
│       ├── payments/    # POST /links/:token/pay, GET /links/:token/status
│       └── history/     # GET /creators/me/links
└── tests/
    ├── integration/     # API + Cardano service integration tests
    └── unit/            # Service and model unit tests

frontend/
├── src/
│   ├── components/      # Shared UI components (design system)
│   ├── pages/
│   │   ├── create/      # Payment link creation flow
│   │   ├── pay/[token]/ # Payer wallet connect + payment flow
│   │   └── history/     # Link creator history view
│   └── services/
│       ├── api/         # Backend API client
│       └── wallet/      # CIP-30 wallet detection + connection
└── tests/
    ├── e2e/             # Playwright end-to-end flows
    └── unit/            # Component + service unit tests

prisma/
└── schema.prisma        # Database schema

docker-compose.yml       # Local PostgreSQL
```

**Structure Decision**: Full-stack web application with separate backend (Express API) and frontend (Next.js). This separation keeps all Cardano and Blockfrost logic server-side, ensures the Blockfrost API key never reaches the browser, and allows independent scaling and testing of each layer.
