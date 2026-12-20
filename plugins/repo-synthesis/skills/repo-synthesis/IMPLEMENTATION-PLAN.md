# Implementation plan and acceptance gates

## Phase 1 — package and contract (complete)

- Create the parent skill, references, schemas, provenance, notices, fixtures, and UI metadata.
- Add the dependency-free normalized-record core.
- Gate with package validation and unit tests.

## Phase 2 — offline behavior (complete)

- Verify canonical URLs, recency windows, duplicate removal, source-health skips, capability decisions, evidence validation, and experiment plans.
- Keep fixtures deterministic and free of credentials.

## Phase 3 — host adapters

- Implement one approved adapter at a time for GitHub and official documentation first.
- Add Reddit, Hacker News, or other sources only when the target problem needs them.
- Each adapter must normalize into the schema, expose health, preserve URLs and revisions, and have fixture-backed failure tests.

## Phase 4 — live source adapters

- Research a representative software problem using approved GitHub and official-documentation adapters.
- Normalize source records, preserve revisions, report source health, and record unavailable coverage.
- Produce target-aware standalone or integration plans without assuming a particular harness, model, provider, or connector.

## Phase 5 — controlled prototype

- Prototype only the smallest durable message envelope, delivery retry, idempotency key, lease, and audit event needed by the chosen path.
- Test duplicate delivery, expiry, unauthorized sender, loop budget, offline peer, and artifact checksum cases.
- Keep the prototype isolated from production credentials and target writes.

## Acceptance criteria

- `python -m unittest discover -s tests -v` passes.
- `python scripts/validate_package.py` passes.
- Discovery reports recent and mature records, deduplicates canonical URLs, and preserves unauthorized skips.
- Compare emits capability-level decisions with evidence kinds, alternatives, test requirements, and confidence.
- Supersede emits a controlled experiment contract and does not call a paid provider.
- Stale-to-Living requires a relevant functional delta before recommending a fork.
- Installation instructions say what was packaged and what was not installed or live-tested.
