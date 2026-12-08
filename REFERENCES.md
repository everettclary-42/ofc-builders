# References

Public, sanitized versions of the project's internal standards. The originals are private working documents. Only their technical rules are reproduced here, with no internal links, hosts or personal content.

| Reference | What it covers |
|---|---|
| [Coding conventions](docs/standards/CODING-CONVENTIONS.md) | Repos, secrets, change discipline, rev-controlled documents |
| [Build process](docs/standards/BUILD-PROCESS.md) | Build host, ledger-first steps, verbose logging, stalled-build rules |
| [Test requirements](docs/standards/TEST-REQUIREMENTS.md) | Auto-promotion, tester-walk gate, hybrid test width, migration gate |
| [Deploy flow](docs/standards/DEPLOY-FLOW.md) | Stage guarantees, prod refusal rules, schema parity, rollback |
| [Architecture](docs/ARCHITECTURE.md) | System map, deploy flow, bot room (draft) |

## Architecture components referenced

- **Bot memory layer**: durable facts and structured memory notes in Postgres.
- **The Heart of Eve**: versioned identity and values document.
- **Wisdom Notes**: operating rules and lessons; sha/rev-checked writes with approval references.
- **Inner Monologue**: append-only reflective journal.
- **Relationship Matrix**: a Postgres table that feeds the bot's awareness of the people it talks with. A person-lookup tool queries it at conversation start. Its generic column categories are display name, relationship to the owner, greeting and tone rules for company mode, and pointers to fact records. No row content is published.
- **Control Center**: 8-stage lifecycle board with the `build_runs` ledger, `proc_events` logging and heartbeats.
- **Onyxia** (build shepherd) and **Black Dragonfly** (build and test host).
