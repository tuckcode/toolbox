# Schemas

The offline core accepts JSON objects with this shape:

```json
{
  "id": "owner/repo",
  "title": "Candidate",
  "url": "https://github.com/owner/repo",
  "source": "github",
  "published_at": "2026-12-10T00:00:00Z",
  "updated_at": "2026-12-15T00:00:00Z",
  "summary": "Short description",
  "capabilities": ["durable messaging", "leases"],
  "evidence": [{"kind": "source-verified", "location": "README.md#leases", "claim": "..."}],
  "signals": {"stars": 0, "release": "v1.2.0"},
  "license": "MIT",
  "status": "active"
}
```

Every emitted decision includes `capability`, `decision`, `source_ids`, `rationale`, `alternatives`, `evidence_kinds`, `integration_impact`, `test_requirement`, and `confidence`. Unknown values are represented as `unknown`, never inferred from missing fields.

Evidence kinds are `documented`, `source-verified`, `test-supported`, `experimentally-verified`, `production-evidenced`, and `unknown`.
