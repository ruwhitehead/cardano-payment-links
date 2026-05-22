# Tasks: Cardano Payment Links

**Input**: Design documents from `specs/001-cardano-payment-links/`

**Prerequisites**: plan.md ✅ | spec.md ✅ | research.md ✅ | data-model.md ✅ | contracts/api.md ✅ | quickstart.md ✅

**Tests**: Included — TDD is NON-NEGOTIABLE per the project constitution. Tests must be written and failing before implementation begins.

**Organization**: Tasks grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US5)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Monorepo initialization, tooling, and environment configuration

- [x] T001 Initialize monorepo with `backend/`, `frontend/`, `prisma/` directories per plan.md
- [x] T002 Initialize backend Node.js/TypeScript project in `backend/package.json` with Express, Prisma, Blockfrost SDK, Mesh.js dependencies
- [x] T003 Initialize frontend Next.js 14 TypeScript project in `frontend/package.json` with NextAuth.js and shadcn/ui
- [x] T004 [P] Configure ESLint + TypeScript strict mode for `backend/tsconfig.json` and `frontend/tsconfig.json`
- [x] T005 [P] Configure Jest for unit and integration tests in `backend/jest.config.ts`
- [x] T006 [P] Configure Playwright for e2e tests in `frontend/playwright.config.ts`
- [x] T007 Create `docker-compose.yml` for local PostgreSQL 16 instance
- [x] T008 Create `.env.example` with `DATABASE_URL`, `BLOCKFROST_PROJECT_ID`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`
- [x] T009 Create `prisma/schema.prisma` with Creator, PaymentLink, Payment models per `data-model.md`
- [x] T010 Run initial Prisma migration to create database schema

**Checkpoint**: `npm run dev:backend` and `npm run dev:frontend` both start without errors

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core backend infrastructure that MUST be complete before any user story

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T011 Implement Express app entry point and routing scaffold in `backend/src/app.ts`
- [x] T012 [P] Implement Prisma client singleton in `backend/src/models/db.ts`
- [x] T013 [P] Implement global error handler middleware mapping errors to human-readable responses in `backend/src/api/middleware/errorHandler.ts`
- [x] T014 [P] Implement request validation middleware using Zod in `backend/src/api/middleware/validate.ts`
- [x] T015 Implement Cardano address validation service using `@emurgo/cardano-serialization-lib-nodejs` in `backend/src/services/cardano/addressValidator.ts`
- [x] T016 Configure NextAuth.js magic link provider in `frontend/src/pages/api/auth/[...nextauth].ts`
- [x] T017 [P] Implement shared TypeScript types for API request/response contracts in `backend/src/types/api.ts`

**Checkpoint**: Backend API starts, database connects, address validator rejects invalid addresses, auth session is issued on magic link sign-in

---

## Phase 3: User Story 1 — Generate a Payment Link (Priority: P1) 🎯 MVP

**Goal**: An authenticated creator submits a receiving address, amount, and optional memo and receives a unique shareable URL.

**Independent Test**: POST `/api/v1/links` with a valid address and amount returns a 201 with a unique token and URL. Invalid address returns 400.

### Tests for User Story 1

> **Write these tests FIRST — they must FAIL before implementation begins**

- [x] T018 [P] [US1] Write unit tests for address validation service in `backend/tests/unit/cardano/addressValidator.test.ts`
- [x] T019 [P] [US1] Write unit tests for payment link creation service in `backend/tests/unit/payment/paymentLinkService.test.ts`
- [x] T020 [P] [US1] Write integration tests for `POST /api/v1/links` in `backend/tests/integration/links/createLink.test.ts`

### Implementation for User Story 1

- [x] T021 [US1] Implement `PaymentLinkService.create()` in `backend/src/services/payment/paymentLinkService.ts` (depends on T012, T015)
- [x] T022 [US1] Implement `POST /api/v1/links` endpoint with auth guard and Zod validation in `backend/src/api/links/createLink.ts` (depends on T021)
- [x] T023 [US1] Implement create payment link page with form (address, amount, memo) in `frontend/src/pages/create/index.tsx`
- [x] T024 [US1] Implement API client method `createLink()` in `frontend/src/services/api/linksClient.ts`
- [x] T025 [US1] Display generated shareable URL with copy-to-clipboard on success in `frontend/src/pages/create/index.tsx`

**Checkpoint**: Creator can sign in, fill the create form, submit, and receive a shareable URL. All US1 tests pass.

---

## Phase 4: User Story 2 — Pay via a Payment Link (Priority: P2)

**Goal**: A payer opens a payment link, connects a CIP-30 wallet, and submits a transaction.

**Independent Test**: Open a valid payment link URL, connect a testnet wallet, submit payment — transaction hash is returned and link status transitions to PENDING.

### Tests for User Story 2

> **Write these tests FIRST — they must FAIL before implementation begins**

- [x] T026 [P] [US2] Write unit tests for wallet connection service in `frontend/tests/unit/wallet/walletService.test.ts`
- [x] T027 [P] [US2] Write integration tests for `GET /api/v1/links/:token` in `backend/tests/integration/links/getLink.test.ts`
- [x] T028 [P] [US2] Write integration tests for `POST /api/v1/links/:token/pay` in `backend/tests/integration/payments/submitPayment.test.ts`
- [x] T029 [P] [US2] Write e2e test for full payer payment flow in `frontend/tests/e2e/paymentFlow.spec.ts`

### Implementation for User Story 2

- [x] T030 [US2] Implement `GET /api/v1/links/:token` endpoint (no auth) in `backend/src/api/links/getLink.ts`
- [x] T031 [US2] Implement CIP-30 wallet detection and connection service in `frontend/src/services/wallet/walletService.ts` (supports Nami, Eternl, Lace)
- [x] T032 [US2] Implement payment page displaying link details and wallet connect button in `frontend/src/pages/pay/[token].tsx`
- [x] T033 [US2] Implement transaction building and submission via Mesh.js in `frontend/src/services/wallet/transactionService.ts`
- [x] T034 [US2] Implement `POST /api/v1/links/:token/pay` endpoint to record submitted tx hash in `backend/src/api/payments/submitPayment.ts`
- [x] T035 [US2] Show confirmation screen with tx hash after successful submission in `frontend/src/pages/pay/[token].tsx`
- [x] T036 [US2] Map all wallet and submission errors to human-readable messages in `frontend/src/services/wallet/errorMapper.ts`

**Checkpoint**: Payer can open a payment link, connect wallet, submit payment, and see confirmation. All US2 tests pass.

---

## Phase 5: User Story 3 — Track Payment Status (Priority: P3)

**Goal**: Link creator can see real-time status of their payment link: UNPAID, PENDING, CONFIRMED, or EXPIRED.

**Independent Test**: After a testnet transaction is submitted, the link status transitions UNPAID → PENDING → CONFIRMED within 30 seconds of block inclusion.

### Tests for User Story 3

> **Write these tests FIRST — they must FAIL before implementation begins**

- [x] T037 [P] [US3] Write unit tests for Blockfrost tx polling service in `backend/tests/unit/cardano/txPoller.test.ts`
- [x] T038 [P] [US3] Write integration tests for `GET /api/v1/links/:token/status` in `backend/tests/integration/payments/getStatus.test.ts`

### Implementation for User Story 3

- [x] T039 [US3] Implement Blockfrost transaction status polling service (10s interval, exponential backoff) in `backend/src/services/cardano/txPoller.ts`
- [x] T040 [US3] Implement `PaymentLinkService.updateStatus()` to transition link states per `data-model.md` in `backend/src/services/payment/paymentLinkService.ts`
- [x] T041 [US3] Implement `GET /api/v1/links/:token/status` endpoint in `backend/src/api/payments/getStatus.ts`
- [x] T042 [US3] Implement status polling on the pay page with live status display in `frontend/src/pages/pay/[token].tsx`
- [x] T043 [US3] Add mempool-drop recovery: revert PENDING → UNPAID when tx dropped in `backend/src/services/cardano/txPoller.ts`

**Checkpoint**: Payment status updates live on-screen. Confirmed status appears within 30s of block inclusion. All US3 tests pass.

---

## Phase 6: User Story 4 — Payment Link Expiry (Priority: P4)

**Goal**: Creator can set an optional expiry time; expired links reject payment.

**Independent Test**: Create a link with a short expiry, wait for it to pass, confirm status is EXPIRED and payment attempt returns 410.

### Tests for User Story 4

> **Write these tests FIRST — they must FAIL before implementation begins**

- [x] T044 [P] [US4] Write unit tests for expiry enforcement in `backend/tests/unit/payment/expiryService.test.ts`
- [x] T045 [P] [US4] Write integration test that 410 is returned when paying an expired link in `backend/tests/integration/payments/expiredLink.test.ts`

### Implementation for User Story 4

- [x] T046 [US4] Add `expires_at` field to `POST /api/v1/links` request validation and `PaymentLinkService.create()` in `backend/src/services/payment/paymentLinkService.ts`
- [x] T047 [US4] Implement background expiry job to transition UNPAID/PENDING links to EXPIRED in `backend/src/services/payment/expiryService.ts`
- [x] T048 [US4] Enforce expiry check in `POST /api/v1/links/:token/pay` (return 410 if expired) in `backend/src/api/payments/submitPayment.ts`
- [x] T049 [US4] Add optional expiry date/time picker to create link form in `frontend/src/pages/create/index.tsx`
- [x] T050 [US4] Show expired state on payment page in `frontend/src/pages/pay/[token].tsx`

**Checkpoint**: Expired links show expired state to payers and reject payment submissions. All US4 tests pass.

---

## Phase 7: User Story 5 — Payment History (Priority: P5)

**Goal**: Authenticated creator can view all their payment links with statuses.

**Independent Test**: Create multiple links, view history — all links appear with correct amounts, memos, statuses, and dates. Empty state shows when no links exist.

### Tests for User Story 5

> **Write these tests FIRST — they must FAIL before implementation begins**

- [x] T051 [P] [US5] Write integration tests for `GET /api/v1/creators/me/links` in `backend/tests/integration/history/getHistory.test.ts`
- [x] T052 [P] [US5] Write e2e test for history page in `frontend/tests/e2e/history.spec.ts`

### Implementation for User Story 5

- [x] T053 [US5] Implement `GET /api/v1/creators/me/links` endpoint with pagination in `backend/src/api/history/getHistory.ts`
- [x] T054 [US5] Implement payment history page listing all links with status badges in `frontend/src/pages/history/index.tsx`
- [x] T055 [US5] Implement empty state on history page when no links exist in `frontend/src/pages/history/index.tsx`
- [x] T056 [US5] Implement API client method `getHistory()` in `frontend/src/services/api/linksClient.ts`

**Checkpoint**: Creator can navigate to history and see all their links with live statuses. All US5 tests pass.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: WCAG 2.1 AA accessibility, performance validation, security hardening, documentation

- [x] T057 [P] Audit all UI components for WCAG 2.1 AA compliance (keyboard navigation, contrast, ARIA labels) in `frontend/src/components/`
- [x] T058 [P] Add performance budget CI checks: link generation < 500ms p95, status < 2s p95, page load < 1s in `.github/workflows/`
- [x] T059 [P] Security review: confirm Blockfrost API key is never in client bundle or logs; confirm no private keys in memory beyond minimum scope
- [x] T060 [P] Add structured request logging (no sensitive data) in `backend/src/api/middleware/requestLogger.ts`
- [x] T061 Run quickstart.md end-to-end validation on testnet; update any outdated steps in `specs/001-cardano-payment-links/quickstart.md`
- [x] T062 [P] Write README.md at repo root with project overview, setup instructions, and link to quickstart.md

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 — BLOCKS all user stories
- **US1 (Phase 3)**: Depends on Phase 2 — first MVP increment
- **US2 (Phase 4)**: Depends on Phase 2; integrates with US1 (GET link endpoint)
- **US3 (Phase 5)**: Depends on US2 (requires submitted tx hash to poll)
- **US4 (Phase 6)**: Depends on Phase 2; independent of US2/US3
- **US5 (Phase 7)**: Depends on US1 (requires existing payment links)
- **Polish (Phase 8)**: Depends on all user stories

### Within Each User Story

1. Write tests → confirm they FAIL
2. Models / services
3. Endpoints
4. Frontend components
5. Integration

### Parallel Opportunities

```bash
# Phase 2 — run in parallel after Phase 1:
T012 Prisma client | T013 Error handler | T014 Validation middleware | T016 NextAuth | T017 Types

# Phase 3 — US1 tests in parallel before implementation:
T018 Address validator tests | T019 Service tests | T020 API integration tests

# Phase 4 — US2 tests in parallel:
T026 Wallet service tests | T027 GET link tests | T028 POST pay tests | T029 e2e test
```

---

## Implementation Strategy

### MVP (User Stories 1 + 2 only)

1. Phase 1: Setup
2. Phase 2: Foundational
3. Phase 3: US1 — Generate payment link
4. Phase 4: US2 — Pay via link
5. **STOP and VALIDATE** on testnet before continuing

### Incremental Delivery

| Increment | Stories | What payers and creators can do |
|-----------|---------|----------------------------------|
| MVP | US1 + US2 | Create links, make payments |
| v1.1 | + US3 | See real-time confirmation status |
| v1.2 | + US4 | Set expiring payment links |
| v1.3 | + US5 | View full payment history |

### Parallel Team Strategy

Once Phase 2 is complete:
- Developer A: US1 + US2 (core payment flow)
- Developer B: US3 + US4 (status tracking + expiry)
- Developer C: US5 + Polish

---

## Notes

- **[P]** tasks modify different files with no shared dependencies — safe to run concurrently
- **[Story]** label maps each task to its user story for traceability
- TDD is NON-NEGOTIABLE per constitution — tests must be written and failing before any implementation task in the same story begins
- Commit after each checkpoint
- Blockfrost API key must remain server-side at all times — never in client bundle
- All amounts must be stored and computed in lovelace; ADA display is presentation-layer only
