# Workflows

## Common pipeline

1. Define the goal, target, constraints, permissions, budget, and success criteria.
2. Discover in recent windows of 7, 30, 90, 365 days, then unrestricted history. Expand from leads to standards, upstreams, forks, alternatives, and specialists.
3. Normalize source records and deduplicate by canonical URL, repository identity, or content fingerprint. Preserve corroborating sources.
4. Map candidates by capability and inspect the target architecture when applicable.
5. Audit source, tests, dependencies, release history, license, security, and failure modes.
6. Record capability-level decisions and a readable ledger.
7. Synthesize boundaries, data flow, compatibility, rollout, fallback, and observability.
8. Challenge the result and run bounded experiments for consequential uncertainty.
9. Produce a roadmap and verification report. Re-run only impacted claims on refresh.

## Stop conditions

Stop discovery when each high-priority capability has at least one source-verified candidate or a documented gap, new searches produce duplicates or lower-evidence variants, or the configured budget is reached. Keep an explicit unknown instead of filling a quota.

## Mode differences

| Mode | Required target inspection | Writes | Minimum output |
| --- | --- | --- | --- |
| Discovery | Optional | No | Candidate catalog, source health, evidence gaps |
| Standalone | Requirements and constraints | Only in implementation mode | Architecture, capability ledger, roadmap |
| Integration | Required | Only in implementation mode | Extension points, migration impact, compatibility tests |
| Upgrade | Required baseline | Only in implementation mode | Baseline, alternatives, experiment, rollback |
| Consolidation | All selected projects | Only in implementation mode | Duplicate map, retained boundaries, migration |
| Supersede | Required dependency and workload | Only in implementation mode | Baseline-versus-candidate matrix and decision gate |

