# Design review

## Kept

- Frontier-first discovery followed by foundation and lineage tracing.
- Capability-level selection and explicit rejected alternatives.
- Separate standalone, integration, consolidation, upgrade, and Supersede modes.
- Provenance and evidence labels that prevent a README claim from being presented as a run result.
- A replaceable discovery interface with deterministic offline tests.

## Simplified

- One parent skill with references instead of many slash-command skills.
- Standard-library core instead of a service, database, or required third-party runtime.
- Host-supplied live adapters instead of embedding credentials and a large set of social APIs.
- Human-readable Markdown by default and JSON only when requested.

## Added

- Stale-to-Living sub-skill for maintained forks and independent replacements.
- Maintained-fork gate based on sustained activity, relevant functional deltas, tests or CI, license, and target fit.
- Explicit source-health and unauthorized-skip representation.
- Baseline-versus-candidate experiment contract that separates infrastructure failures from product results.

## Deferred

- Live GitHub, Reddit, X, and web adapters. Their implementation depends on the host's approved connectors and credentials.
- A persistent synthesis ledger. The schema is ready, but a database would add operational cost before a real refresh workload exists.

## Material limitation

The Last30Days source audit used public web views because this environment could not resolve GitHub for a local clone. No upstream source was copied and the exact upstream revision remains unpinned. A future update should repeat the audit against a locally fetched, pinned revision before adopting implementation code.
