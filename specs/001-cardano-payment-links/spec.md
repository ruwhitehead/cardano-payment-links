# Feature Specification: Cardano Payment Links

**Feature Branch**: `001-cardano-payment-links`

**Created**: 2026-05-21

**Status**: Draft

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Generate a Payment Link (Priority: P1)

A link creator enters a receiving wallet address, an amount in ADA, and an optional memo, and receives a unique shareable URL they can send to a payer.

**Why this priority**: This is the core capability of the product. Without it, no other story is possible. An MVP is viable with just this story plus P2.

**Independent Test**: Can be fully tested by creating a payment link with a valid address and amount and confirming a unique URL is returned with correct details.

**Acceptance Scenarios**:

1. **Given** a link creator is authenticated, **When** they submit a valid receiving address, a positive ADA amount, and an optional memo, **Then** a unique shareable URL is generated and displayed.
2. **Given** a link creator submits an invalid or non-mainnet Cardano address, **When** they attempt to create the link, **Then** a human-readable validation error is shown and no link is created.
3. **Given** a link creator submits a zero or negative amount, **When** they attempt to create the link, **Then** a validation error is shown and no link is created.

---

### User Story 2 - Pay via a Payment Link (Priority: P2)

A payer opens a payment link in a browser, reviews the payment details (recipient, amount in ADA and lovelace, memo), connects their Cardano wallet, and submits the transaction.

**Why this priority**: Without a payment flow the product delivers no value to payers. Together with P1 this forms a complete MVP.

**Independent Test**: Can be fully tested on testnet by opening a valid payment link, connecting a wallet, and submitting a transaction — confirming the transaction is broadcast without error.

**Acceptance Scenarios**:

1. **Given** a payer opens a valid payment link, **When** the page loads, **Then** they see the payment amount in both ADA and lovelace, the optional memo, and a prompt to connect their wallet.
2. **Given** a payer connects a compatible wallet with sufficient funds, **When** they confirm the payment, **Then** the transaction is submitted and the payer sees a confirmation screen.
3. **Given** a payer connects a wallet with insufficient funds to cover the amount plus fees, **When** they attempt to confirm, **Then** a human-readable error is shown and no transaction is submitted.
4. **Given** a payer opens an expired payment link, **When** the page loads, **Then** they see an expired status and cannot submit a payment.

---

### User Story 3 - Track Payment Status (Priority: P3)

A link creator can view the real-time status of any payment link they created: unpaid, pending (transaction submitted), confirmed (on-chain), or expired.

**Why this priority**: Link creators need confidence that payment has been received. This story makes the product useful for commerce scenarios.

**Independent Test**: Can be fully tested by creating a link, submitting a testnet payment, and confirming the status transitions from unpaid → pending → confirmed within the expected timeframe.

**Acceptance Scenarios**:

1. **Given** a payment link has received no payment, **When** the link creator views it, **Then** the status shows as unpaid.
2. **Given** a payer has submitted a transaction but it has not yet been confirmed on-chain, **When** the link creator views the link, **Then** the status shows as pending.
3. **Given** a transaction has been confirmed on-chain, **When** the link creator views the link, **Then** the status shows as confirmed within 30 seconds of block inclusion.
4. **Given** a submitted transaction is dropped from the mempool, **When** the status is checked, **Then** the link reverts to unpaid and the link creator is informed.

---

### User Story 4 - Payment Link Expiry (Priority: P4)

A link creator can optionally set an expiry date and time when creating a payment link. After expiry the link shows as expired and rejects new payments.

**Why this priority**: Expiry is important for time-sensitive payment scenarios (invoices, events) but is not required for an MVP.

**Independent Test**: Can be fully tested by creating a link with a short expiry, waiting for it to expire, and confirming a payer cannot complete payment.

**Acceptance Scenarios**:

1. **Given** a link creator sets an expiry time when creating a link, **When** the expiry time passes, **Then** the link status changes to expired automatically.
2. **Given** a link has expired, **When** a payer attempts to pay, **Then** they see an expired message and the payment flow is blocked.
3. **Given** a link has no expiry set, **When** viewed after any amount of time, **Then** the link remains active indefinitely.

---

### User Story 5 - Payment History (Priority: P5)

A link creator can view a list of all payment links they have created, along with each link's current status, amount, and creation date.

**Why this priority**: Useful for managing multiple payments but not required for an MVP.

**Independent Test**: Can be fully tested by creating multiple payment links and confirming all appear in the history view with correct statuses.

**Acceptance Scenarios**:

1. **Given** a link creator has created one or more payment links, **When** they view their payment history, **Then** all links are listed with amount, memo, status, and creation date.
2. **Given** a link creator has no payment links, **When** they view payment history, **Then** an empty state is shown with a prompt to create their first link.

---

### Edge Cases

- What happens when a submitted transaction is dropped from the mempool before confirmation?
- How does the system handle a payer opening an expired link?
- What happens if a payer's wallet has insufficient ADA to cover both the payment amount and transaction fees?
- How does the system handle a network timeout when checking transaction status?
- What happens if a payer pays a link twice (duplicate payment)?
- How does the system handle a receiving address that is valid on testnet but not mainnet?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow authenticated users to create a payment link by specifying a receiving address, an amount in ADA, and an optional memo.
- **FR-002**: System MUST generate a unique, shareable URL for each payment link created.
- **FR-003**: System MUST validate that the receiving address is a valid Cardano mainnet address before creating a link.
- **FR-004**: System MUST validate that the payment amount is a positive value before creating a link.
- **FR-005**: System MUST allow unauthenticated payers to open a payment link and view all payment details.
- **FR-006**: System MUST display payment amounts in both ADA and lovelace on the payment page.
- **FR-007**: System MUST allow payers to connect a compatible Cardano browser wallet to complete payment.
- **FR-008**: System MUST validate that a connected wallet has sufficient funds to cover the amount and estimated fees before allowing payment submission.
- **FR-009**: System MUST submit the payment transaction on behalf of the payer upon confirmation.
- **FR-010**: System MUST track the status of each payment link as one of: unpaid, pending, confirmed, or expired.
- **FR-011**: System MUST update payment status to confirmed within 30 seconds of on-chain block inclusion.
- **FR-012**: System MUST revert a pending payment link to unpaid if the submitted transaction is dropped from the mempool.
- **FR-013**: System MUST allow link creators to optionally set an expiry date and time on a payment link.
- **FR-014**: System MUST prevent payment submission on expired links.
- **FR-015**: System MUST allow authenticated link creators to view a history of all their payment links and statuses.
- **FR-016**: System MUST surface human-readable, actionable error messages for all failure scenarios — no raw blockchain errors exposed to users.

### Key Entities

- **Payment Link**: Represents a shareable payment request. Key attributes: unique URL identifier, receiving address, amount (in lovelace), optional memo, status, optional expiry, creation timestamp.
- **Payment**: Represents a submitted transaction against a link. Key attributes: transaction reference, status, confirmation timestamp, associated link.
- **Link Creator**: An authenticated user who creates and manages payment links. Key attributes: identity, list of owned payment links.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A link creator can generate a shareable payment link in under 30 seconds from opening the creation form to receiving the URL.
- **SC-002**: A payer can complete a payment in under 3 minutes from opening the link to transaction submission confirmation.
- **SC-003**: Payment status reflects on-chain confirmation within 30 seconds of block inclusion.
- **SC-004**: 95% of payers successfully complete the payment flow on first attempt without encountering an unhandled error.
- **SC-005**: Payment link generation completes in under 500ms at the 95th percentile.
- **SC-006**: Transaction status resolves in under 2 seconds at the 95th percentile.
- **SC-007**: All user-facing pages load in under 1 second on a standard broadband connection.
- **SC-008**: Zero instances of raw blockchain error messages surfaced to end users.

## Assumptions

- ADA is the only supported currency for v1; native token support is out of scope.
- Link creators must be authenticated to create and view payment links; payers require no account.
- A single payment per link is the default behaviour; multi-payment (recurring) links are out of scope for v1.
- Cardano mainnet is the primary target environment; testnet support is required for development and testing purposes.
- Compatible wallets are those supporting the standard Cardano browser wallet extension interface; hardware wallet direct integration is out of scope for v1.
- Mobile browser support is required; a native mobile app is out of scope for v1.
- Link creator notification of payment is via in-app status update only; email and webhook notifications are out of scope for v1.
- A link with no expiry set remains active indefinitely until manually managed.
