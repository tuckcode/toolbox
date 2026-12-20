# Repo Synthesis

Repo Synthesis is a reusable, harness-agnostic engineering skill for finding, auditing, comparing, and combining software capabilities. It ships with a deterministic offline core so schema, recency, deduplication, evidence, and experiment planning can be tested without credentials or paid services.

## Quick use

```powershell
python scripts/repo_synthesis.py discover --input fixtures/stale-to-living.json --goal "durable maintained messaging implementation" --window-days 30
python scripts/repo_synthesis.py compare --input fixtures/stale-to-living.json --goal "durable maintained messaging implementation" --mode integration
python scripts/repo_synthesis.py supersede --baseline fixtures/ocr-baseline.json --candidates fixtures/ocr-candidates.json --goal "architectural PDF OCR"
```

The commands print concise Markdown. Add `--json` for validated machine-readable output. Live retrieval is intentionally outside the core script. A host adapter may supply normalized records through the documented schema.

## Package layout

- `SKILL.md` is the entrypoint.
- `references/` contains workflow, schema, portability, and upstream audit guidance.
- `scripts/repo_synthesis.py` is the dependency-free deterministic core.
- `tests/` covers offline behavior.
- `fixtures/` contains stale-repository and synthetic OCR benchmark examples.
- `PROVENANCE.md` and `THIRD_PARTY_NOTICES/` record the Last30Days audit and license.

## Validate

```powershell
python -m unittest discover -s tests -v
python scripts/validate_package.py
```

## Installation

Copy the `repo-synthesis` directory into the host's skill directory or upload it using that host's skill installer. This workspace contains the package and does not claim installation into a host directory.
