# Cardano Payment Links Constitution

## Core Principles

### I. Code Quality (NON-NEGOTIABLE)
All code must be clean, readable, and maintainable; Functions do one thing and do it well; No magic numbers or unexplained logic — use named constants and clear naming; Dead code is deleted, not commented out — this applies equally to unused dependencies in `package.json` (remove them, do not leave them installed); Every PR must pass linting and static analysis gates before review; Complexity must be justified in writing.

### II. Test-First Development (NON-NEGOTIABLE)
TDD mandatory: tests written and approved before implementation begins; Red-Green-Refactor cycle strictly enforced; Unit tests required for all business logic; Integration tests required for all Cardano transaction flows, payment link generation, and wallet interactions; Minimum 80% code coverage enforced at CI; No feature is complete without passing tests.

### III. User Experience Consistency
All user-facing interfaces follow a single, documented design language; Error messages are human-readable and actionable — never expose raw blockchain errors to end users; Payment link flows must be deterministic and reproducible; Loading states, confirmations, and failure modes are handled explicitly in every user-facing path; Accessibility standards (WCAG 2.1 AA) apply to all UI components.

### IV. Performance Requirements
Payment link generation: < 500ms p95; Transaction status resolution: < 2s p95; Page/component load: < 1s on a standard connection; All Cardano node or API calls must be non-blocking; Performance budgets are defined per feature and regression against them blocks merge.

### V. Security & Correctness
No private keys or mnemonics ever touch application memory beyond the minimum required scope; All inputs (amounts, addresses, metadata) are validated at system boundaries; Cardano address and transaction integrity checks are mandatory before any submission; Dependencies are pinned and audited; Secrets never appear in logs, errors, or client-side code.

**Secret hygiene (NON-NEGOTIABLE)**:
- `.env`, `.env.local`, `.env*.local`, and any file containing real credentials must be added to `.gitignore` before the first commit — not after
- `.env.example` is the canonical reference for all required environment variables; it must contain placeholder values only, never real secrets
- Any directory used by AI tooling (e.g. `.claude/`, `.specify/`) must be assessed for sensitive content and added to `.gitignore` before the repository is made public
- If a secret is accidentally committed: treat it as compromised immediately — rotate/invalidate it before removing it from git history; deletion alone is not sufficient

## Quality Gates

All pull requests must pass:
- Lint and static analysis (zero warnings policy)
- Full test suite (unit + integration)
- Performance budget checks
- Security scan (no new high/critical findings)
- Code review: on a team, minimum one peer approval; on a solo project, a written self-review in the PR description covering what changed, why, and what was tested

No exceptions without explicit written justification recorded in the PR or a spec Amendment.

## Specification Accuracy (NON-NEGOTIABLE)

Spec artefacts (`plan.md`, `tasks.md`, `spec.md`, `data-model.md`) must reflect the system as it actually exists — not as it was originally designed. When implementation diverges from the plan, the plan must be updated **before the relevant task is marked complete**.

**What constitutes a plan-level divergence** (must be recorded in `plan.md` as an Amendment):
- A primary dependency is replaced, upgraded to a major version, or supplemented with an adapter
- The authentication or authorisation mechanism changes
- The database schema diverges from `data-model.md` (new tables, renamed fields, removed models)
- A technology choice made in the plan is abandoned for a different one
- A constitutional constraint cannot be satisfied as originally specified (e.g., auth requires an external service that is unavailable)

**What does not require a plan amendment** (code-level decisions):
- Internal implementation details within a service (algorithm choice, loop structure, helper functions)
- Bug fixes that do not change the external contract
- Refactors that preserve behaviour

**Enforcement**: A task is not complete (`[x]`) until either (a) the implementation matches the plan, or (b) the plan has been amended to match the implementation. An unamended divergence is a constitution violation.

## Development Workflow

Feature branches cut from `main`; PRs are small and focused — one concern per PR; Commit messages are descriptive and reference the relevant spec or task; Breaking changes to payment link schemas or wallet APIs require a migration plan before merge; All Cardano-specific behaviour (fees, TTL, metadata) must be documented in the spec before implementation begins.

### Environment Constraints (must be captured in the plan before implementation begins)

The plan's Technical Context section must explicitly state the target deployment environment: operating system, CPU architecture, and runtime version (e.g. "Windows ARM64, Node.js 20"). Every primary dependency must be validated as compatible with that environment before it is written into the plan. Discovering an incompatibility during implementation — rather than during planning — is a planning failure, not an implementation failure, and requires a plan Amendment.

### External Service Dependencies

Any dependency on an external service (email provider, OAuth provider, third-party API) must be explicitly identified in the plan with:
1. **Availability validation**: confirmed the service is accessible in the target environment before the plan is written
2. **Fallback option**: an alternative that works with zero external services, for use if the primary cannot be configured

If no fallback exists and the service cannot be validated as available, the dependency must not be committed to in the plan. A feature that requires an unvalidated external service is not plannable until that service is confirmed.

## Governance

This constitution supersedes all other development practices; Amendments require documented rationale and a migration plan for existing work — on a team this requires peer approval, on a solo project the rationale recorded in the Amendment is sufficient; All PRs and reviews must verify compliance with these principles; Exceptions are rare and must be recorded.

**Version**: 1.1.0 | **Ratified**: 2026-05-21 | **Last Amended**: 2026-05-22

### Amendment Log

| Version | Date | Changes |
|---------|------|---------|
| 1.1.0 | 2026-05-22 | Added Specification Accuracy principle; extended dead code rule to cover unused dependencies; added secret hygiene specifics to Section V; replaced team-only language in Quality Gates and Governance with solo/team equivalents; added Environment Constraints and External Service Dependencies principles to Development Workflow |
| 1.0.0 | 2026-05-21 | Initial ratification |
