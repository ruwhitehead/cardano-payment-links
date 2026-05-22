# Research: Cardano Payment Links

**Date**: 2026-05-21 | **Phase**: 0

## Decision 1: Cardano Transaction Library

**Decision**: Mesh.js (`@meshsdk/core`)
**Rationale**: Mesh.js provides a high-level TypeScript API for CIP-30 wallet connection, transaction building, and submission. It abstracts the Cardano Serialization Library (CSL) complexity, has active maintenance, and is designed specifically for browser-based dApps. It handles multi-wallet support (Nami, Eternl, Lace) via a unified CIP-30 interface out of the box.
**Alternatives considered**:
- Lucid Evolution: Also viable, similar API surface. Mesh.js preferred for its broader wallet compatibility documentation and larger community.
- Raw CSL (`@emurgo/cardano-serialization-lib-browser`): Too low-level; requires manual CBOR serialisation. Complexity not justified.

## Decision 2: Cardano Chain Data Provider

**Decision**: Blockfrost (`@blockfrost/blockfrost-js`)
**Rationale**: Blockfrost is the most widely used Cardano API service, offers a generous free tier, has an official TypeScript SDK, and provides transaction submission, UTxO queries, and confirmation polling. No self-hosted node required for v1.
**Alternatives considered**:
- Koios: Free and decentralised, but TypeScript SDK less mature.
- Self-hosted Cardano node + Ogmios: Full control but operational overhead not justified for v1.

## Decision 3: Transaction Status Polling Strategy

**Decision**: Server-side polling loop against Blockfrost on a 10-second interval, with exponential backoff after 5 attempts.
**Rationale**: Blockfrost does not support webhooks on all plans. Server-side polling keeps the logic centralised and testable, avoids exposing Blockfrost keys to clients, and the 10s interval comfortably meets the 30-second confirmation acknowledgement requirement from the spec.
**Alternatives considered**:
- Client-side polling: Exposes Blockfrost API key; rejected for security reasons.
- Blockfrost webhooks: Available on paid plans only; deferred to post-v1.

## Decision 4: Authentication

**Decision**: NextAuth.js with email magic link (passwordless)
**Rationale**: Link creators need a lightweight, secure authentication mechanism. Magic link removes password management complexity, is suitable for a v1 product, and NextAuth.js integrates natively with Next.js and Prisma.
**Alternatives considered**:
- Username/password: More complex to secure correctly; not worth it for v1.
- OAuth (GitHub, Google): Adds third-party dependency; out of scope for v1 unless required.

## Decision 5: Payment Link URL Token

**Decision**: 12-character URL-safe random token (e.g. `abc123xyz789`) stored in the database, used as the link identifier in the URL (`/pay/abc123xyz789`).
**Rationale**: Short enough to share easily, long enough to resist brute-force enumeration (62^12 ≈ 3.2 × 10^21 combinations). UUID is an alternative but is longer and less user-friendly in URLs.
**Alternatives considered**:
- Sequential IDs: Enumerable; rejected for privacy reasons.
- UUID v4: More entropy but 36 characters — too long for a shareable URL.

## Decision 6: Address Validation

**Decision**: Validate Cardano addresses server-side using `@emurgo/cardano-serialization-lib-nodejs` at the API boundary on link creation.
**Rationale**: Client-side validation can be bypassed. Server-side validation using CSL ensures only structurally valid mainnet Bech32 addresses are accepted, satisfying FR-003 and the Security & Correctness constitution principle.
**Alternatives considered**:
- Regex-only validation: Insufficient; does not verify address network tag (mainnet vs testnet).
- Blockfrost address lookup: Adds latency and a network call to the validation path; CSL is synchronous and offline-capable.

## All Unknowns Resolved

No NEEDS CLARIFICATION items remain. Ready for Phase 1.
