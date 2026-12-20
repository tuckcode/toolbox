#!/usr/bin/env python3
"""Deterministic, offline core for Repo Synthesis.

Live source adapters belong to the host. This module consumes normalized JSON so
the important decisions can be tested without credentials or network access.
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit

EVIDENCE = {"documented", "source-verified", "test-supported", "experimentally-verified", "production-evidenced", "unknown"}
DECISIONS = {"adopt", "adapt", "combine", "reimplement", "reject", "retain existing", "experiment/defer"}


def parse_date(value: str | None) -> dt.datetime | None:
    if not value:
        return None
    try:
        return dt.datetime.fromisoformat(value.replace("Z", "+00:00")).astimezone(dt.timezone.utc)
    except ValueError:
        return None


def canonical_url(url: str) -> str:
    p = urlsplit(url.strip())
    host = p.netloc.lower().removeprefix("www.")
    path = re.sub(r"/+", "/", p.path).rstrip("/")
    if host == "github.com":
        path = path.removesuffix(".git").lower()
    return urlunsplit((p.scheme.lower() or "https", host, path, "", ""))


def fingerprint(item: dict) -> str:
    key = "|".join([str(item.get("title", "")).lower(), str(item.get("summary", "")).lower(), ",".join(sorted(item.get("capabilities", [])))])
    return hashlib.sha256(key.encode()).hexdigest()[:16]


def normalize(item: dict) -> dict:
    if not item.get("id") or not item.get("url"):
        raise ValueError("each record needs id and url")
    evidence = item.get("evidence") or []
    for e in evidence:
        if e.get("kind", "unknown") not in EVIDENCE:
            raise ValueError(f"unknown evidence kind: {e.get('kind')}")
    out = dict(item)
    out["url"] = canonical_url(item["url"])
    out["capabilities"] = sorted({str(c).strip().lower() for c in item.get("capabilities", []) if str(c).strip()})
    out["evidence"] = evidence
    out["fingerprint"] = fingerprint(out)
    out["source"] = item.get("source", "unknown")
    out["status"] = item.get("status", "unknown")
    return out


def load_records(path: str) -> list[dict]:
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    if isinstance(data, dict):
        data = data.get("records", [data])
    if not isinstance(data, list):
        raise ValueError("input must be a JSON array or an object with records")
    return [normalize(x) for x in data]


def dedupe(records: list[dict]) -> tuple[list[dict], int]:
    seen_url: set[str] = set()
    seen_fp: set[str] = set()
    kept = []
    removed = 0
    for record in records:
        if record["url"] in seen_url or record["fingerprint"] in seen_fp:
            removed += 1
            continue
        seen_url.add(record["url"])
        seen_fp.add(record["fingerprint"])
        kept.append(record)
    return kept, removed


def recent(records: list[dict], days: int, now: dt.datetime | None = None) -> list[dict]:
    now = now or dt.datetime.now(dt.timezone.utc)
    cutoff = now - dt.timedelta(days=days)
    result = []
    for r in records:
        stamp = parse_date(r.get("updated_at")) or parse_date(r.get("published_at"))
        if stamp and stamp >= cutoff:
            result.append(r)
    return result


def evidence_kinds(record: dict) -> list[str]:
    return sorted({e.get("kind", "unknown") for e in record.get("evidence", [])}) or ["unknown"]


def relevance(record: dict, goal: str) -> int:
    terms = set(re.findall(r"[a-z0-9]+", goal.lower()))
    hay = " ".join([record.get("title", ""), record.get("summary", ""), *record.get("capabilities", [])]).lower()
    return sum(1 for t in terms if t in hay)


def discovery(records: list[dict], goal: str, window_days: int) -> dict:
    records, removed = dedupe(records)
    ranked = sorted(records, key=lambda r: (relevance(r, goal), parse_date(r.get("updated_at")) or dt.datetime.min.replace(tzinfo=dt.timezone.utc)), reverse=True)
    return {"goal": goal, "window_days": window_days, "records": ranked, "recent_count": len(recent(ranked, window_days)), "deduplicated": removed, "source_health": source_health(records)}


def source_health(records: list[dict]) -> dict:
    health: dict[str, dict] = {}
    for r in records:
        source = r["source"]
        row = health.setdefault(source, {"records": 0, "usable": 0, "skipped": 0})
        row["records"] += 1
        if r.get("status") in {"offline", "unauthorized", "error", "skipped"}:
            row["skipped"] += 1
        else:
            row["usable"] += 1
    return health


def decisions(records: list[dict], goal: str, mode: str) -> list[dict]:
    caps = sorted({c for r in records for c in r.get("capabilities", [])})
    output = []
    for cap in caps:
        candidates = [r for r in records if cap in r.get("capabilities", [])]
        candidates.sort(key=lambda r: (relevance(r, goal), "source-verified" in evidence_kinds(r), parse_date(r.get("updated_at")) or dt.datetime.min.replace(tzinfo=dt.timezone.utc)), reverse=True)
        winner = candidates[0]
        kinds = evidence_kinds(winner)
        decision = "experiment/defer" if "source-verified" not in kinds else "adopt"
        if mode == "integration" and winner.get("integration_risk") == "high":
            decision = "experiment/defer"
        output.append({"capability": cap, "decision": decision, "source_ids": [r["id"] for r in candidates], "rationale": f"Best available fit for {cap} based on normalized evidence and goal relevance.", "alternatives": [r["id"] for r in candidates[1:]], "evidence_kinds": kinds, "integration_impact": winner.get("integration_impact", "unknown"), "test_requirement": f"Verify {cap} with a representative target fixture.", "confidence": "medium" if decision == "adopt" else "low"})
    return output


def markdown_discovery(result: dict) -> str:
    lines = [f"# Discovery: {result['goal']}", "", f"Recent window: {result['window_days']} days. Records: {len(result['records'])}. Duplicates removed: {result['deduplicated']}.", "", "## Candidates"]
    for r in result["records"]:
        lines.append(f"- **{r['title']}** — {r['id']} — {r['url']} — {', '.join(r['capabilities']) or 'capabilities unknown'} — evidence: {', '.join(evidence_kinds(r))}")
    lines += ["", "## Source health"]
    for source, h in result["source_health"].items():
        lines.append(f"- {source}: {h['usable']} usable, {h['skipped']} skipped")
    return "\n".join(lines)


def experiment_plan(baseline: dict, candidates: list[dict], goal: str) -> dict:
    return {"goal": goal, "baseline": baseline, "candidates": candidates, "metrics": ["correctness", "latency_ms", "throughput", "memory_mb", "failure_rate", "migration_effort"], "controls": ["same fixtures", "same hardware", "same settings", "repeat each case", "record infra failures separately"], "decision_gate": "No recommendation is experimentally verified until the baseline and candidate runs complete on equivalent fixtures."}


def stale_to_living(records: list[dict], original_id: str, maintenance_days: int = 365, now: dt.datetime | None = None) -> dict:
    now = now or dt.datetime.now(dt.timezone.utc)
    original = next((r for r in records if r["id"] == original_id), None)
    if original is None:
        raise ValueError(f"original repository not found: {original_id}")
    rows = []
    for r in records:
        if r.get("fork_of") != original_id:
            continue
        age = (now - (parse_date(r.get("updated_at")) or dt.datetime.min.replace(tzinfo=dt.timezone.utc))).days
        deltas = [d for d in r.get("functional_deltas", []) if str(d).strip()]
        maintained = age <= maintenance_days and bool(deltas) and bool(r.get("tests_or_ci"))
        rows.append({"id": r["id"], "decision": "adopt-fork" if maintained else "experiment", "maintenance_age_days": age, "functional_deltas": deltas, "tests_or_ci": bool(r.get("tests_or_ci")), "reason": "sustained recent activity, relevant delta, and test/CI evidence" if maintained else "fork gate is incomplete"})
    independent = [r["id"] for r in records if r.get("fork_of") != original_id and r["id"] != original_id]
    return {"original": original_id, "forks": rows, "independent_candidates": independent, "gate": "A fork is elevated only with recent sustained activity, a relevant functional delta, tests or CI, acceptable license/dependencies, and better target fit."}


def emit(data: dict, as_json: bool, markdown: str | None = None) -> None:
    print(json.dumps(data, indent=2, sort_keys=True) if as_json else markdown or json.dumps(data, indent=2))


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Offline Repo Synthesis core")
    sub = parser.add_subparsers(dest="command", required=True)
    for name in ("discover", "compare"):
        p = sub.add_parser(name)
        p.add_argument("--input", required=True)
        p.add_argument("--goal", required=True)
        p.add_argument("--window-days", type=int, default=30)
        p.add_argument("--mode", default="discovery")
        p.add_argument("--json", action="store_true")
    p = sub.add_parser("supersede")
    p.add_argument("--baseline", required=True)
    p.add_argument("--candidates", required=True)
    p.add_argument("--goal", required=True)
    p.add_argument("--json", action="store_true")
    p = sub.add_parser("stale")
    p.add_argument("--input", required=True)
    p.add_argument("--original-id", required=True)
    p.add_argument("--maintenance-days", type=int, default=365)
    p.add_argument("--json", action="store_true")
    args = parser.parse_args(argv)
    try:
        if args.command == "discover":
            result = discovery(load_records(args.input), args.goal, args.window_days)
            emit(result, args.json, markdown_discovery(result))
        elif args.command == "compare":
            records = load_records(args.input)
            result = {"goal": args.goal, "mode": args.mode, "decisions": decisions(records, args.goal, args.mode), "source_health": source_health(records)}
            emit(result, args.json)
        elif args.command == "supersede":
            baseline_data = load_records(args.baseline)
            candidate_data = load_records(args.candidates)
            result = experiment_plan(baseline_data[0], candidate_data, args.goal)
            emit(result, args.json)
        else:
            result = stale_to_living(load_records(args.input), args.original_id, args.maintenance_days)
            emit(result, args.json)
        return 0
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        print(f"repo-synthesis: {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
