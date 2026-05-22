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

---

## Amendments

> These sections record decisions that diverged from the original plan during implementation. The original plan text above is preserved as-is so the reasoning at design time remains visible.

### AMD-1 — Prisma upgrade to v7 + driver adapter (2026-05-21)

**Original plan**: `Prisma (ORM)` (implicitly Prisma 5, standard binary engine)

**What changed**: Upgraded to Prisma 7 with `@prisma/adapter-pg` pure-JS driver adapter.

**Why**: The Prisma 5 binary engine (`query_engine-windows.dll.node`) crashed at runtime on Windows ARM64 with `PrismaClientInitializationError: not a valid Win32 application`. Prisma 7 introduced a pure-JS driver adapter path that eliminates the native binary entirely.

**Impact on code**:
- `prisma/schema.prisma` — added `previewFeatures = ["driverAdapters"]` to generator block
- `prisma.config.ts` (new file at repo root) — required for Prisma 7 migrations; configures `datasource.url` and the `PrismaPg` adapter
- `frontend/src/lib/prisma.ts` — Prisma client instantiated with `new PrismaClient({ adapter: new PrismaPg(pool) })` rather than plain `new PrismaClient()`
- All `package.json` files updated: `@prisma/client` and `prisma` pinned to `^7.x`, `@prisma/adapter-pg` added

**Lesson**: Deployment platform constraints (OS/architecture) should be captured in the plan's **Constraints** section at design time, not discovered during implementation.

---

### AMD-2 — Authentication method pivot: magic link → Google OAuth → password (2026-05-21)

**Original plan**: `NextAuth.js (authentication)` (implicitly magic link / email provider, as specified in T016)

**What changed**: Final implementation uses `CredentialsProvider` with a bcrypt-hashed password stored in `AUTH_PASSWORD` env var. JWT sessions (no database session table needed).

**Why — three-stage failure**:
1. **Magic link (EmailProvider)**: Required `nodemailer` and a working SMTP server. Not available in the local dev environment; abandoned immediately.
2. **Google OAuth**: Set up Google Cloud Console credentials; OAuth consent screen in Testing mode caused `access_denied` for the test account. Resolving this requires Google verification of the app (days-long process) — not appropriate for a learning project.
3. **CredentialsProvider (password)**: Works with zero external dependencies. Single `AUTH_PASSWORD` env var. Appropriate for a single-creator personal tool.

**Impact on code**:
- `frontend/src/pages/api/auth/[...nextauth].ts` — replaced `EmailProvider` with `CredentialsProvider`; switched from database sessions to JWT sessions
- `frontend/.env.local` — added `AUTH_EMAIL` and `AUTH_PASSWORD`; `DATABASE_URL` still required for PaymentLink/Payment persistence (not for sessions)
- `@next-auth/prisma-adapter` — installed but no longer used for session management; can be removed in a future cleanup
- `frontend/src/pages/index.tsx` — sign-in form updated to show email + password fields

**Lesson**: Authentication method should be treated as a first-class architectural decision in the plan, with explicit fallback options ranked by complexity and external-service dependency. The spec said "magic link" without validating that SMTP was available.

---

### AMD-3 — Data model: Creator model replaced by NextAuth User (2026-05-21)

**Original plan**: `creator accounts` in storage; implied a custom `Creator` table

**What changed**: The `Creator` table was replaced entirely by NextAuth's standard schema: `User`, `Account`, `Session`, `VerificationToken`. Payment links reference `userId` (foreign key to `User`) rather than `creatorId`.

**Why**: NextAuth v4's PrismaAdapter requires its own specific table structure. Maintaining a parallel `Creator` table would have required duplicating user identity across two tables. Once authentication shifted to CredentialsProvider + JWT, the `Session` and `VerificationToken` tables became unnecessary too — but `User` was retained as the identity anchor for payment links.

**Impact on code**:
- `prisma/schema.prisma` — `Creator` model removed; `User`, `Account`, `Session`, `VerificationToken` models added per NextAuth spec; `PaymentLink.creatorId` renamed to `PaymentLink.userId`
- `backend/src/services/payment/paymentLinkService.ts` — all `creatorId` references renamed to `userId`
- `frontend/src/services/api/linksClient.ts` — request header changed from `x-creator-id` to `x-user-id`
- `backend/src/api/middleware/` — auth guard updated to read `x-user-id`

**Lesson**: When using an opinionated library like NextAuth with its own schema requirements, treat its data model as a constraint in the plan from the start — not as an implementation detail to resolve later.
