#!/usr/bin/env python3
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[1]
required = ["SKILL.md", "README.md", "PROVENANCE.md", "references/workflows.md", "references/schemas.md", "references/stale-to-living.md", "scripts/repo_synthesis.py", "THIRD_PARTY_NOTICES/LAST30DAYS-MIT.txt"]
missing = [p for p in required if not (root / p).is_file()]
skill = (root / "SKILL.md").read_text(encoding="utf-8") if not missing else ""
errors = missing[:]
if skill and not skill.startswith("---\n"):
    errors.append("SKILL.md lacks YAML frontmatter")
if skill and "name: repo-synthesis" not in skill:
    errors.append("SKILL.md has wrong name")
if errors:
    print("invalid package")
    for error in errors:
        print(f"- {error}")
    raise SystemExit(1)
print(f"valid package: {root}")
