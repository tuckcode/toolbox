# Last30Days audit and adoption decision

Audit basis was the public repository README, current `skills/last30days/SKILL.md`, repository tree, and MIT license as viewed on 2026-12-19. A local clone was unavailable because this environment could not resolve `github.com`, so no upstream source files were copied and the exact commit was not pinned.

## Observed strengths

- Broad recent-research coverage across Reddit, X, YouTube, Hacker News, GitHub, and optional sources.
- A Python 3.12+ engine with explicit setup, source-health, and host dispatch guidance.
- Keyless paths for some sources, optional credentials for others, local SQLite storage, and citation-oriented synthesis.
- Explicit security and data-handling documentation, including optional remote reranking and browser-cookie consent.

## Adopted as behavior

- Source adapter boundary and health reporting.
- Configurable recency windows.
- Canonicalization, deduplication, corroboration, and local cache concepts.
- Explicit opt-in for credentials, paid providers, and browser-session sources.

## Adapted or reimplemented

- A small standard-library normalizer and evidence ledger in `scripts/repo_synthesis.py`.
- Engineering-specific candidate records and capability decisions.
- Offline experiment planning for Supersede.

## Omitted

- Social, shopping, celebrity, market, and personal-research adapters that do not serve repository engineering by default.
- Automatic provider selection or LLM reranking.
- Browser-cookie access, setup wizards, hosted publishing, and persistent remote integrations.
- Upstream branding and copied source code.

## Update process

Re-audit the upstream root skill, relevant scripts, dependency lockfile, license, and security/data-handling documentation before borrowing behavior. Record the reviewed revision and any new copied code in `PROVENANCE.md` and add license notices for each dependency.
