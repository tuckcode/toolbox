import json
import tempfile
import unittest
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import repo_synthesis as rs


class RepoSynthesisTests(unittest.TestCase):
    def setUp(self):
        self.records = rs.load_records(str(Path(__file__).parents[1] / "fixtures" / "normalization.json"))

    def test_canonicalization_and_deduplication(self):
        kept, removed = rs.dedupe(self.records)
        self.assertEqual(removed, 1)
        self.assertEqual(len(kept), 4)
        self.assertEqual(kept[0]["url"], "https://github.com/example/alpha")

    def test_recent_window(self):
        now = rs.dt.datetime(2026, 12, 19, tzinfo=rs.dt.timezone.utc)
        self.assertEqual(len(rs.recent(self.records, 30, now)), 4)
        self.assertEqual(len(rs.recent(self.records, 7, now)), 4)

    def test_source_health_preserves_skips(self):
        health = rs.source_health(self.records)
        self.assertEqual(health["provider"]["skipped"], 1)
        self.assertEqual(health["github"]["usable"], 4)

    def test_compare_has_capability_decisions(self):
        result = rs.decisions(self.records, "durable authenticated asynchronous agent communication", "integration")
        capabilities = {x["capability"] for x in result}
        self.assertIn("authentication", capabilities)
        self.assertTrue(all(x["decision"] in rs.DECISIONS for x in result))

    def test_invalid_evidence_rejected(self):
        with self.assertRaises(ValueError):
            rs.normalize({"id": "x", "url": "https://example.com", "evidence": [{"kind": "made-up"}]})

    def test_experiment_plan_is_explicit(self):
        result = rs.experiment_plan(self.records[0], self.records[1:2], "test")
        self.assertIn("same fixtures", result["controls"])
        self.assertIn("decision_gate", result)

    def test_stale_to_living_requires_real_delta(self):
        records = rs.load_records(str(Path(__file__).parents[1] / "fixtures" / "stale-to-living.json"))
        now = rs.dt.datetime(2026, 12, 19, tzinfo=rs.dt.timezone.utc)
        result = rs.stale_to_living(records, "old/original", 365, now)
        decisions = {x["id"]: x["decision"] for x in result["forks"]}
        self.assertEqual(decisions["maintainer/living-fork"], "adopt-fork")
        self.assertEqual(decisions["mirror/cosmetic"], "experiment")


if __name__ == "__main__":
    unittest.main()

