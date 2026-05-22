# Cardano Payment Links Constitution

## Core Principles

### I. Code Quality (NON-NEGOTIABLE)
All code must be clean, readable, and maintainable; Functions do one thing and do it well; No magic numbers or unexplained logic — use named constants and clear naming; Dead code is deleted, not commented out; Every PR must pass linting and static analysis gates before review; Complexity must be justified in writing.

### II. Test-First Development (NON-NEGOTIABLE)
TDD mandatory: tests written and approved before implementation begins; Red-Green-Refactor cycle strictly enforced; Unit tests required for all business logic; Integration tests required for all Cardano transaction flows, payment link generation, and wallet interactions; Minimum 80% code coverage enforced at CI; No feature is complete without passing tests.

### III. User Experience Consistency
All user-facing interfaces follow a single, documented design language; Error messages are human-readable and actionable — never expose raw blockchain errors to end users; Payment link flows must be deterministic and reproducible; Loading states, confirmations, and failure modes are handled explicitly in every user-facing path; Accessibility standards (WCAG 2.1 AA) apply to all UI components.

### IV. Performance Requirements
Payment link generation: < 500ms p95; Transaction status resolution: < 2s p95; Page/component load: < 1s on a standard connection; All Cardano node or API calls must be non-blocking; Performance budgets are defined per feature and regression against them blocks merge.

### V. Security & Correctness
No private keys or mnemonics ever touch application memory beyond the minimum required scope; All inputs (amounts, addresses, metadata) are validated at system boundaries; Cardano address and transaction integrity checks are mandatory before any submission; Dependencies are pinned and audited; Secrets never appear in logs, errors, or client-side code.

## Quality Gates

All pull requests must pass:
- Lint and static analysis (zero warnings policy)
- Full test suite (unit + integration)
- Performance budget checks
- Security scan (no new high/critical findings)
- Peer code review (minimum one approval)

No exceptions without explicit written justification and tech lead sign-off.

## Development Workflow

Feature branches cut from `main`; PRs are small and focused — one concern per PR; Commit messages are descriptive and reference the relevant spec or task; Breaking changes to payment link schemas or wallet APIs require a migration plan before merge; All Cardano-specific behaviour (fees, TTL, metadata) must be documented in the spec before implementation begins.

## Governance

This constitution supersedes all other development practices; Amendments require documented rationale, team approval, and a migration plan for existing work; All PRs and reviews must verify compliance with these principles; Exceptions are rare and must be recorded.

**Version**: 1.0.0 | **Ratified**: 2026-05-21 | **Last Amended**: 2026-05-21
