# Test requirements

Sanitized public version of the private test template and testing standards.

- **Auto-promotion to TEST.** A build that lands and passes on dev is promoted to TEST automatically, with a backup of what it replaces.
- **Tester walk gates prod.** A signed-in browser walk on TEST is the proof that gates production. It starts from real entry points (the "+ New" button, each tile), never from deep links.
- **One walk check per decision.** For sliced work, each in-slice decision gets its own walk check.
- **Hybrid testing width.** Smoke checks on changed screens plus the critical path by default; a wider pass when the change touches schema, shared code or more than ten files; full regression for public-facing releases.
- **Pre-swap migration gate.** TEST builds are scanned for schema and migration changes before the swap.
- **Living release checklist.** Every TEST push is diffed against the production release checklist so the checklist stays current.
- **Evidence, not assertions.** A stage only flips when its evidence exists in the ledger; proofs are never faked or backdated.
- **Demo-specific checks (this repo):** `tests/e2e.py` walks every page, checks for console errors, external requests and a generic 404; `tools/leak_check.py` scans files or a live URL for personal data, private hostnames and key patterns.
